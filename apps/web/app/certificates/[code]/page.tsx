import { Plate, type PlateType } from '@caraj/ui';
import { apiGet } from '@/lib/api';

interface Cert {
  code: string;
  issued_at: string;
  order_code: string;
  service: string;
  make?: string;
  model?: string;
  year?: number;
  plate_letters?: string;
  plate_digits?: string;
  plate_type?: string;
  vin?: string;
  recipient_name?: string;
  provider_name?: string;
  from_label?: string;
  to_label?: string;
}
const plateType = (t?: string): PlateType => (t === 'transport' ? 'transport' : t === 'truck' ? 'truck' : 'private');
const fmt = (iso: string) => {
  const d = new Date(iso);
  const M = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${d.getDate()} ${M[d.getMonth()]} ${d.getFullYear()} · ${hh}:${mm}`;
};
const K = ({ k, v }: { k: string; v?: React.ReactNode }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 13.5, padding: '7px 0', borderBottom: '1px solid #F0EEE8' }}>
    <span style={{ color: '#6A747C' }}>{k}</span>
    <span style={{ fontWeight: 600, textAlign: 'end' }}>{v ?? '—'}</span>
  </div>
);
const SEC = { background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 20 } as const;
const H = { margin: '0 0 8px', fontSize: 14, fontWeight: 700, color: '#0F5C4D' } as const;

export default async function CertificatePage({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ t?: string }> }) {
  const { code } = await params;
  const { t } = await searchParams;
  let c: Cert | null = null;
  try {
    c = await apiGet<Cert>(`/certificates/${code}?t=${encodeURIComponent(t ?? '')}`);
  } catch {
    c = null;
  }
  if (!c) {
    return (
      <div dir="rtl" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif", background: '#F4F3EF', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#912018' }}>
        تعذّر التحقق من المحضر — الرابط غير صحيح أو منتهٍ.
      </div>
    );
  }
  const verifyUrl = `caraj.sa/v/${c.code}`;
  return (
    <div dir="rtl" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif", background: '#F4F3EF', minHeight: '100vh', color: '#0E1B24' }}>
      <div style={{ maxWidth: 680, margin: '0 auto', padding: '32px 20px 60px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #0F5C4D', paddingBottom: 14 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ width: 30, height: 30, borderRadius: 8, background: '#0F5C4D', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#F2B33D" strokeWidth={2.2} aria-hidden="true"><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="2.5" fill="#F2B33D" /></svg>
              </span>
              <b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 20 }}>كراج</b>
            </div>
            <span style={{ fontSize: 12, color: '#6A747C' }}>منصة خدمات المركبات</span>
          </div>
          <div style={{ textAlign: 'end' }}>
            <b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 16 }}>محضر تسليم مركبة</b>
            <div dir="ltr" style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 13, color: '#5A6670', letterSpacing: 1 }}>{c.code} · {c.order_code}</div>
            <div style={{ fontSize: 12, color: '#6A747C' }}>صدر {fmt(c.issued_at)}</div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <section style={{ ...SEC, flex: '1 1 260px' }}>
            <h2 style={H}>الأطراف</h2>
            <K k="الناقل" v={c.provider_name} />
            <K k="المستلم" v={c.recipient_name} />
          </section>
          <section style={{ ...SEC, flex: '1 1 260px' }}>
            <h2 style={H}>المركبة</h2>
            <K k="المركبة" v={[c.make, c.model, c.year].filter(Boolean).join(' ')} />
            <K k="رقم الهيكل" v={c.vin ? <span dir="ltr">{c.vin}</span> : '—'} />
          </section>
        </div>

        <section style={{ ...SEC, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <h2 style={H}>الرحلة</h2>
            <div style={{ fontSize: 13.5 }}>الاستلام · {c.from_label}</div>
            <div style={{ fontSize: 13.5 }}>التسليم · {c.to_label}</div>
          </div>
          {c.plate_letters ? <Plate letters={c.plate_letters} digits={c.plate_digits ?? ''} type={plateType(c.plate_type)} width={150} /> : null}
        </section>

        <section style={{ ...SEC, display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
          <div style={{ width: 108, height: 108, borderRadius: 12, background: '#FFFFFF', border: '2px solid #0E1B24', display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gridTemplateRows: 'repeat(5,1fr)', padding: 8, gap: 2 }} aria-label="رمز QR">
            {Array.from({ length: 25 }).map((_, i) => <span key={i} style={{ background: (i * 7 + 3) % 3 === 0 ? '#0E1B24' : 'transparent', borderRadius: 1 }} />)}
          </div>
          <div style={{ flex: 1, minWidth: 180 }}>
            <h2 style={H}>التحقق من صحة المحضر</h2>
            <div dir="ltr" style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 14, fontWeight: 600 }}>{verifyUrl}</div>
            <p style={{ fontSize: 11.5, color: '#6A747C', margin: '8px 0 0' }}>مستند صادر آلياً من منصة كراج. أي تعديل عليه يبطله. تحقّق المستلم برمز OTP على هاتفه وقت التسليم.</p>
          </div>
        </section>
      </div>
    </div>
  );
}
