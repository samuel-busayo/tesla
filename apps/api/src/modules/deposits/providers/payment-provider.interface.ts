export interface InitializePaymentInput {
  email: string;
  amountMinor: bigint;
  currency: string;
  reference: string;
  callbackUrl: string;
}

export interface InitializePaymentOutput {
  providerRef: string;
  authorizationUrl: string;
  raw?: Record<string, unknown>;
}

export interface VerifyPaymentOutput {
  verified: boolean;
  amountMinor: bigint;
  currency: string;
  providerRef: string;
  raw?: Record<string, unknown>;
}

export interface IPaymentProvider {
  readonly name: string;
  initializePayment(input: InitializePaymentInput): Promise<InitializePaymentOutput>;
  verifyPayment(reference: string): Promise<VerifyPaymentOutput>;
  verifyWebhookSignature(rawBody: Buffer, signatureHeader?: string): boolean;
}

