'use client';
import { useState } from 'react';
import { Plate, type PlateType } from '@caraj/ui';

interface Exit {
  id: string;
  type: string;
  reason: string;
  status: string;
  recipient_name?: string | null;
  scheduled_at?: string | null;
  amount_due_minor?: string | number;
  order_code: string;
  make?: string;
  model?: string;
  year?: number;
  plate_letters?: string;
  plate_digits?: string;
  plate_type?: string;
  bay?: string;
}
interface Bill { client: string; vehicles: string | number; storage_days: string | number; total_minor: string | number }
const plateType = (t?: string): PlateType => (t === 'transport' ? 'transport' : t === 'truck' ? 'truck' : 'private');
const sar = (m: string | number) => (Number(m) / 100).toLocaleString('en-US', { minimumFractionDigits: (Number(m) / 100) % 1 ? 2 : 0 });
const TYPE_AR: Record<string, string> = { temporary: 'مؤقت', permanent: 'نهائي' };
const REASON_AR: Record<string, string> = { assessment: 'تقدير', auction_sale: 'بيع مزاد', owner_request: 'طلب المالك', package_end: 'انتهاء الباقة', trip: 'رحلة', maintenance: 'صيانة' };
const STATUS_AR: Record<string, { t: string; bg: string; fg: string }> = {
  requested: { t: 'مطلوب', bg: '#FDF1D6', fg: '#6B4700' },
  prepared: { t: 'جاهز للتسليم', bg: '#E7EEFA', fg: '#1D4A8C' },
  handed_over: { t: 'سُلّم', bg: '#E3EFEA', fg: '#0B4539' },
};
const TAB = (on: boolean) => ({ height: 40, padding: '0 18px', borderRadius: 999, border: `1px solid ${on ? '#0E1B24' : '#E6E4DE'}`, background: on ? '#0E1B24' : '#FFFFFF', color: on ? '#FFFFFF' : '#34424C', fontFamily: 'inherit', fontWeight: 700, fontSize: 14, cursor: 'pointer' });
const TH = { textAlign: 'right' as const, fontSize: 13, color: '#5A6670', fontWeight: 600, padding: '12px 16px', borderBottom: '1px solid #E6E4DE', whiteSpace: 'nowrap' as const };
const TD = { padding: '12px 16px', borderBottom: '1px solid #EEECE6', fontSize: 14 } as const;

export function WarehouseExitsView({ exits, billing }: { exits: Exit[]; billing: Bill[] }) {
  const [tab, setTab] = useState<'exits' | 'billing'>('exits');
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', gap: 8 }}>
        <button onClick={() => setTab('exits')} style={TAB(tab === 'exits')}>الخروج</button>
        <button onClick={() => setTab('billing')} style={TAB(tab === 'billing')}>الفوترة الشهرية</button>
      </div>

      {tab === 'exits' ? (
        <div style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, overflow: 'hidden' }}>
          <div style={{ padding: '14px 20px', fontSize: 12.5, color: '#6A747C', borderBottom: '1px solid #EEECE6' }}>لا تخرج مركبة إلا لطرف موثّق — ناقل مسند أو مشترٍ أو مالك — برمز تحقق يصله على جواله.</div>
          {exits.length === 0 ? (
            <div style={{ padding: 28, textAlign: 'center', color: '#6A747C' }}>لا طلبات خروج.</div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr>{['المركبة', 'الموقع', 'نوع الخروج', 'يستلمها', 'الموعد', 'الحالة'].map((h) => <th key={h} style={TH}>{h}</th>)}</tr></thead>
              <tbody>
                {exits.map((e) => {
                  const st = STATUS_AR[e.status] ?? STATUS_AR.requested;
                  return (
                    <tr key={e.id}>
                      <td style={TD}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          {e.plate_letters ? <Plate letters={e.plate_letters} digits={e.plate_digits ?? ''} type={plateType(e.plate_type)} width={78} /> : null}
                          <span>{[e.make, e.model, e.year].filter(Boolean).join(' ')}</span>
                        </div>
                      </td>
                      <td style={TD} dir="ltr">{e.bay ?? '—'}</td>
                      <td style={TD}>{TYPE_AR[e.type] ?? e.type} · {REASON_AR[e.reason] ?? e.reason}</td>
                      <td style={TD}>{e.recipient_name ?? '—'}</td>
                      <td style={TD}>{e.scheduled_at ? new Date(e.scheduled_at).toLocaleDateString('ar') : '—'}</td>
                      <td style={TD}><span style={{ fontSize: 12.5, fontWeight: 700, borderRadius: 999, padding: '4px 10px', background: st.bg, color: st.fg }}>{st.t}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
          <div style={{ padding: '12px 20px', fontSize: 11.5, color: '#8696A1' }}>الخروج النهائي يغلق احتساب التخزين ويُضاف لفاتورة الشهر. الخروج المؤقت لا يوقف الاحتساب.</div>
        </div>
      ) : (
        <div style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, overflow: 'hidden' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid #EEECE6' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <b style={{ fontSize: 15 }}>فواتير التخزين · الشهر الحالي</b>
              <span style={{ fontSize: 12, color: '#6A747C' }}>تُصدر آلياً آخر يوم في الشهر. المسوّدات قابلة للمراجعة قبلها.</span>
            </div>
            <button style={{ height: 40, padding: '0 16px', borderRadius: 10, border: 0, background: '#0F5C4D', color: '#FFFFFF', fontFamily: 'inherit', fontWeight: 700, fontSize: 13.5, cursor: 'pointer' }}>إصدار الفواتير</button>
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr>{['العميل', 'المركبات', 'أيام التخزين', 'الإجمالي مع الضريبة'].map((h) => <th key={h} style={TH}>{h}</th>)}</tr></thead>
            <tbody>
              {billing.map((b, i) => (
                <tr key={i}>
                  <td style={{ ...TD, fontWeight: 600 }}>{b.client}</td>
                  <td style={TD} dir="ltr">{Number(b.vehicles)}</td>
                  <td style={TD} dir="ltr">{Number(b.storage_days).toLocaleString('en-US')}</td>
                  <td style={{ ...TD, fontFamily: "'Readex Pro', sans-serif" }}>{sar(b.total_minor)} ر.س</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
