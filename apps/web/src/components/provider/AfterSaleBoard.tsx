'use client';

import { useState } from 'react';

interface Sale { lot_code: string; lot_no: number; stage: string; hammer_minor: string | number; buyer_commission_minor?: string | number; seller_commission_minor?: string | number; due_at?: string; make_text?: string; year?: number; buyer_name?: string; seller_name?: string }

const STAGE: Record<string, [string, string, string]> = {
  seller_decision: ['قرار البائع', '#F3E8F7', '#6B2C85'], payment: ['بانتظار الدفع', '#FDF1D6', '#6B4700'], ownership: ['نقل الملكية', '#E7EEFA', '#1D4A8C'],
  delivery: ['التسليم', '#E7EEFA', '#1D4A8C'], seller_payout: ['تحويل للبائع', '#E7EEFA', '#1D4A8C'], done: ['مكتمل', '#E3EFEA', '#0B4539'],
  defaulted: ['تخلّف عن السداد', '#FBE4DD', '#912018'], cancelled: ['ملغى', '#F0EEE8', '#34424C'],
};
const sar = (m?: string | number) => (m ? `${(Number(m) / 100).toLocaleString('en-US')} ر.س` : '—');

export function AfterSaleBoard({ initial }: { initial: Sale[] }) {
  const [sales, setSales] = useState(initial);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const act = async (lot: string, path: 'pay' | 'advance' | 'payout' | 'reoffer') => {
    setBusy(lot); setMsg(null);
    try {
      const r = await fetch(`/api/provider/auctions/sales/${lot}/${path}`, { method: 'POST' });
      const d = await r.json();
      if (r.ok) {
        const stage = d.stage ?? (path === 'reoffer' ? (d.reoffered ? 'payment' : 'defaulted') : undefined);
        if (stage) setSales((ss) => ss.map((x) => (x.lot_code === lot ? { ...x, stage } : x)));
        setMsg(path === 'pay' ? `حُصّل الدفع (${sar(d.buyerPaidMinor)})` : path === 'payout' ? `حُوّل للبائع (${sar(d.sellerNetMinor)})` : path === 'reoffer' ? (d.reoffered ? 'عُرض على المزايد الثاني' : 'تخلّف — أُعيد الإدراج') : `انتقل إلى ${STAGE[d.stage]?.[0] ?? d.stage}`);
      } else setMsg(d.error ?? 'تعذّر');
    } finally { setBusy(null); }
  };

  return (
    <div style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div><h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>ما بعد البيع</h1><p style={{ margin: '6px 0 0', color: '#5A6670' }}>تابع كل بيع عبر مراحله: الدفع، نقل الملكية، التسليم، ثم تحويل الحصيلة للبائع. عند تخلّف الفائز يُعرض على المزايد الثاني.</p></div>
      {msg ? <div style={{ fontSize: 13.5, color: '#0B4539', fontWeight: 600 }}>{msg}</div> : null}
      {sales.map((s) => {
        const st = STAGE[s.stage] ?? STAGE.payment;
        return (
          <div key={s.lot_code} style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div><b style={{ fontSize: 15 }}>{s.lot_no}. {[s.make_text, s.year].filter(Boolean).join(' ')}</b> <span dir="ltr" style={{ color: '#5A6670', fontFamily: "'Readex Pro', sans-serif" }}>{s.lot_code}</span><br /><span style={{ fontSize: 12.5, color: '#5A6670' }}>المشتري {s.buyer_name ?? '—'} · البائع {s.seller_name ?? '—'}</span></div>
              <span style={{ fontSize: 12, fontWeight: 700, borderRadius: 999, padding: '3px 10px', background: st[1], color: st[2] }}>{st[0]}</span>
            </div>
            <div style={{ display: 'flex', gap: 16, fontSize: 13, color: '#5A6670', flexWrap: 'wrap' }}><span>المطرقة <b style={{ color: '#0E1B24', fontFamily: "'Readex Pro', sans-serif" }}>{sar(s.hammer_minor)}</b></span><span>عمولة مشترٍ {sar(s.buyer_commission_minor)}</span><span>عمولة بائع {sar(s.seller_commission_minor)}</span></div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {s.stage === 'payment' ? <>
                <button onClick={() => act(s.lot_code, 'pay')} disabled={busy === s.lot_code} style={btnGreen}>تحصيل الدفع</button>
                <button onClick={() => act(s.lot_code, 'reoffer')} disabled={busy === s.lot_code} style={btnDanger}>تخلّف · عرض ثانٍ</button>
              </> : null}
              {s.stage === 'ownership' || s.stage === 'delivery' ? <button onClick={() => act(s.lot_code, 'advance')} disabled={busy === s.lot_code} style={btnDark}>{s.stage === 'ownership' ? 'بدء نقل الملكية' : 'تأكيد التسليم'}</button> : null}
              {s.stage === 'seller_payout' ? <button onClick={() => act(s.lot_code, 'payout')} disabled={busy === s.lot_code} style={btnGreen}>تحويل الحصيلة للبائع</button> : null}
              {s.stage === 'done' ? <span style={{ fontSize: 13, color: '#0B4539', fontWeight: 600 }}>✓ اكتملت الصفقة</span> : null}
            </div>
          </div>
        );
      })}
      {!sales.length ? <div style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 28, textAlign: 'center', color: '#6A747C' }}>لا مبيعات بعد.</div> : null}
    </div>
  );
}

const btnGreen: React.CSSProperties = { height: 40, padding: '0 16px', borderRadius: 10, border: 0, background: '#0F5C4D', color: '#FFFFFF', fontWeight: 700, fontSize: 13.5, cursor: 'pointer', fontFamily: 'inherit' };
const btnDark: React.CSSProperties = { ...btnGreen, background: '#0B1620' };
const btnDanger: React.CSSProperties = { height: 40, padding: '0 14px', borderRadius: 10, border: '1px solid #E8B4A8', background: '#FFFFFF', color: '#912018', fontWeight: 700, fontSize: 13.5, cursor: 'pointer', fontFamily: 'inherit' };
