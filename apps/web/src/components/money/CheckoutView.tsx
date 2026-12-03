'use client';
import { useState } from 'react';

const sar = (m: number) => (m / 100).toLocaleString('en-US', { minimumFractionDigits: 2 });

interface Bank { bankName: string; accountName: string; iban: string; accountNumber: string }

export function CheckoutView({ code, title, subtitle, priceMinor, vatMinor, totalMinor, walletMinor }: { code: string; title: string; subtitle: string; priceMinor: number; vatMinor: number; totalMinor: number; walletMinor: number }) {
  const [method, setMethod] = useState<'card' | 'wallet' | 'bank'>('card');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bank, setBank] = useState<Bank | null>(null); // set once a bank transfer is submitted
  const walletCovers = walletMinor >= totalMinor;

  async function pay() {
    setBusy(true); setError(null);
    try {
      const body = method === 'wallet' ? { method: 'wallet', walletPartMinor: totalMinor } : method === 'bank' ? { method: 'bank_transfer' } : { method: 'card' };
      const res = await fetch(`/api/money/checkout/${code}`, { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'include', body: JSON.stringify(body) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error ?? `HTTP ${res.status}`);
      if (method === 'bank' && data?.bank) { setBank(data.bank as Bank); setBusy(false); return; }
      window.location.href = `/orders/${code}`;
    } catch (e) { setError((e as Error).message); setBusy(false); }
  }

  const CARD = { background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 20, padding: 18 } as const;

  // Submitted bank transfer → show the account instructions and the reference.
  if (bank) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <section style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center', textAlign: 'center' }}>
          <span style={{ width: 52, height: 52, borderRadius: 16, background: '#FDF1D6', color: '#6B4700', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26 }}>⏳</span>
          <b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 18 }}>طلبك بانتظار تأكيد التحويل</b>
          <span style={{ fontSize: 13, color: '#6A747C', lineHeight: 1.7 }}>حوّل المبلغ إلى الحساب أدناه واكتب رقم الطلب في خانة التحويل. يُؤكَّد طلبك بعد استلام المبلغ.</span>
        </section>
        <section style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <BankRow k="البنك" v={bank.bankName} />
          <BankRow k="اسم الحساب" v={bank.accountName} />
          <BankRow k="الآيبان" v={bank.iban} mono />
          <BankRow k="رقم الحساب" v={bank.accountNumber} mono />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #EEECE6', paddingTop: 10 }}>
            <span style={{ fontSize: 13, color: '#6A747C' }}>المبلغ · المرجع</span>
            <span style={{ fontFamily: "'Readex Pro', sans-serif", fontWeight: 700 }}><span dir="ltr">{sar(totalMinor)} ر.س</span> · <span dir="ltr">{code}</span></span>
          </div>
        </section>
        <a href={`/orders/${code}`} style={{ height: 54, borderRadius: 16, background: '#0F5C4D', color: '#FFFFFF', fontWeight: 700, fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}>متابعة الطلب</a>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <section style={{ ...CARD }}>
        <b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 17 }}>{title}</b>
        <div style={{ fontSize: 13, color: '#6A747C', marginTop: 4 }}>{subtitle}</div>
      </section>

      <section style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <Row k="الخدمة" v={sar(priceMinor)} />
        <Row k="ضريبة القيمة المضافة 15%" v={sar(vatMinor)} />
        <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #EEECE6', paddingTop: 8, fontWeight: 700 }}>
          <span>الإجمالي</span><b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 17 }}>{sar(totalMinor)} ر.س</b>
        </div>
      </section>

      <section style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <b style={{ fontSize: 15 }}>طريقة الدفع</b>
        <button onClick={() => setMethod('card')} style={pm(method === 'card')}>
          <span>بطاقة ••• 4040</span><span>{method === 'card' ? '✓' : ''}</span>
        </button>
        <button onClick={() => walletCovers && setMethod('wallet')} disabled={!walletCovers} style={{ ...pm(method === 'wallet'), opacity: walletCovers ? 1 : 0.5 }}>
          <span>المحفظة · {sar(walletMinor)} ر.س{walletCovers ? '' : ' (رصيد غير كافٍ)'}</span><span>{method === 'wallet' ? '✓' : ''}</span>
        </button>
        <button onClick={() => setMethod('bank')} style={pm(method === 'bank')}>
          <span>تحويل بنكي</span><span>{method === 'bank' ? '✓' : ''}</span>
        </button>
      </section>

      {method === 'bank' ? <span style={{ fontSize: 12, color: '#6A747C', textAlign: 'center' }}>ستظهر تعليمات الحساب البنكي بعد تأكيد الطلب.</span> : null}
      {error ? <span style={{ color: '#912018', fontSize: 13 }}>{error}</span> : null}
      <button onClick={pay} disabled={busy} style={{ height: 54, borderRadius: 16, border: 0, background: '#0F5C4D', color: '#FFFFFF', fontFamily: 'inherit', fontWeight: 700, fontSize: 16, cursor: 'pointer' }}>{busy ? '…' : method === 'bank' ? `أكّد الطلب · ${sar(totalMinor)} ر.س` : `ادفع ${sar(totalMinor)} ر.س`}</button>
      <span style={{ fontSize: 11.5, color: '#8696A1', textAlign: 'center' }}>يُحجز المبلغ لدى كراج حتى تأكيد التسليم.</span>
    </div>
  );
}
function BankRow({ k, v, mono }: { k: string; v: string; mono?: boolean }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, fontSize: 13.5 }}>
      <span style={{ color: '#6A747C', flexShrink: 0 }}>{k}</span>
      <span style={{ fontWeight: 600, fontFamily: mono ? "'Readex Pro', sans-serif" : 'inherit', letterSpacing: mono ? 0.5 : 0, textAlign: 'left' }} dir={mono ? 'ltr' : 'rtl'}>{v}</span>
    </div>
  );
}
const pm = (on: boolean) => ({ height: 52, borderRadius: 12, cursor: 'pointer', fontFamily: 'inherit', fontSize: 14, fontWeight: 600, display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 16px', border: on ? '2px solid #0F5C4D' : '1px solid #CFCBC0', background: on ? '#F1F7F4' : '#FFFFFF', color: '#0E1B24' } as const);
function Row({ k, v }: { k: string; v: string }) {
  return <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5 }}><span style={{ color: '#6A747C' }}>{k}</span><span style={{ fontFamily: "'Readex Pro', sans-serif" }}>{v} ر.س</span></div>;
}
