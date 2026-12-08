import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v4 as uuidv4 } from 'uuid';
import { EmailMessage, IEmailProvider } from './email-provider.interface';

@Injectable()
export class ConsoleEmailProvider implements IEmailProvider {
  private readonly logger = new Logger(ConsoleEmailProvider.name);
  public readonly outbox: Array<EmailMessage & { messageId: string; sentAt: string }> = [];

  async send(message: EmailMessage): Promise<{ messageId: string }> {
    const messageId = `console-${uuidv4()}`;
    this.outbox.unshift({ ...message, messageId, sentAt: new Date().toISOString() });
    if (this.outbox.length > 50) {
      this.outbox.pop();
    }
    this.logger.log(`[DEV EMAIL] To=${message.to} Subject="${message.subject}" | ${message.text}`);
    return { messageId };
  }
}

@Injectable()
export class SendGridEmailProvider implements IEmailProvider {
  private readonly logger = new Logger(SendGridEmailProvider.name);

  constructor(private readonly config: ConfigService) {}

  async send(message: EmailMessage): Promise<{ messageId: string }> {
    const apiKey = this.config.get<string>('SENDGRID_API_KEY');
    if (!apiKey || apiKey.includes('CHANGE_ME')) {
      this.logger.warn('SENDGRID_API_KEY not configured; falling back to log output');
      this.logger.log(`[EMAIL FALLBACK] To=${message.to} Subject="${message.subject}"`);
      return { messageId: `fallback-${uuidv4()}` };
    }

    const fromEmail = this.config.get<string>('EMAIL_FROM_ADDRESS', 'noreply@teslainvest.local');
    const fromName = this.config.get<string>('EMAIL_FROM_NAME', 'Tesla Invest');

    const res = await fetch('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: message.to }] }],
        from: { email: fromEmail, name: fromName },
        subject: message.subject,
        content: [
          { type: 'text/plain', value: message.text },
          ...(message.html ? [{ type: 'text/html', value: message.html }] : []),
        ],
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`SendGrid delivery failed (${res.status}): ${errText}`);
    }

    const msgId = res.headers.get('x-message-id') || `sg-${uuidv4()}`;
    return { messageId: msgId };
  }
}

