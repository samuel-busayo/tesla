export function renderBrandAppleIcon() {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#0A0A0C',
        borderRadius: 40,
        border: '5px solid rgba(232, 33, 39, 0.45)',
      }}
    >
      <svg width="118" height="118" viewBox="0 0 64 64">
        <path d="M10 11h44v10H37v32H27V21H10V11z" fill="#E82127" />
      </svg>
    </div>
  );
}

export function renderBrandSocialCard() {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '64px 72px',
        backgroundColor: '#0A0A0C',
        backgroundImage:
          'linear-gradient(135deg, #0A0A0C 0%, #121218 60%, #240B0E 100%)',
        color: '#FFFFFF',
        fontFamily: 'sans-serif',
      }}
    >
      {/* Top Brand Lockup */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div
            style={{
              width: 58,
              height: 58,
              borderRadius: 14,
              backgroundColor: '#121216',
              border: '2px solid rgba(232, 33, 39, 0.55)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <svg width="36" height="36" viewBox="0 0 64 64">
              <path d="M10 11h44v10H37v32H27V21H10V11z" fill="#E82127" />
            </svg>
          </div>
          <svg width="210" height="34" viewBox="0 0 220 35">
            <path d="M0 0h36v8h-14v27h-8V8H0V0z" fill="#E82127" />
            <path d="M46 0h36v8H46V0z M46 13.5h36v8H46v-8z M46 27h36v8H46v-8z" fill="#E82127" />
            <path d="M92 0h36v8h-26v5h26v22H92v-8h26v-6H92V0z" fill="#E82127" />
            <path d="M138 0h8v27h28v8h-36V0z" fill="#E82127" />
            <path d="M184 0h36v35h-8v-27h-20v27h-8V0z" fill="#E82127" />
          </svg>
          <div
            style={{
              padding: '6px 14px',
              borderRadius: 8,
              backgroundColor: '#E82127',
              color: '#FFFFFF',
              fontSize: 18,
              fontWeight: 800,
              letterSpacing: '0.16em',
            }}
          >
            INVEST
          </div>
        </div>
        <div
          style={{
            fontSize: 16,
            fontWeight: 700,
            color: '#10B981',
            padding: '8px 16px',
            borderRadius: 999,
            border: '1px solid rgba(16, 185, 129, 0.35)',
            backgroundColor: 'rgba(16, 185, 129, 0.1)',
          }}
        >
          USD · EUR · GBP · NGN
        </div>
      </div>

      {/* Main Copy */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 960 }}>
        <div style={{ fontSize: 58, fontWeight: 900, lineHeight: 1.08, letterSpacing: '-0.02em' }}>
          Curated Clean-Energy &amp; Mobility Funds.
        </div>
        <div style={{ fontSize: 24, color: '#A1A1AA', lineHeight: 1.4 }}>
          Multi-currency wallets, transparent fixed and variable yield tiers, tiered KYC governance, and a PostgreSQL double-entry ledger.
        </div>
      </div>

      {/* Bottom Metric Strip */}
      <div style={{ display: 'flex', gap: 20 }}>
        {[
          { label: 'TARGET ANNUAL YIELD', value: '5.25% – 14.50%' },
          { label: 'ACCOUNTING CORE', value: 'Double-Entry SQL' },
          { label: 'SECURITY', value: '2FA · Dual-Approval' },
        ].map((item) => (
          <div
            key={item.label}
            style={{
              display: 'flex',
              flexDirection: 'column',
              padding: '16px 24px',
              borderRadius: 16,
              backgroundColor: '#121216',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              minWidth: 260,
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 700, color: '#E82127', letterSpacing: '0.08em' }}>
              {item.label}
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#FFFFFF', marginTop: 6 }}>
              {item.value}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

