export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export interface IEmailProvider {
  send(message: EmailMessage): Promise<{ messageId: string }>;
}

export const EMAIL_PROVIDER = Symbol('EMAIL_PROVIDER');

