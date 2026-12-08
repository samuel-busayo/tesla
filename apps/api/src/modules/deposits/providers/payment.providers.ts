import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import {
  IPaymentProvider,
  InitializePaymentInput,
  InitializePaymentOutput,
  VerifyPaymentOutput,
} from './payment-provider.interface';
import { timingSafeEqualHex } from '../../../common/utils/crypto.util';

@Injectable()
export class SandboxPaymentProvider implements IPaymentProvider {
  readonly name = 'SANDBOX';
  constructor(private readonly config: ConfigService) {}

  async initializePayment(input: InitializePaymentInput): Promise<InitializePaymentOutput> {
    const providerRef = `SBX-${uuidv4().slice(0, 12).toUpperCase()}`;
    const frontendUrl = this.config.get<string>('FRONTEND_URL', 'http://localhost:3000');
    return {
      providerRef,
      authorizationUrl: `${frontendUrl}/deposit?reference=${input.reference}&sandbox=1`,
      raw: { mode: 'SANDBOX', currency: input.currency, amountMinor: input.amountMinor.toString() },
    };
  }

  async verifyPayment(reference: string): Promise<VerifyPaymentOutput> {
    return {
      verified: true,
      amountMinor: BigInt(0),
      currency: 'USD',
      providerRef: reference,
      raw: { simulated: true },
    };
  }

  verifyWebhookSignature(rawBody: Buffer, signatureHeader?: string): boolean {
    if (!signatureHeader) return false;
    const secret = this.config.getOrThrow<string>('COOKIE_SECRET');
    const expected = crypto.createHmac('sha512', secret).update(rawBody).digest('hex');
    return timingSafeEqualHex(signatureHeader, expected);
  }
}

@Injectable()
export class PaystackPaymentProvider implements IPaymentProvider {
  readonly name = 'PAYSTACK';
  private readonly logger = new Logger(PaystackPaymentProvider.name);

  constructor(private readonly config: ConfigService) {}

  async initializePayment(input: InitializePaymentInput): Promise<InitializePaymentOutput> {
    const secretKey = this.config.get<string>('PAYSTACK_SECRET_KEY');
    if (!secretKey || secretKey.includes('CHANGE_ME')) {
      this.logger.warn('PAYSTACK_SECRET_KEY not configured; returning mock authorization payload');
      return {
        providerRef: `PSK-MOCK-${input.reference}`,
        authorizationUrl: `${input.callbackUrl}?reference=${input.reference}&provider=paystack_mock`,
        raw: { mock: true },
      };
    }

    const res = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secretKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: input.email,
        amount: Number(input.amountMinor),
        currency: input.currency,
        reference: input.reference,
        callback_url: input.callbackUrl,
      }),
    });

    const json = (await res.json()) as {
      status: boolean;
      message?: string;
      data?: { authorization_url: string; reference: string };
    };
    if (!res.ok || !json.status || !json.data) {
      throw new Error(json.message || 'Failed to initialize Paystack transaction');
    }

    return {
      providerRef: json.data.reference,
      authorizationUrl: json.data.authorization_url,
      raw: json as unknown as Record<string, unknown>,
    };
  }

  async verifyPayment(reference: string): Promise<VerifyPaymentOutput> {
    const secretKey = this.config.get<string>('PAYSTACK_SECRET_KEY');
    if (!secretKey || secretKey.includes('CHANGE_ME')) {
      return { verified: false, amountMinor: BigInt(0), currency: 'NGN', providerRef: reference };
    }

    const res = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      headers: { Authorization: `Bearer ${secretKey}` },
    });
    const json = (await res.json()) as {
      status: boolean;
      data?: { status: string; amount: number; currency: string; reference: string };
    };

    if (!res.ok || !json.status || !json.data) {
      return { verified: false, amountMinor: BigInt(0), currency: 'NGN', providerRef: reference };
    }

    return {
      verified: json.data.status === 'success',
      amountMinor: BigInt(json.data.amount),
      currency: json.data.currency,
      providerRef: json.data.reference,
      raw: json as unknown as Record<string, unknown>,
    };
  }

  verifyWebhookSignature(rawBody: Buffer, signatureHeader?: string): boolean {
    const secret =
      this.config.get<string>('PAYSTACK_WEBHOOK_SECRET') ||
      this.config.get<string>('PAYSTACK_SECRET_KEY');
    if (!secret || !signatureHeader) return false;
    const expected = crypto.createHmac('sha512', secret).update(rawBody).digest('hex');
    return timingSafeEqualHex(signatureHeader, expected);
  }
}

