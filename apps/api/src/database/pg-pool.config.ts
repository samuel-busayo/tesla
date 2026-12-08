import type { PoolConfig } from 'pg';

/**
 * Build node-postgres Pool configuration supporting both local dev and
 * hosted TLS PostgreSQL instances (e.g. Supabase Supavisor pooler).
 */
export function buildPgPoolConfig(connectionString: string): PoolConfig {
  const parsed = new URL(connectionString);
  const host = parsed.hostname.toLowerCase();
  const isLocal = host === 'localhost' || host === '127.0.0.1' || host === '::1';
  const sslMode = parsed.searchParams.get('sslmode');

  if (sslMode) {
    parsed.searchParams.delete('sslmode');
  }

  const requiresSsl = !isLocal || (Boolean(sslMode) && sslMode !== 'disable');

  return {
    connectionString: parsed.toString(),
    ...(requiresSsl ? { ssl: { rejectUnauthorized: false } } : {}),
  };
}

