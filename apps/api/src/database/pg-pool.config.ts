import type { PoolConfig } from 'pg';

/**
 * Build node-postgres Pool configuration supporting both local dev and
 * hosted TLS PostgreSQL instances (e.g. Supabase Supavisor pooler).
 */
export function buildPgPoolConfig(connectionString: string): PoolConfig {
  const parsed = new URL(connectionString);
  const host = parsed.hostname.toLowerCase();
  const isLocal = host === 'localhost' || host === '127.0.0.1' || host === '::1';
  const isServerless = Boolean(process.env.VERCEL);
  const sslMode = parsed.searchParams.get('sslmode');

  if (sslMode) {
    parsed.searchParams.delete('sslmode');
  }

  // Supavisor Session Mode (5432) has a low fixed client cap across concurrent serverless
  // instances; upgrade runtime Vercel pool connections to Transaction Mode (6543).
  if (isServerless && host.endsWith('pooler.supabase.com') && (!parsed.port || parsed.port === '5432')) {
    parsed.port = '6543';
  }

  const requiresSsl = !isLocal || (Boolean(sslMode) && sslMode !== 'disable');

  return {
    connectionString: parsed.toString(),
    max: isServerless ? 2 : 10,
    idleTimeoutMillis: isServerless ? 10000 : 30000,
    connectionTimeoutMillis: 15000,
    ...(isServerless ? { allowExitOnIdle: true } : {}),
    ...(requiresSsl ? { ssl: { rejectUnauthorized: false } } : {}),
  };
}

