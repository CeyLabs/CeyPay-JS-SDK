import { HttpClient } from '../utils/http-client';
import { UnsupportedOperationError } from '../utils/errors';
import { WebhookConfig, WebhookTestResponse } from '../types';

/**
 * Webhooks resource. The CeyPay API has no webhook config or test routes yet, so
 * both methods throw `UnsupportedOperationError` without sending a request.
 * Verifying incoming webhooks with `verifyWebhook` is unaffected.
 */
export class Webhooks {
  // Kept so the client can wire it the same way once the API has these routes
  constructor(_httpClient: HttpClient) {}

  /**
   * Get the webhook configuration.
   *
   * @deprecated Not supported by the CeyPay API yet; throws `UnsupportedOperationError`.
   */
  async getConfig(): Promise<WebhookConfig> {
    throw new UnsupportedOperationError('webhooks.getConfig');
  }

  /**
   * Send a test webhook to your endpoint.
   *
   * @deprecated Not supported by the CeyPay API yet; throws `UnsupportedOperationError`.
   */
  async test(_webhookUrl: string): Promise<WebhookTestResponse> {
    throw new UnsupportedOperationError('webhooks.test');
  }
}
