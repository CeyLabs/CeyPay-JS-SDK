/**
 * Example: Fetch and deactivate a payment link
 *
 * The CeyPay API can't update payment links yet (`paymentLinks.update` throws
 * UnsupportedOperationError), so to change one, deactivate it and create a new one.
 * Run with: npx ts-node examples/update-payment-link.ts
 */

import { CeyPayClient, Currency, PaymentLinkStatus } from '../src';

async function main() {
  const client = new CeyPayClient({
    apiKey: process.env.CEYPAY_API_KEY || 'ak_live_xxx.sk_live_xxx',
  });

  try {
    // First, create a payment link
    console.log('Creating payment link...\n');
    const link = await client.paymentLinks.create({
      name: 'Test Product',
      description: 'Test product link',
      amount: 29.99,
      currency: Currency.USDT,
      allowCustomAmount: false,
      reusable: true,
    });

    console.log('✅ Payment link created!');
    console.log('Link ID:', link.id);
    console.log('Amount:', link.amount, link.currency);

    // Fetch the link
    console.log('\n\nFetching link...\n');
    const fetched = await client.paymentLinks.get(link.id);

    console.log('Link details:');
    console.log('Name:', fetched.name);
    console.log('Amount:', fetched.amount, fetched.currency);
    console.log('Status:', fetched.status);
    console.log('Used count:', fetched.usedCount);
    console.log('Reusable:', fetched.reusable);

    // Deactivate the payment link
    console.log('\n\nDeactivating payment link...\n');
    await client.paymentLinks.delete(link.id);

    console.log('✅ Payment link deactivated!');

    // Verify it's deactivated
    const deactivated = await client.paymentLinks.get(link.id);
    console.log('New status:', deactivated.status);

    if (deactivated.status === PaymentLinkStatus.DISABLED) {
      console.log('✓ Link is now disabled and can no longer be used');
    }
  } catch (error: any) {
    console.error('❌ Error:', error.message);

    if (error.statusCode === 404) {
      console.error('Payment link not found');
    } else if (error.validationErrors) {
      console.error('\nValidation errors:');
      error.validationErrors.forEach((err: any) => {
        console.error(`  - ${err.field}: ${err.message}`);
      });
    }
  }
}

main();
