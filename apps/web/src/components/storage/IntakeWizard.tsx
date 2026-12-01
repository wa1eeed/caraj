'use client';
import { useState } from 'react';
import { Plate, type PlateType } from '@caraj/ui';

interface Bay { id: string; code: string; zone: string; status: string }
interface Order {
  code: string;
  vin?: string;
  plate_letters?: string;
  plate_digits?: string;
  plate_type?: string;
  make?: string;
  model?: string;
  year?: number;
}
const plateType = (t?: string): PlateType => (t === 'transport' ? 'transport' : t === 'truck' ? 'truck' : 'private');
const CHECKLIST: { k: string; t: string }[] = [
  { k: 'odometer', t: 'العداد' }, { k: 'fuel', t: 'الوقود' }, { k: 'keys', t: 'المفاتيح' }, { k: 'registration_card', t: 'الاستمارة' }, { k: 'spare_tyre', t: 'الإطار الاحتياطي' },
  { k: 'jack', t: 'الرافعة' }, { k: 'accessories', t: 'الكماليات' }, { k: 'exterior_clean', t: 'نظافة خارجية' }, { k: 'warning_triangle', t: 'مثلث التحذير' }, { k: 'documents', t: 'المستندات' },
];
const ANGLES: { k: string; t: string }[] = [
  { k: 'front', t: 'أمامية' }, { k: 'back', t: 'خلفية' }, { k: 'left', t: 'يسار' }, { k: 'right', t: 'يمين' },
  { k: 'front_left', t: 'أمامي يسار' }, { k: 'rear_right', t: 'خلفي يمين' }, { k: 'odometer', t: 'العداد' }, { k: 'interior', t: 'داخلية' },
];
const ZONES = ['front_bumper', 'rear_bumper', 'front_left_door', 'rear_left_door', 'front_right_door', 'rear_right_door', 'hood', 'roof'];
const ZONE_AR: Record<string, string> = { front_bumper: 'الصدام الأمامي', rear_bumper: 'الصدام الخلفي', front_left_door: 'الباب الأمامي الأيسر', rear_left_door: 'الباب الخلفي الأيسر', front_right_door: 'الباب الأمامي الأيمن', rear_right_door: 'الباب الخلفي الأيمن', hood: 'غطاء المحرك', roof: 'السقف' };

const STEPS = ['المطابقة', 'الفحص', 'الأضرار', 'الصور', 'الموقع'];
const CARD = { background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 22 } as const;
const chip = (on: boolean) => ({ padding: '8px 12px', borderRadius: 10, cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, fontWeight: 600, border: on ? 0 : '1px solid #CFCBC0', background: on ? '#0F5C4D' : '#FFFFFF', color: on ? '#FFFFFF' : '#34424C' });

export function IntakeWizard({ order, bays }: { order: Order; bays: Bay[] }) {
  const [step, setStep] = useState(0);
  const [vin, setVin] = useState(false);
  const [plate, setPlate] = useState(false);
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [damage, setDamage] = useState<Record<string, boolean>>({});
  const [shots, setShots] = useState<Record<string, boolean>>({});
  const [bayId, setBayId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const freeBays = bays.filter((b) => b.status === 'free');
  const photosDone = ANGLES.filter((a) => shots[a.k]).length;

  const canNext = [vin && plate, true, true, photosDone === 8, !!bayId][step];

  async function submit() {
    setBusy(true); setError(null);
    try {
      const res = await fetch(`/api/v1/storage/intake/${order.code}`, {
        method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'include',
        body: JSON.stringify({
          vinMatched: vin, plateMatched: plate, checklist: checks,
          damageMarks: ZONES.filter((z) => damage[z]).map((z) => ({ zone: z, kind: 'scratch', severity: 'minor' })),
          photos: ANGLES.map((a) => ({ angle: a.k })), bayId,
        }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error ?? `HTTP ${res.status}`);
      window.location.href = '/p/intake';
    } catch (e) { setError((e as Error).message); setBusy(false); }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 680 }}>
      <div style={{ display: 'flex', gap: 6 }}>
        {STEPS.map((s, i) => (
          <div key={s} style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'center' }}>
            <span style={{ width: '100%', height: 5, borderRadius: 3, background: i < step ? '#0F5C4D' : i === step ? '#F2B33D' : '#E6E4DE' }} />
            <span style={{ fontSize: 11.5, color: i === step ? '#0E1B24' : '#8696A1', fontWeight: i === step ? 700 : 500 }}>{s}</span>
          </div>
        ))}
      </div>

      <section style={CARD}>
        {step === 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <b style={{ fontSize: 16 }}>مطابقة المركبة الواصلة</b>
            {order.plate_letters ? <Plate letters={order.plate_letters} digits={order.plate_digits ?? ''} type={plateType(order.plate_type)} width={150} /> : null}
            <button onClick={() => setPlate(!plate)} style={{ ...chip(plate), height: 48, textAlign: 'right', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>اللوحة مطابقة</span><span>{plate ? '✓' : ''}</span>
            </button>
            <div style={{ fontSize: 13, color: '#6A747C' }}>رقم الهيكل: <span dir="ltr" style={{ fontFamily: "'Readex Pro', sans-serif" }}>{order.vin ?? '—'}</span></div>
            <button onClick={() => setVin(!vin)} style={{ ...chip(vin), height: 48, textAlign: 'right', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>رقم الهيكل مطابق</span><span>{vin ? '✓' : ''}</span>
            </button>
          </div>
        )}
        {step === 1 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <b style={{ fontSize: 16 }}>قائمة الفحص (10 نقاط)</b>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 8 }}>
              {CHECKLIST.map((c) => <button key={c.k} onClick={() => setChecks((s) => ({ ...s, [c.k]: !s[c.k] }))} style={chip(!!checks[c.k])}>{c.t}</button>)}
            </div>
          </div>
        )}
        {step === 2 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <b style={{ fontSize: 16 }}>الأضرار القائمة</b>
            <span style={{ fontSize: 12.5, color: '#6A747C' }}>حدّد المناطق التي بها ضرر قبل الإدخال.</span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 8 }}>
              {ZONES.map((z) => <button key={z} onClick={() => setDamage((s) => ({ ...s, [z]: !s[z] }))} style={{ ...chip(!!damage[z]), background: damage[z] ? '#912018' : '#FFFFFF', color: damage[z] ? '#FFFFFF' : '#34424C', border: damage[z] ? 0 : '1px solid #CFCBC0' }}>{ZONE_AR[z]}</button>)}
            </div>
          </div>
        )}
        {step === 3 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <b style={{ fontSize: 16 }}>صور الإدخال</b>
              <span style={{ fontSize: 13, color: '#6A747C' }} dir="ltr">{photosDone}/8</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
              {ANGLES.map((a) => {
                const on = !!shots[a.k];
                return (
                  <button key={a.k} onClick={() => setShots((s) => ({ ...s, [a.k]: !s[a.k] }))} style={{ aspectRatio: '1', borderRadius: 12, cursor: 'pointer', fontFamily: 'inherit', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, fontSize: 11, fontWeight: 600, border: on ? 0 : '1.5px dashed #CFCBC0', background: on ? '#0F5C4D' : '#FFFFFF', color: on ? '#FFFFFF' : '#5A6670' }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path d={on ? 'M5 12l4 4 10-10' : 'M4 8h3l2-3h6l2 3h3v11H4zM12 17a3.5 3.5 0 100-7 3.5 3.5 0 000 7z'} /></svg>
                    {a.t}
                  </button>
                );
              })}
            </div>
          </div>
        )}
        {step === 4 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <b style={{ fontSize: 16 }}>تخصيص موقف</b>
            {freeBays.length === 0 ? <span style={{ fontSize: 13, color: '#912018' }}>لا مواقف متاحة.</span> : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', gap: 10 }}>
                {freeBays.map((b) => (
                  <button key={b.id} onClick={() => setBayId(b.id)} style={{ borderRadius: 12, padding: 14, cursor: 'pointer', fontFamily: 'inherit', border: bayId === b.id ? '2px solid #0F5C4D' : '1px solid #CFCBC0', background: bayId === b.id ? '#F1F7F4' : '#FFFFFF', display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <b dir="ltr" style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 16 }}>{b.code}</b>
                    <span style={{ fontSize: 11, color: '#6A747C' }}>النطاق {b.zone}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {error ? <span style={{ color: '#912018', fontSize: 13 }}>{error}</span> : null}
      <div style={{ display: 'flex', gap: 10 }}>
        {step > 0 ? <button onClick={() => setStep(step - 1)} style={{ height: 48, padding: '0 20px', borderRadius: 10, border: '1px solid #CFCBC0', background: '#FFFFFF', color: '#34424C', fontFamily: 'inherit', fontWeight: 600, cursor: 'pointer' }}>السابق</button> : null}
        {step < 4 ? (
          <button onClick={() => canNext && setStep(step + 1)} disabled={!canNext} style={{ flex: 1, height: 48, borderRadius: 10, border: 0, background: canNext ? '#0F5C4D' : '#E6E4DE', color: canNext ? '#FFFFFF' : '#5A6670', fontFamily: 'inherit', fontWeight: 700, fontSize: 15, cursor: canNext ? 'pointer' : 'not-allowed' }}>التالي</button>
        ) : (
          <button onClick={submit} disabled={busy || !canNext} style={{ flex: 1, height: 48, borderRadius: 10, border: 0, background: canNext ? '#0F5C4D' : '#E6E4DE', color: canNext ? '#FFFFFF' : '#5A6670', fontFamily: 'inherit', fontWeight: 700, fontSize: 15, cursor: canNext ? 'pointer' : 'not-allowed' }}>{busy ? '…' : 'تأكيد الإدخال'}</button>
        )}
      </div>
    </div>
  );
}
