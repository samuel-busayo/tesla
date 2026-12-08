import { buildPgPoolConfig } from './pg-pool.config';

describe('buildPgPoolConfig', () => {
  const originalVercel = process.env.VERCEL;

  afterEach(() => {
    if (originalVercel === undefined) {
      delete process.env.VERCEL;
    } else {
      process.env.VERCEL = originalVercel;
    }
  });

  it('keeps localhost without TLS and uses standard pool sizing outside Vercel', () => {
    delete process.env.VERCEL;
    const config = buildPgPoolConfig('postgresql://postgres:secret@localhost:5432/tesla_invest');

    expect(config.connectionString).toBe('postgresql://postgres:secret@localhost:5432/tesla_invest');
    expect(config.ssl).toBeUndefined();
    expect(config.max).toBe(10);
    expect(config.allowExitOnIdle).toBeUndefined();
  });

  it('strips sslmode query param and enables permissive TLS for remote databases', () => {
    delete process.env.VERCEL;
    const config = buildPgPoolConfig(
      'postgresql://user:pass@aws-1-eu-west-1.pooler.supabase.com:5432/postgres?sslmode=require',
    );

    expect(config.connectionString).toBe(
      'postgresql://user:pass@aws-1-eu-west-1.pooler.supabase.com:5432/postgres',
    );
    expect(config.ssl).toEqual({ rejectUnauthorized: false });
    expect(config.max).toBe(10);
  });

  it('upgrades Supabase Supavisor port 5432 to 6543 and limits pool concurrency on Vercel', () => {
    process.env.VERCEL = '1';
    const config = buildPgPoolConfig(
      'postgresql://postgres.proj:pass@aws-1-eu-west-1.pooler.supabase.com:5432/postgres',
    );

    expect(config.connectionString).toBe(
      'postgresql://postgres.proj:pass@aws-1-eu-west-1.pooler.supabase.com:6543/postgres',
    );
    expect(config.max).toBe(2);
    expect(config.idleTimeoutMillis).toBe(10000);
    expect(config.connectionTimeoutMillis).toBe(15000);
    expect(config.allowExitOnIdle).toBe(true);
    expect(config.ssl).toEqual({ rejectUnauthorized: false });
  });

  it('preserves explicit port for non-Supabase remote hosts on Vercel', () => {
    process.env.VERCEL = '1';
    const config = buildPgPoolConfig('postgresql://user:pass@db.example.com:5433/appdb');

    expect(config.connectionString).toBe('postgresql://user:pass@db.example.com:5433/appdb');
    expect(config.max).toBe(2);
    expect(config.allowExitOnIdle).toBe(true);
  });
});

