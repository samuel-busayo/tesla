import {
  calculateBpsMinor,
  calculateFeeMinor,
  calculateProRataReturnMinor,
  convertCurrencyMinor,
} from './money.util';

describe('money.util', () => {
  it('computes exact integer fee without floating-point drift', () => {
    expect(calculateFeeMinor(BigInt(100000), 0.5)).toBe(BigInt(500)); // 0.5% of $1,000 = $5
    expect(calculateFeeMinor(BigInt(100000), 1.25)).toBe(BigInt(1250)); // 1.25% of $1,000 = $12.50
    expect(calculateFeeMinor(BigInt(100000), 0)).toBe(BigInt(0));
  });

  it('computes basis-point fees accurately', () => {
    expect(calculateBpsMinor(BigInt(50000), 50)).toBe(BigInt(250)); // 50 bps = 0.50% of $500 = $2.50
    expect(calculateBpsMinor(BigInt(100000), 200)).toBe(BigInt(2000)); // 200 bps = 2.00%
  });

  it('computes pro-rata annualized return in minor units', () => {
    // $10,000 (1_000_000 cents) at 8.5% p.a. for 90 days = 20,958 cents
    const ret = calculateProRataReturnMinor(BigInt(1000000), 8.5, 90);
    expect(ret).toBe(BigInt(20958));
  });

  it('converts between supported currencies consistently', () => {
    const eurFromUsd = convertCurrencyMinor(BigInt(10000), 'USD', 'EUR');
    expect(eurFromUsd).toBeGreaterThan(BigInt(8000));
    expect(eurFromUsd).toBeLessThan(BigInt(10000));
    expect(convertCurrencyMinor(BigInt(10000), 'USD', 'USD')).toBe(BigInt(10000));
  });
});

