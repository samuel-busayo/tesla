import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import * as bcrypt from 'bcryptjs';
import * as fs from 'fs';
import * as path from 'path';
import { buildPgPoolConfig } from '../src/database/pg-pool.config';

if (!process.env.DATABASE_URL) {
  const envPath = path.resolve(process.cwd(), '.env');
  if (fs.existsSync(envPath) && typeof process.loadEnvFile === 'function') {
    process.loadEnvFile(envPath);
  }
}

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL environment variable is required to run seed.ts');
}

const pool = new Pool(buildPgPoolConfig(connectionString));
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const CURRENCIES = ['USD', 'EUR', 'GBP', 'NGN'] as const;

async function main() {
  console.log('⚡ Starting Tesla Invest database seed...');

  // ─── 1. Permissions ──────────────────────────────────────
  const permissionDefs = [
    { code: 'users:read', name: 'Read Users', module: 'users' },
    { code: 'users:manage', name: 'Manage Users & Roles', module: 'users' },
    { code: 'kyc:review', name: 'Review & Approve KYC', module: 'kyc' },
    { code: 'products:manage', name: 'Manage Curated Funds', module: 'products' },
    { code: 'deposits:read', name: 'View All Deposits', module: 'deposits' },
    { code: 'deposits:confirm', name: 'Manually Confirm Deposits', module: 'deposits' },
    { code: 'withdrawals:read', name: 'View All Withdrawals', module: 'withdrawals' },
    { code: 'withdrawals:approve', name: 'Approve & Reject Withdrawals', module: 'withdrawals' },
    { code: 'ledger:read', name: 'Inspect Platform Ledger', module: 'ledger' },
    { code: 'ledger:reconcile', name: 'Run Ledger Reconciliation', module: 'ledger' },
    { code: 'reports:read', name: 'View Financial Reports', module: 'reports' },
    { code: 'audit:read', name: 'Inspect Audit Logs', module: 'audit' },
    { code: 'news:manage', name: 'Manage News & Updates', module: 'news' },
    { code: 'settings:manage', name: 'Manage Platform Settings', module: 'settings' },
    { code: 'investor:access', name: 'Standard Investor Portal Access', module: 'investor' },
  ];

  const permissionMap = new Map<string, string>();
  for (const perm of permissionDefs) {
    const saved = await prisma.permission.upsert({
      where: { code: perm.code },
      update: { name: perm.name, module: perm.module },
      create: perm,
    });
    permissionMap.set(saved.code, saved.id);
  }
  console.log(`✓ ${permissionDefs.length} permissions synced`);

  // ─── 2. Roles & RolePermissions ──────────────────────────
  const roleConfig: Record<string, { description: string; permissions: string[] }> = {
    SUPER_ADMIN: {
      description: 'Full unrestricted platform access',
      permissions: permissionDefs.map((p) => p.code),
    },
    ADMIN: {
      description: 'Standard operations & finance admin',
      permissions: [
        'users:read',
        'users:manage',
        'kyc:review',
        'products:manage',
        'deposits:read',
        'withdrawals:read',
        'withdrawals:approve',
        'ledger:read',
        'ledger:reconcile',
        'reports:read',
        'audit:read',
        'news:manage',
        'settings:manage',
        'investor:access',
      ],
    },
    COMPLIANCE: {
      description: 'KYC & AML compliance reviewer',
      permissions: ['users:read', 'kyc:review', 'audit:read', 'reports:read'],
    },
    SUPPORT: {
      description: 'Read-only investor support',
      permissions: ['users:read', 'deposits:read', 'withdrawals:read', 'reports:read'],
    },
    INVESTOR: {
      description: 'Standard investor account',
      permissions: ['investor:access'],
    },
  };

  const roleMap = new Map<string, string>();
  for (const [name, cfg] of Object.entries(roleConfig)) {
    const role = await prisma.role.upsert({
      where: { name },
      update: { description: cfg.description },
      create: { name, description: cfg.description, isSystem: true },
    });
    roleMap.set(name, role.id);

    for (const code of cfg.permissions) {
      const permissionId = permissionMap.get(code);
      if (permissionId) {
        await prisma.rolePermission.upsert({
          where: { roleId_permissionId: { roleId: role.id, permissionId } },
          update: {},
          create: { roleId: role.id, permissionId },
        });
      }
    }
  }
  console.log(`✓ ${Object.keys(roleConfig).length} roles & mappings created`);

  // ─── 3. Multi-Currency Platform Ledger Accounts ──────────
  const platformAccountTemplates = [
    { prefix: 'PLATFORM_CASH', name: 'Platform Cash', type: 'ASSET' },
    { prefix: 'PLATFORM_REVENUE', name: 'Platform Revenue', type: 'REVENUE' },
    { prefix: 'PLATFORM_FLOAT', name: 'Platform Float', type: 'ASSET' },
    { prefix: 'PLATFORM_SUSPENSE', name: 'Suspense Account', type: 'LIABILITY' },
    { prefix: 'WITHDRAWAL_CLEARING', name: 'Withdrawal Clearing', type: 'LIABILITY' },
    { prefix: 'INVESTMENT_POOL', name: 'Curated Investment Pool', type: 'LIABILITY' },
    { prefix: 'FEE_RECEIVABLE', name: 'Fee Receivable', type: 'ASSET' },
    { prefix: 'REFUND_PAYABLE', name: 'Refund Payable', type: 'LIABILITY' },
    { prefix: 'FX_CLEARING', name: 'Multi-Currency FX Clearing', type: 'ASSET' },
  ] as const;

  let platformAcctCount = 0;
  for (const currency of CURRENCIES) {
    for (const tpl of platformAccountTemplates) {
      const code = `${tpl.prefix}_${currency}`;
      await prisma.ledgerAccount.upsert({
        where: { code },
        update: { currency, isSystem: true },
        create: {
          code,
          name: `${tpl.name} (${currency})`,
          type: tpl.type,
          currency,
          isSystem: true,
        },
      });
      platformAcctCount++;
    }
  }
  console.log(`✓ ${platformAcctCount} multi-currency platform ledger accounts ready`);

  // ─── 4. Demo Super Admin ─────────────────────────────────
  const adminPasswordHash = await bcrypt.hash('Admin@123456!', 12);
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@teslainvest.local' },
    update: { status: 'ACTIVE', kycStatus: 'APPROVED', primaryCurrency: 'USD' },
    create: {
      email: 'admin@teslainvest.local',
      passwordHash: adminPasswordHash,
      status: 'ACTIVE',
      kycStatus: 'APPROVED',
      referralCode: 'TSLAADMIN',
      primaryCurrency: 'USD',
      emailVerifiedAt: new Date(),
      profile: {
        create: {
          firstName: 'Alex',
          lastName: 'Vance',
          nationality: 'US',
        },
      },
    },
  });

  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: adminUser.id, roleId: roleMap.get('SUPER_ADMIN')! } },
    update: {},
    create: { userId: adminUser.id, roleId: roleMap.get('SUPER_ADMIN')! },
  });

  await ensureUserCurrencyAccounts(adminUser.id, 'Alex Vance', 'USD');

  // ─── 5. Demo Verified Investor ───────────────────────────
  const investorPasswordHash = await bcrypt.hash('Investor@123!', 12);
  const demoInvestor = await prisma.user.upsert({
    where: { email: 'investor@teslainvest.local' },
    update: { status: 'ACTIVE', kycStatus: 'APPROVED', primaryCurrency: 'USD' },
    create: {
      email: 'investor@teslainvest.local',
      passwordHash: investorPasswordHash,
      status: 'ACTIVE',
      kycStatus: 'APPROVED',
      referralCode: 'DEMOUSD1',
      primaryCurrency: 'USD',
      emailVerifiedAt: new Date(),
      profile: {
        create: {
          firstName: 'Jane',
          lastName: 'Mercer',
          nationality: 'US',
        },
      },
    },
  });

  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: demoInvestor.id, roleId: roleMap.get('INVESTOR')! } },
    update: {},
    create: { userId: demoInvestor.id, roleId: roleMap.get('INVESTOR')! },
  });

  await prisma.kycProfile.upsert({
    where: { userId: demoInvestor.id },
    update: { status: 'APPROVED', tier: 2, reviewedBy: adminUser.id, reviewedAt: new Date() },
    create: {
      userId: demoInvestor.id,
      status: 'APPROVED',
      tier: 2,
      reviewedBy: adminUser.id,
      reviewedAt: new Date(),
    },
  });

  const demoUsdAccounts = await ensureUserCurrencyAccounts(demoInvestor.id, 'Jane Mercer', 'USD');
  await ensureUserCurrencyAccounts(demoInvestor.id, 'Jane Mercer', 'EUR');
  await ensureUserCurrencyAccounts(demoInvestor.id, 'Jane Mercer', 'GBP');
  await ensureUserCurrencyAccounts(demoInvestor.id, 'Jane Mercer', 'NGN');

  // Seed verified bank account for demo investor
  await prisma.bankAccount.upsert({
    where: {
      userId_accountNumber_bankCode: {
        userId: demoInvestor.id,
        accountNumber: '0042891042',
        bankCode: 'MERCURY_US',
      },
    },
    update: {},
    create: {
      userId: demoInvestor.id,
      bankName: 'Mercury Commercial Bank (ACH)',
      bankCode: 'MERCURY_US',
      accountNumber: '0042891042',
      accountName: 'Jane Mercer',
      currency: 'USD',
      isVerified: true,
      isPrimary: true,
    },
  });

  // ─── 6. Curated Investment Funds ─────────────────────────
  const funds = [
    {
      slug: 'usd-treasury-liquidity-fund',
      name: 'USD Liquidity & Treasury Reserve',
      description:
        'A liquid 30-day reserve fund allocated across short-duration US Treasury bills and high-grade EV supply-chain commercial paper. Designed for capital preservation and steady monthly distributions.',
      category: 'Money Market',
      currency: 'USD',
      minAmount: BigInt(50 * 100),
      maxAmount: BigInt(250000 * 100),
      durationDays: 30,
      returnRate: 5.25,
      returnType: 'FIXED',
      returnFrequency: 'MONTHLY',
      riskLevel: 'LOW',
      status: 'ACTIVE',
      isPublic: true,
      totalSlots: 500,
      feeRate: 0.25,
      allowEarlyExit: true,
      earlyExitPenaltyBps: 100,
      termsTitle: 'USD Liquidity & Treasury Reserve — Offering Memorandum v1',
      termsContent:
        '30-day lockup with optional early redemption (1.00% early exit fee). Target annualized yield 5.25% p.a. Management fee 0.25% charged upon subscription.',
    },
    {
      slug: 'tesla-mobility-fixed-income',
      name: 'Tesla Mobility Fixed Income Fund',
      description:
        'A 90-day structured fixed-income note supporting North American Supercharger infrastructure expansion and commercial EV fleet leasing receivables.',
      category: 'Fixed Income',
      currency: 'USD',
      minAmount: BigInt(100 * 100),
      maxAmount: BigInt(500000 * 100),
      durationDays: 90,
      returnRate: 8.5,
      returnType: 'FIXED',
      returnFrequency: 'MATURITY',
      riskLevel: 'LOW',
      status: 'ACTIVE',
      isPublic: true,
      totalSlots: 300,
      feeRate: 0.5,
      allowEarlyExit: true,
      earlyExitPenaltyBps: 200,
      termsTitle: 'Tesla Mobility Fixed Income — Subscription Agreement v1',
      termsContent:
        '90-day term. Target yield 8.50% annualized, settled at maturity. 0.50% platform fee. Early redemption incurs a 2.00% principal exit fee.',
    },
    {
      slug: 'gigafactory-clean-energy-fund',
      name: 'Gigafactory Clean Energy Growth Fund',
      description:
        'A medium-term balanced fund participating in utility-scale Megapack battery storage deployments, grid frequency stabilization contracts, and solar microgrid assets.',
      category: 'Clean Energy',
      currency: 'USD',
      minAmount: BigInt(500 * 100),
      maxAmount: BigInt(1000000 * 100),
      durationDays: 180,
      returnRate: 11.75,
      returnType: 'VARIABLE',
      returnFrequency: 'QUARTERLY',
      riskLevel: 'MEDIUM',
      status: 'ACTIVE',
      isPublic: true,
      totalSlots: 200,
      feeRate: 1.0,
      termsTitle: 'Gigafactory Clean Energy Fund — Risk & Disclosure v1',
      termsContent:
        '180-day horizon. Variable target return 11.75% annualized with quarterly distributions. Returns fluctuate based on energy dispatch performance and are not guaranteed.',
    },
    {
      slug: 'autonomous-ai-robotics-fund',
      name: 'Autonomous & AI Innovation Fund',
      description:
        'A 365-day high-conviction thematic fund allocating capital toward autonomous fleet software, Dojo compute infrastructure, and industrial robotics R&D notes.',
      category: 'AI & Robotics',
      currency: 'USD',
      minAmount: BigInt(1000 * 100),
      maxAmount: BigInt(2500000 * 100),
      durationDays: 365,
      returnRate: 14.5,
      returnType: 'VARIABLE',
      returnFrequency: 'QUARTERLY',
      riskLevel: 'HIGH',
      status: 'ACTIVE',
      isPublic: true,
      totalSlots: 100,
      feeRate: 1.25,
      termsTitle: 'Autonomous & AI Innovation Fund — Risk Disclosure v1',
      termsContent:
        '365-day commitment. High-risk thematic innovation exposure targeting 14.50% annualized return. Capital is at risk and past performance does not guarantee future results.',
    },
    {
      slug: 'euro-clean-grid-bond',
      name: 'European Clean Grid & Mobility Bond',
      description:
        'Euro-denominated 120-day fixed-income allocation backing European Gigafactory renewable power purchase agreements and commercial charging corridors.',
      category: 'Fixed Income',
      currency: 'EUR',
      minAmount: BigInt(250 * 100),
      maxAmount: BigInt(500000 * 100),
      durationDays: 120,
      returnRate: 7.8,
      returnType: 'FIXED',
      returnFrequency: 'QUARTERLY',
      riskLevel: 'LOW',
      status: 'ACTIVE',
      isPublic: true,
      totalSlots: 250,
      feeRate: 0.5,
      termsTitle: 'European Clean Grid Bond — Terms v1',
      termsContent:
        '120-day EUR-denominated note targeting 7.80% p.a. with quarterly coupon distributions.',
    },
  ];

  const createdFunds: Record<string, { id: string; returnRate: number; feeRate: number; durationDays: number }> = {};
  for (const f of funds) {
    const { termsTitle, termsContent, ...productData } = f;
    const saved = await prisma.investmentProduct.upsert({
      where: { slug: f.slug },
      update: { ...productData },
      create: {
        ...productData,
        createdBy: adminUser.id,
        terms: {
          create: {
            title: termsTitle,
            content: termsContent,
            version: 1,
            isActive: true,
          },
        },
      },
    });
    createdFunds[f.slug] = {
      id: saved.id,
      returnRate: Number(saved.returnRate),
      feeRate: Number(saved.feeRate),
      durationDays: saved.durationDays,
    };
  }
  console.log(`✓ ${funds.length} curated funds created`);

  // ─── 7. Seed Initial Balanced Ledger Activity for Demo Investor ─
  const existingDemoDeposit = await prisma.deposit.findUnique({
    where: { idempotencyKey: 'seed:demo:deposit:usd:1' },
  });

  if (!existingDemoDeposit) {
    const platformCashUsd = await prisma.ledgerAccount.findUniqueOrThrow({
      where: { code: 'PLATFORM_CASH_USD' },
    });
    const investmentPoolUsd = await prisma.ledgerAccount.findUniqueOrThrow({
      where: { code: 'INVESTMENT_POOL_USD' },
    });
    const platformRevenueUsd = await prisma.ledgerAccount.findUniqueOrThrow({
      where: { code: 'PLATFORM_REVENUE_USD' },
    });

    const depositAmount = BigInt(25000 * 100); // $25,000.00
    const depositRecord = await prisma.deposit.create({
      data: {
        userId: demoInvestor.id,
        amount: depositAmount,
        currency: 'USD',
        status: 'COMPLETED',
        provider: 'SANDBOX',
        providerRef: 'SBX-SEED-0001',
        reference: 'DEP-SEED-USD-0001',
        idempotencyKey: 'seed:demo:deposit:usd:1',
        confirmedAt: new Date(Date.now() - 12 * 86400_000),
      },
    });

    await prisma.ledgerTransaction.create({
      data: {
        reference: 'LTX-SEED-DEP-0001',
        idempotencyKey: 'seed:ledger:deposit:usd:1',
        description: 'Initial USD wallet funding via Sandbox Wire',
        currency: 'USD',
        status: 'POSTED',
        type: 'DEPOSIT',
        sourceType: 'DEPOSIT',
        sourceId: depositRecord.id,
        postedAt: new Date(Date.now() - 12 * 86400_000),
        createdBy: demoInvestor.id,
        entries: {
          create: [
            {
              accountId: platformCashUsd.id,
              entryType: 'DEBIT',
              amount: depositAmount,
              currency: 'USD',
              balanceAfter: depositAmount,
              description: 'Cash received into USD settlement account',
            },
            {
              accountId: demoUsdAccounts.wallet.id,
              entryType: 'CREDIT',
              amount: depositAmount,
              currency: 'USD',
              balanceAfter: depositAmount,
              description: 'Credited investor USD wallet',
            },
          ],
        },
      },
    });

    // Invest $10,000 into Tesla Mobility Fixed Income Fund (0.5% fee = $50)
    const investAmount = BigInt(10000 * 100);
    const feeAmount = BigInt(50 * 100);
    const expectedReturn = BigInt(20959); // ~90/365 * 8.5% of $10,000 = $209.59
    const fund = createdFunds['tesla-mobility-fixed-income'];
    const startDate = new Date(Date.now() - 10 * 86400_000);
    const maturityDate = new Date(startDate.getTime() + fund.durationDays * 86400_000);

    const inv = await prisma.investment.create({
      data: {
        userId: demoInvestor.id,
        productId: fund.id,
        amount: investAmount,
        currency: 'USD',
        status: 'ACTIVE',
        startDate,
        maturityDate,
        returnRate: fund.returnRate,
        expectedReturn,
        actualReturn: BigInt(0),
        feeAmount,
        reference: 'INV-SEED-USD-0001',
        idempotencyKey: 'seed:investment:usd:1',
        termsAcceptedAt: startDate,
        events: {
          create: [
            {
              type: 'CREATED',
              description: 'Subscription created for Tesla Mobility Fixed Income Fund',
              performedBy: demoInvestor.id,
              occurredAt: startDate,
            },
            {
              type: 'ACTIVATED',
              description: 'Capital allocated to curated fund pool',
              performedBy: demoInvestor.id,
              occurredAt: startDate,
            },
          ],
        },
      },
    });

    const walletAfterInvest = depositAmount - investAmount - feeAmount;
    await prisma.ledgerTransaction.create({
      data: {
        reference: 'LTX-SEED-INV-0001',
        idempotencyKey: 'seed:ledger:investment:usd:1',
        description: 'Allocation to Tesla Mobility Fixed Income Fund',
        currency: 'USD',
        status: 'POSTED',
        type: 'INVESTMENT',
        sourceType: 'INVESTMENT',
        sourceId: inv.id,
        postedAt: startDate,
        createdBy: demoInvestor.id,
        entries: {
          create: [
            {
              accountId: demoUsdAccounts.wallet.id,
              entryType: 'DEBIT',
              amount: investAmount + feeAmount,
              currency: 'USD',
              balanceAfter: walletAfterInvest,
              description: 'Debited principal + subscription fee from USD wallet',
            },
            {
              accountId: demoUsdAccounts.reserved.id,
              entryType: 'CREDIT',
              amount: investAmount,
              currency: 'USD',
              balanceAfter: investAmount,
              description: 'Reserved principal in investor fund allocation',
            },
            {
              accountId: demoUsdAccounts.reserved.id,
              entryType: 'DEBIT',
              amount: investAmount,
              currency: 'USD',
              balanceAfter: BigInt(0),
              description: 'Deployed principal to curated fund pool',
            },
            {
              accountId: investmentPoolUsd.id,
              entryType: 'CREDIT',
              amount: investAmount,
              currency: 'USD',
              balanceAfter: investAmount,
              description: 'Curated fund pool capital received',
            },
            {
              accountId: platformRevenueUsd.id,
              entryType: 'CREDIT',
              amount: feeAmount,
              currency: 'USD',
              balanceAfter: feeAmount,
              description: 'Fund subscription management fee',
            },
          ],
        },
      },
    });

    // Seed 14 days of PortfolioSnapshots for demo investor
    for (let daysAgo = 13; daysAgo >= 0; daysAgo--) {
      const d = new Date();
      d.setUTCHours(0, 0, 0, 0);
      d.setUTCDate(d.getUTCDate() - daysAgo);
      const isPostInvest = daysAgo <= 10;
      const accrued = isPostInvest ? BigInt((10 - daysAgo) * 232) : BigInt(0);
      await prisma.portfolioSnapshot.upsert({
        where: {
          userId_currency_snapshotDate: {
            userId: demoInvestor.id,
            currency: 'USD',
            snapshotDate: d,
          },
        },
        update: {},
        create: {
          userId: demoInvestor.id,
          currency: 'USD',
          walletBalance: isPostInvest ? walletAfterInvest : depositAmount,
          totalInvested: isPostInvest ? investAmount : BigInt(0),
          totalReturns: accrued,
          activeInvestments: isPostInvest ? 1 : 0,
          snapshotDate: d,
        },
      });
    }
    console.log('✓ Seeded balanced USD demo deposit, active fund allocation & 14-day snapshots');
  }

  // ─── 8. Multi-Currency FX Rates ──────────────────────────
  const fxPairs = [
    { baseCurrency: 'USD', quoteCurrency: 'EUR', rate: 0.9259, spreadBps: 25 },
    { baseCurrency: 'EUR', quoteCurrency: 'USD', rate: 1.08, spreadBps: 25 },
    { baseCurrency: 'USD', quoteCurrency: 'GBP', rate: 0.7874, spreadBps: 25 },
    { baseCurrency: 'GBP', quoteCurrency: 'USD', rate: 1.27, spreadBps: 25 },
    { baseCurrency: 'USD', quoteCurrency: 'NGN', rate: 1540.0, spreadBps: 40 },
    { baseCurrency: 'NGN', quoteCurrency: 'USD', rate: 0.000649, spreadBps: 40 },
    { baseCurrency: 'EUR', quoteCurrency: 'GBP', rate: 0.8504, spreadBps: 30 },
    { baseCurrency: 'GBP', quoteCurrency: 'EUR', rate: 1.1759, spreadBps: 30 },
  ];

  for (const fx of fxPairs) {
    await prisma.exchangeRate.upsert({
      where: {
        baseCurrency_quoteCurrency: {
          baseCurrency: fx.baseCurrency,
          quoteCurrency: fx.quoteCurrency,
        },
      },
      update: { rate: fx.rate, spreadBps: fx.spreadBps, isActive: true },
      create: { ...fx, updatedBy: adminUser.id },
    });
  }
  console.log(`✓ ${fxPairs.length} multi-currency FX rates synced`);

  // ─── 9. Platform Settings ────────────────────────────────
  const settings = [
    { key: 'PLATFORM_NAME', value: 'Tesla Invest', description: 'Platform brand name', isPublic: true },
    { key: 'PLATFORM_CURRENCY', value: 'USD', description: 'Primary platform currency', isPublic: true },
    {
      key: 'SUPPORTED_CURRENCIES',
      value: ['USD', 'EUR', 'GBP', 'NGN'],
      description: 'Enabled wallet & fund currencies',
      isPublic: true,
    },
    { key: 'MIN_DEPOSIT_MINOR', value: 2500, description: 'Minimum deposit in USD cents ($25.00)', isPublic: true },
    { key: 'MAX_DEPOSIT_MINOR', value: 50000000, description: 'Maximum single deposit in USD cents ($500,000)', isPublic: true },
    { key: 'MIN_WITHDRAWAL_MINOR', value: 2500, description: 'Minimum withdrawal in USD cents ($25.00)', isPublic: true },
    { key: 'WITHDRAWAL_FEE_BPS', value: 50, description: 'Withdrawal processing fee in basis points (0.50%)', isPublic: true },
    { key: 'DUAL_APPROVAL_THRESHOLD_MINOR', value: 5000000, description: 'Withdrawals >= $50,000 USD equivalent require two distinct admins', isPublic: false },
    { key: 'TIER1_DAILY_WITHDRAWAL_LIMIT_MINOR', value: 500000, description: 'KYC Tier 1 daily withdrawal cap ($5,000 USD)', isPublic: true },
    { key: 'TIER2_DAILY_WITHDRAWAL_LIMIT_MINOR', value: 25000000, description: 'KYC Tier 2 daily withdrawal cap ($250,000 USD)', isPublic: true },
    { key: 'KYC_REQUIRED_FOR_INVESTMENT', value: true, description: 'Require approved KYC before investing or withdrawing', isPublic: true },
    { key: 'PAUSE_DEPOSITS', value: false, description: 'Emergency circuit breaker for deposits', isPublic: true },
    { key: 'PAUSE_WITHDRAWALS', value: false, description: 'Emergency circuit breaker for withdrawals', isPublic: true },
    { key: 'REFERRAL_REWARD_MINOR', value: 2500, description: 'Referral reward in USD cents ($25.00)', isPublic: true },
    {
      key: 'WELCOME_REWARD_ENABLED',
      value: true,
      description: 'Enable one-time USD welcome reward bonus on first qualifying fund subscription',
      isPublic: true,
    },
    { key: 'MAINTENANCE_MODE', value: false, description: 'Enable maintenance mode', isPublic: true },
  ];

  for (const s of settings) {
    await prisma.platformSetting.upsert({
      where: { key: s.key },
      update: { value: s.value, description: s.description, isPublic: s.isPublic },
      create: s,
    });
  }
  console.log(`✓ ${settings.length} platform settings synced`);

  // Also set suitability profile for demo investor
  await prisma.user.update({
    where: { id: demoInvestor.id },
    data: {
      riskTolerance: 'MODERATE',
      suitabilityCompletedAt: new Date(),
      suitabilityProfile: {
        horizon: 'MEDIUM_TERM',
        experience: 'INTERMEDIATE',
        sourceOfFunds: 'EMPLOYMENT_AND_SAVINGS',
        annualIncomeBracket: '100K_250K',
      },
      beneficiary: {
        name: 'Marcus Mercer',
        relationship: 'Spouse',
        email: 'marcus.mercer@example.com',
      },
    },
  });

  // ─── 10. Curated Research & News Articles ─────────────────
  const newsArticles = [
    {
      slug: 'q3-utility-energy-storage-expansion',
      title: 'Utility-Scale Megapack Deployments Drive Clean Energy Fund Performance',
      excerpt: 'Quarterly grid storage installations surpassed 14 GWh, supporting target fixed-income allocations.',
      content: `# Clean Energy Storage Expansion\n\nUtility-scale battery storage continues to anchor long-duration energy contracts across North America and Europe.\n\n## Portfolio Impact\n- Diversified contracted cash flows\n- Lower volatility relative to spot equity exposure\n\n*For portfolio demonstration purposes only.*`,
      imageKey: '/images/cybertruck.png',
      category: 'Clean Energy',
      isPublished: true,
      publishedAt: new Date(Date.now() - 4 * 86400_000),
    },
    {
      slug: 'multi-currency-treasury-reserves-launch',
      title: 'Tesla Invest Introduces Multi-Currency USD, EUR, GBP & NGN Wallets',
      excerpt: 'Investors can now hold multi-currency cash reserves and allocate seamlessly across curated funds.',
      content: `# Multi-Currency Treasury Infrastructure\n\nEvery investor account now provisions isolated double-entry ledger accounts per currency, guaranteeing atomic balance verification and instant auditability.\n\n## Highlights\n- Double-entry immutable ledger\n- USD primary reporting with EUR, GBP, and NGN wallet support`,
      imageKey: '/images/model_s.png',
      category: 'Platform News',
      isPublished: true,
      publishedAt: new Date(Date.now() - 2 * 86400_000),
    },
    {
      slug: 'understanding-curated-fund-risk-tiers',
      title: 'Understanding Fixed-Income vs. Variable Innovation Fund Risk',
      excerpt: 'A practical framework for balancing liquidity reserves with higher-conviction thematic mandates.',
      content: `# Risk & Asset Allocation Guide\n\nChoosing between Low, Medium, and High risk mandates depends on lockup horizon and liquidity requirements.\n\n- **Low Risk:** Short-term liquidity & contracted infrastructure notes\n- **Medium Risk:** Balanced clean-energy project participation\n- **High Risk:** Long-horizon autonomous & AI research allocations`,
      imageKey: '/images/roadster.png',
      category: 'Education',
      isPublished: true,
      publishedAt: new Date(Date.now() - 1 * 86400_000),
    },
  ];

  for (const article of newsArticles) {
    await prisma.news.upsert({
      where: { slug: article.slug },
      update: { ...article },
      create: { ...article, authorId: adminUser.id },
    });
  }
  console.log(`✓ ${newsArticles.length} news articles synced`);

  console.log('\n✅ Tesla Invest database seeded successfully!');
  console.log('   Admin:    admin@teslainvest.local    / Admin@123456!');
  console.log('   Investor: investor@teslainvest.local / Investor@123!');
}

async function ensureUserCurrencyAccounts(userId: string, label: string, currency: string) {
  await prisma.wallet.upsert({
    where: { userId_currency: { userId, currency } },
    update: {},
    create: { userId, currency },
  });

  const wallet = await prisma.ledgerAccount.upsert({
    where: { code: `INVESTOR_WALLET_${userId}_${currency}` },
    update: {},
    create: {
      code: `INVESTOR_WALLET_${userId}_${currency}`,
      name: `Investor Wallet (${currency}) — ${label}`,
      type: 'LIABILITY',
      currency,
      userId,
    },
  });

  const reserved = await prisma.ledgerAccount.upsert({
    where: { code: `INVESTOR_RESERVED_${userId}_${currency}` },
    update: {},
    create: {
      code: `INVESTOR_RESERVED_${userId}_${currency}`,
      name: `Investor Reserved (${currency}) — ${label}`,
      type: 'LIABILITY',
      currency,
      userId,
    },
  });

  const returns = await prisma.ledgerAccount.upsert({
    where: { code: `INVESTOR_RETURNS_${userId}_${currency}` },
    update: {},
    create: {
      code: `INVESTOR_RETURNS_${userId}_${currency}`,
      name: `Investor Returns (${currency}) — ${label}`,
      type: 'LIABILITY',
      currency,
      userId,
    },
  });

  return { wallet, reserved, returns };
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
