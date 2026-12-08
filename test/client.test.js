// Run with `npm test` (builds to dist/ first). Uses Node's built-in test runner.
const test = require('node:test');
const assert = require('node:assert/strict');
const { CeyPayClient, Env, UnsupportedOperationError } = require('../dist');

const API_KEY = 'ak_live_test.sk_live_test';

/** Client whose HTTP layer records requests instead of sending them */
function recordingClient() {
  const client = new CeyPayClient({ apiKey: API_KEY });
  const calls = [];
  client.httpClient.request = async (method, path, data, params) => {
    calls.push({ method, path, data, params });
    return {};
  };
  return { client, calls };
}

test('uses the live API by default', () => {
  const client = new CeyPayClient({ apiKey: API_KEY });
  assert.equal(client.httpClient.axios.defaults.baseURL, 'https://api.ceypay.io');
});

test('refuses Env.SANDBOX instead of silently using live', () => {
  assert.throws(() => new CeyPayClient({ apiKey: API_KEY, env: Env.SANDBOX }), /no public sandbox/);
});

test('calls the /v1 routes CeyPay-BE serves', async () => {
  const { client, calls } = recordingClient();
  await client.payments.create({ amount: 1 });
  await client.payments.get('p1');
  await client.payments.list({ page: 1 });
  await client.paymentLinks.create({ name: 'x' });
  await client.paymentLinks.get('l1');
  await client.paymentLinks.list();
  await client.paymentLinks.delete('l1');
  assert.deepEqual(
    calls.map((c) => `${c.method} ${c.path}`),
    [
      'POST /v1/payment',
      'GET /v1/payment/p1',
      'GET /v1/payment/list',
      'POST /v1/payment-link',
      'GET /v1/payment-link/l1',
      'GET /v1/payment-link/list',
      'DELETE /v1/payment-link/l1',
    ]
  );
});

test('methods without an API route throw before sending anything', async () => {
  const { client, calls } = recordingClient();
  await assert.rejects(client.paymentLinks.update('l1', { amount: 2 }), UnsupportedOperationError);
  await assert.rejects(client.webhooks.getConfig(), UnsupportedOperationError);
  await assert.rejects(client.webhooks.test('https://example.com/hook'), /not supported/);
  assert.equal(calls.length, 0);
});

test('signs requests the way CeyPay-BE verifies them, sending only the key ID', async () => {
  const crypto = require('node:crypto');
  const client = new CeyPayClient({ apiKey: API_KEY });
  let sent;
  client.httpClient.axios.defaults.adapter = async (config) => {
    sent = config;
    return { data: {}, status: 200, statusText: 'OK', headers: {}, config };
  };
  await client.payments.create({ amount: 100 });

  const headers = sent.headers;
  assert.equal(headers['x-api-key'], 'ak_live_test');
  assert.ok(!JSON.stringify(headers).includes('sk_live_test'), 'secret must never be sent');

  // HmacAuthGuard: HMAC-SHA256(timestamp + method + originalUrl + body, secret_hash)
  const secretHash = crypto.createHash('sha256').update('sk_live_test').digest('hex');
  const message = `${headers['x-timestamp']}POST/v1/payment${JSON.stringify({ amount: 100 })}`;
  const expected = crypto.createHmac('sha256', secretHash).update(message).digest('hex');
  assert.equal(headers['x-signature'], expected);
});
