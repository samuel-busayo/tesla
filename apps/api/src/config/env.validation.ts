import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  APP_PORT: z.coerce.number().int().positive().default(4000),
  APP_URL: z.string().url().default('http://localhost:4000'),
  FRONTEND_URL: z.string().url().default('http://localhost:3000'),
  ALLOWED_ORIGINS: z.string().default('http://localhost:3000'),

  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  REDIS_URL: z.string().optional(),

  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  COOKIE_SECRET: z.string().min(16, 'COOKIE_SECRET must be at least 16 characters'),
  ENCRYPTION_KEY: z.string().min(32, 'ENCRYPTION_KEY must be at least 32 characters'),

  EMAIL_PROVIDER: z.enum(['console', 'sendgrid', 'smtp']).default('console'),
  EMAIL_FROM_ADDRESS: z.string().email().default('noreply@teslainvest.local'),
  EMAIL_FROM_NAME: z.string().default('Tesla Invest'),
  SENDGRID_API_KEY: z.string().optional(),

  STORAGE_PROVIDER: z.enum(['local', 'vercel_blob', 's3', 'minio']).default('local'),
  STORAGE_LOCAL_PATH: z.string().default('./uploads'),
  STORAGE_ENDPOINT: z.string().optional(),
  STORAGE_ACCESS_KEY: z.string().optional(),
  STORAGE_SECRET_KEY: z.string().optional(),
  STORAGE_BUCKET: z.string().default('tesla-invest-kyc'),
  STORAGE_REGION: z.string().default('us-east-1'),
  BLOB_READ_WRITE_TOKEN: z.string().optional(),

  CRON_SECRET: z.string().min(16, 'CRON_SECRET must be at least 16 characters').optional(),

  PAYSTACK_SECRET_KEY: z.string().optional(),
  PAYSTACK_WEBHOOK_SECRET: z.string().optional(),
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),

  KYC_PROVIDER: z.enum(['manual', 'smile_identity', 'youverify']).default('manual'),
  THROTTLE_TTL_SECONDS: z.coerce.number().int().positive().default(60),
  THROTTLE_LIMIT: z.coerce.number().int().positive().default(200),

  PLATFORM_CURRENCY: z.enum(['USD', 'EUR', 'GBP', 'NGN']).default('USD'),
}).superRefine((data, ctx) => {
  if (data.STORAGE_PROVIDER === 'vercel_blob' && !data.BLOB_READ_WRITE_TOKEN) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['BLOB_READ_WRITE_TOKEN'],
      message: 'BLOB_READ_WRITE_TOKEN is required when STORAGE_PROVIDER=vercel_blob',
    });
  }
});

export type ValidatedEnv = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): ValidatedEnv {
  const parsed = envSchema.safeParse(config);
  if (!parsed.success) {
    const formatted = parsed.error.issues
      .map((i) => `${i.path.join('.')}: ${i.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${formatted}`);
  }
  return parsed.data;
}

