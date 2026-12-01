import { Plate, StatusPill, type PlateType } from '@caraj/ui';
import { ORDER_STATUS, SERVICE_AR, money, sar, vehicleLabel } from '@/lib/orders';

export interface Stop {
  seq: number;
  role: string;
  kind: string;
  label: string;
  contact_name?: string | null;
  otp_required?: boolean;
  arrived_at?: string | null;
  departed_at?: string | null;
}
export interface HistoryEntry {
  from_status?: string | null;
  to_status: string;
  note?: string | null;
  at: string;
}
export interface OrderDetail {
  code: string;
  service: string;
  status: string;
  customer_kind?: string;
  price_minor?: string | number;
  vat_minor?: string | number;
  total_minor: string | number;
  plate_letters?: string;
  plate_digits?: string;
  plate_type?: string;
  make?: string;
  model?: string;
  year?: number;
  provider_name?: string;
  customer_name_snapshot?: string | null;
  transport?: { truck_kind?: string | null; vehicle_condition?: string; is_assessment_trip?: boolean; insurance_addon?: boolean; notes?: string | null } | null;
  stops: Stop[];
  history: HistoryEntry[];
  photos: { stage: string; angle: string; taken_at: string }[];
  assignment?: { driver_name?: string; plate_letters?: string; plate_digits?: string; truck_kind?: string | null } | null;
  certificate?: { code: string; verify_token: string; issued_at: string } | null;
}

const plateType = (t?: string): PlateType => (t === 'transport' ? 'transport' : t === 'truck' ? 'truck' : 'private');
const ROLE_AR: Record<string, string> = { pickup: 'الاستلام', stop: 'محطة', final: 'التسليم' };
const TRUCK_AR: Record<string, string> = { flatbed: 'سطحة', hydraulic_flatbed: 'سطحة هيدروليك', enclosed_flatbed: 'سطحة مغلقة', carrier_8: 'ناقلة 8 سيارات' };
export const fmtDateTime = (iso?: string | null) => {
  if (!iso) return '—';
  const d = new Date(iso);
  const M = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${d.getDate()} ${M[d.getMonth()]} · ${hh}:${mm}`;
};
const CARD = { background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 22 } as const;
const H2 = { margin: 0, fontSize: 16, fontWeight: 700 } as const;

export function OrderDetailView({ o, actions }: { o: OrderDetail; actions?: React.ReactNode }) {
  const price = Number(o.price_minor ?? 0);
  const vat = Number(o.vat_minor ?? 0);
  return (
    <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'flex-start' }}>
      <div style={{ flex: '999 1 460px', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <section style={{ ...CARD, display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
          {o.plate_letters ? <Plate letters={o.plate_letters} digits={o.plate_digits ?? ''} type={plateType(o.plate_type)} width={130} /> : null}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6, minWidth: 160 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <b style={{ fontSize: 18, fontFamily: "'Readex Pro', sans-serif" }}>{SERVICE_AR[o.service]} · {vehicleLabel(o)}</b>
              <StatusPill toneName={ORDER_STATUS[o.status]?.tone ?? 'neutral'}>{ORDER_STATUS[o.status]?.label ?? o.status}</StatusPill>
            </div>
            <span style={{ fontSize: 13, color: '#5A6670' }}>
              {o.provider_name}
              {o.assignment?.truck_kind ? ` · ${TRUCK_AR[o.assignment.truck_kind] ?? o.assignment.truck_kind}` : o.transport?.truck_kind ? ` · ${TRUCK_AR[o.transport.truck_kind] ?? o.transport.truck_kind}` : ''}
              {o.assignment?.driver_name ? ` · السائق ${o.assignment.driver_name}` : ''}
            </span>
          </div>
        </section>

        <section style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 style={H2}>المسار</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
            {o.stops.map((s, i) => (
              <div key={s.seq} style={{ display: 'flex', gap: 12 }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <span style={{ width: 12, height: 12, borderRadius: 999, background: s.arrived_at ? '#0F5C4D' : '#CFCBC0', marginTop: 4 }} />
                  {i < o.stops.length - 1 ? <span style={{ width: 2, flex: 1, background: '#E6E4DE', minHeight: 28 }} /> : null}
                </div>
                <div style={{ paddingBottom: 18, display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <b style={{ fontSize: 14 }}>{ROLE_AR[s.role] ?? s.role} · {s.label}</b>
                  <span style={{ fontSize: 12.5, color: '#6A747C' }}>
                    {s.arrived_at ? fmtDateTime(s.arrived_at) : 'بانتظار الوصول'}
                    {s.contact_name ? ` · ${s.contact_name}` : ''}
                    {s.otp_required ? ' · يتطلب رمز تحقق' : ''}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {o.history.length ? (
          <section style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 style={H2}>سجل الحالة</h2>
            {o.history.map((h, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <span>{ORDER_STATUS[h.to_status]?.label ?? h.to_status}{h.note ? ` — ${h.note}` : ''}</span>
                <span style={{ color: '#6A747C' }}>{fmtDateTime(h.at)}</span>
              </div>
            ))}
          </section>
        ) : null}
      </div>

      <aside style={{ flex: '1 1 280px', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <section style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h2 style={H2}>المبلغ</h2>
          <Row k={SERVICE_AR[o.service]} v={money(price)} />
          <Row k="ضريبة القيمة المضافة 15%" v={money(vat)} />
          <div style={{ borderTop: '1px solid #EEECE6', paddingTop: 10, display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
            <span>الإجمالي</span>
            <span style={{ fontFamily: "'Readex Pro', sans-serif" }}>{money(o.total_minor)}</span>
          </div>
        </section>

        {o.certificate ? (
          <section style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <h2 style={H2}>شهادة التسليم</h2>
            <a href={`/certificates/${o.certificate.code}?t=${o.certificate.verify_token}`} dir="ltr" style={{ fontFamily: "'Readex Pro', sans-serif", letterSpacing: 1, color: '#0F5C4D', textDecoration: 'none' }}>{o.certificate.code}</a>
            <span style={{ fontSize: 12, color: '#6A747C' }}>صدرت {fmtDateTime(o.certificate.issued_at)}</span>
          </section>
        ) : null}

        {o.photos.length ? (
          <section style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <h2 style={H2}>الصور</h2>
            <span style={{ fontSize: 13, color: '#5A6670' }}>{o.photos.length} صورة موثّقة بالموقع والوقت</span>
          </section>
        ) : null}

        {actions ? <section style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 10 }}>{actions}</section> : null}
      </aside>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5 }}>
      <span style={{ color: '#5A6670' }}>{k}</span>
      <span style={{ fontFamily: "'Readex Pro', sans-serif" }}>{v}</span>
    </div>
  );
}
