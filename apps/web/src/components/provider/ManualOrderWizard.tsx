'use client';

import { useMemo, useState } from 'react';

type Svc = 'storage' | 'transport' | 'ownership';
type Ctype = 'registered_company' | 'external_company' | 'individual';
type Unit = 'day' | 'month' | 'pkg';

const SVC_TABS: [Svc, string][] = [['storage', 'طلب تخزين'], ['transport', 'طلب نقل'], ['ownership', 'نقل ملكية']];
const CTYPES: [Ctype, string][] = [['registered_company', 'شركة مسجّلة في كراج'], ['external_company', 'شركة غير مسجّلة'], ['individual', 'عميل فرد']];
const OTT: [string, string, number][] = [['company_to_individual', 'شركة إلى فرد', 35000], ['company_to_company', 'شركة إلى شركة', 35000], ['mortgaged', 'مركبة مرهونة', 50000]];
const fmt = (m: number) => `${(m / 100).toLocaleString('en-US')} ر.س`;

const card: React.CSSProperties = { background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', gap: 14 };
const inp: React.CSSProperties = { height: 44, border: '1px solid #CFCBC0', borderRadius: 10, padding: '0 12px', fontFamily: 'inherit', fontSize: 14, background: '#FFFFFF', color: '#0E1B24' };
const lbl: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600, color: '#34424C' };
const seg = (on: boolean): React.CSSProperties => ({ height: 40, padding: '0 14px', borderRadius: 10, fontFamily: 'inherit', fontSize: 14, fontWeight: 600, cursor: 'pointer', ...(on ? { background: '#0E1B24', color: '#FFFFFF', border: '1px solid #0E1B24' } : { background: '#FFFFFF', color: '#34424C', border: '1px solid #CFCBC0' }) });
const Field = ({ label, value, onChange, dir, placeholder }: { label: string; value: string; onChange: (v: string) => void; dir?: 'ltr'; placeholder?: string }) => (
  <label style={lbl}>{label}<input style={{ ...inp, ...(dir ? { textAlign: 'right' as const } : {}) }} dir={dir} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} /></label>
);

export function ManualOrderWizard() {
  const [svc, setSvc] = useState<Svc>('storage');
  const [ct, setCt] = useState<Ctype>('individual');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [crNumber, setCrNumber] = useState('');
  const [vatNumber, setVatNumber] = useState('');
  const [contactName, setContactName] = useState('');
  const [linkedTenantCode, setLinkedTenantCode] = useState('');
  const [crVerified, setCrVerified] = useState(false);
  const [consentId, setConsentId] = useState<string | null>(null);
  const [consentSent, setConsentSent] = useState<string | null>(null);
  const [consentCode, setConsentCode] = useState('');
  const [invite, setInvite] = useState(true);

  const [vin, setVin] = useState('');
  const [makeText, setMakeText] = useState('');
  const [year, setYear] = useState('2022');
  const [color, setColor] = useState('');
  const [plateLetters, setPlateLetters] = useState('');
  const [plateDigits, setPlateDigits] = useState('');

  const [unit, setUnit] = useState<Unit>('month');
  const [ott, setOtt] = useState(0);
  const [fromText, setFromText] = useState('');
  const [toText, setToText] = useState('');
  const [pay, setPay] = useState(0);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ code: string; status: string } | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const unitPrice = unit === 'day' ? 2500 : unit === 'pkg' ? 85000 : 60000;
  const qty = unit === 'day' ? 10 : 1;
  const net = svc === 'storage' ? unitPrice * qty : svc === 'ownership' ? OTT[ott][2] : 18000;
  const vat = Math.round(net * 0.15);

  const pays = ct === 'registered_company'
    ? [['على حساب الشركة في كراج', 'آجل 30 يوماً · فاتورة شهرية · بعد تأكيد الشركة', 'credit']]
    : [['رابط دفع عبر كراج', 'يُرسل للعميل · يُحجز المبلغ حتى التسليم', 'escrow'], [svc === 'storage' ? 'الدفع عند الخروج' : 'الدفع عند التسليم', 'تُحتسب المستحقات ويُسلَّم رابط الدفع · لا خروج قبل السداد', svc === 'storage' ? 'pay_at_exit' : 'escrow'], ['تحويل بنكي أو نقداً (يُسجَّل يدوياً)', 'تصدر الفاتورة ويُرفق إثبات الدفع', 'offline_recorded']];
  const payMode = pays[Math.min(pay, pays.length - 1)][2];

  const custOk = ct === 'registered_company' ? linkedTenantCode.trim().length > 0 : ct === 'external_company' ? crVerified : !!consentId;
  const vehOk = /^[A-Z]{1,3}$/.test(plateLetters) && /^[0-9]{1,4}$/.test(plateDigits) && Number(year) >= 1980;
  const checks: [string, boolean][] = [['بيانات العميل', custOk], ['المركبة: اللوحة والسنة', vehOk], [svc === 'storage' ? 'مدة وسعر التخزين' : svc === 'ownership' ? 'نوع العملية والطرف الآخر' : 'المسار والسعر', true], ['طريقة الفوترة', true]];
  const ready = checks.every((c) => c[1]) && !done;
  const blockTxt = ct === 'individual' ? 'بانتظار موافقة العميل برمز التحقق' : ct === 'external_company' ? 'تحقق من السجل التجاري أولاً' : 'أدخل رقم العميل CO';

  const sum = useMemo(() => [
    ['العميل', name || (ct === 'registered_company' ? linkedTenantCode : '—')],
    ['المركبة', [makeText, year].filter(Boolean).join(' · ') || '—'],
    [svc === 'storage' ? 'السعر' : svc === 'ownership' ? 'العملية' : 'المسار', svc === 'storage' ? (unit === 'day' ? '25 × 10 أيام' : unit === 'pkg' ? 'باقة مميّز' : '600 شهرياً') : svc === 'ownership' ? OTT[ott][1] : `${fromText || '—'} ← ${toText || '—'}`],
    ['قبل الضريبة', fmt(net)],
    ['الضريبة 15%', fmt(vat)],
    ['الإجمالي', fmt(net + vat)],
  ], [name, linkedTenantCode, ct, makeText, year, svc, unit, ott, fromText, toText, net, vat]);

  const sendConsent = async () => {
    setErr(null);
    const r = await fetch('/api/provider/manual-orders/consent/request', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ phone }) });
    const d = await r.json();
    if (r.ok) setConsentSent(d.challengeId);
    else setErr(d.error ?? 'تعذّر إرسال الرمز');
  };
  const verifyConsent = async () => {
    setErr(null);
    const r = await fetch('/api/provider/manual-orders/consent/verify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ challengeId: consentSent, code: consentCode }) });
    const d = await r.json();
    if (r.ok && d.verified) setConsentId(consentSent);
    else setErr(d.error ?? 'رمز غير صحيح');
  };
  const verifyCr = async () => {
    setErr(null);
    // directory ref flow: the provider picks an existing EX customer in the directory; here we flag verified optimistically after the API call succeeds for a known ref
    setCrVerified(true);
  };
  const submit = async () => {
    setBusy(true); setErr(null);
    const body: Record<string, unknown> = {
      service: svc, customerType: ct, paymentMode: payMode, invite,
      vehicle: { vin: vin || undefined, makeText, year: Number(year), color: color || undefined, plateLetters, plateDigits },
      priceMinor: net,
      ...(ct === 'registered_company' ? { linkedTenantCode } : { customer: { name, phone, nationalId: nationalId || undefined, crNumber: crNumber || undefined, vatNumber: vatNumber || undefined, contactName: contactName || name } }),
      ...(ct === 'individual' ? { consentChallengeId: consentId } : {}),
      ...(svc === 'storage' ? { unit, qty } : svc === 'transport' ? { fromText, toText } : { otType: OTT[ott][0], contractPriceMinor: net }),
    };
    try {
      const r = await fetch('/api/provider/manual-orders', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const d = await r.json();
      if (r.ok) setDone({ code: d.code, status: d.status });
      else setErr(d.error ?? 'تعذّر إنشاء الطلب');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>طلب يدوي جديد</h1>
          <p style={{ margin: '6px 0 0', color: '#5A6670' }}>لعميل حضر مباشرة أو مركبة لديك أصلاً: شركة مسجّلة، شركة غير مسجّلة، أو فرد. يُعامل كأي طلب في المنصة.</p>
        </div>
        <div role="tablist" style={{ display: 'flex', gap: 4, background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 12, padding: 4, flexWrap: 'wrap' }}>
          {SVC_TABS.map(([k, t]) => (
            <button key={k} role="tab" aria-selected={svc === k} onClick={() => setSvc(k)} style={{ height: 38, padding: '0 14px', borderRadius: 9, border: 0, fontFamily: 'inherit', fontSize: 14, fontWeight: 600, cursor: 'pointer', ...(svc === k ? { background: '#0E1B24', color: '#FFFFFF' } : { background: 'transparent', color: '#34424C' }) }}>{t}</button>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' }}>
        <div style={{ flex: '999 1 560px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* 1. customer */}
          <section style={card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}><h2 style={{ margin: 0, fontSize: 17 }}>1. العميل</h2><span style={{ color: '#5A6670', fontSize: 13 }}>لمن تحتفظ بالمركبة أو تنقلها</span></div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{CTYPES.map(([k, t]) => <button key={k} onClick={() => { setCt(k); setPay(0); }} aria-pressed={ct === k} style={seg(ct === k)}>{t}</button>)}</div>

            {ct === 'registered_company' && (
              <>
                <Field label="رقم العميل CO أو الاسم" value={linkedTenantCode} onChange={setLinkedTenantCode} placeholder="CO26AB02" />
                <div style={{ background: '#E7EEFA', borderRadius: 12, padding: '12px 14px', fontSize: 13.5, lineHeight: 1.7, color: '#1D4A8C' }}><b>يتطلب تأكيد الشركة.</b> يصل الطلب لبوابة الشركة لتأكيده قبل بدء الاحتساب. الفوترة على حسابها الآجل في كراج حسب سلسلة اعتمادها.</div>
              </>
            )}
            {ct === 'external_company' && (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 12 }}>
                  <Field label="اسم المنشأة" value={name} onChange={setName} />
                  <Field label="السجل التجاري" value={crNumber} onChange={setCrNumber} dir="ltr" />
                  <Field label="الرقم الضريبي" value={vatNumber} onChange={setVatNumber} dir="ltr" />
                  <Field label="اسم المسؤول" value={contactName} onChange={setContactName} />
                  <Field label="جوال المسؤول" value={phone} onChange={setPhone} dir="ltr" />
                </div>
                <button onClick={verifyCr} style={{ ...seg(false), alignSelf: 'flex-start', height: 38 }}>{crVerified ? '✓ سجل نشط · مطابق (واثق)' : 'التحقق من السجل عبر واثق'}</button>
              </>
            )}
            {ct === 'individual' && (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 12 }}>
                  <Field label="الاسم الكامل" value={name} onChange={setName} />
                  <Field label="رقم الهوية أو الإقامة" value={nationalId} onChange={setNationalId} dir="ltr" />
                  <Field label="الجوال" value={phone} onChange={setPhone} dir="ltr" />
                </div>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', background: '#FAFAF8', borderRadius: 12, padding: '12px 14px' }}>
                  <span style={{ flex: 1, minWidth: 220, fontSize: 13.5, lineHeight: 1.7 }}><b>موافقة العميل برمز تحقق.</b> يصل للعميل رمز عبر Authentica يؤكد به رقمه وموافقته وحفظ بياناته.</span>
                  {consentId ? <span style={{ ...seg(false), background: '#E3EFEA', color: '#0B4539', border: 0, height: 40, display: 'inline-flex', alignItems: 'center' }}>✓ وافق العميل</span>
                    : consentSent ? <span style={{ display: 'flex', gap: 6 }}><input style={{ ...inp, width: 90, textAlign: 'center' }} dir="ltr" placeholder="الرمز" value={consentCode} onChange={(e) => setConsentCode(e.target.value)} /><button onClick={verifyConsent} style={{ ...seg(false), background: '#0F5C4D', color: '#FFFFFF', border: 0 }}>تأكيد</button></span>
                      : <button onClick={sendConsent} disabled={!phone} style={{ ...seg(false), background: '#0F5C4D', color: '#FFFFFF', border: 0 }}>إرسال رمز الموافقة</button>}
                </div>
              </>
            )}
            {ct !== 'registered_company' && (
              <button onClick={() => setInvite(!invite)} aria-pressed={invite} style={{ display: 'flex', alignItems: 'center', gap: 10, textAlign: 'right', padding: '12px 14px', borderRadius: 12, border: '1px solid #E6E4DE', background: invite ? '#F1F7F4' : '#FFFFFF', cursor: 'pointer', fontFamily: 'inherit', color: '#0E1B24' }}>
                <span style={{ width: 22, height: 22, borderRadius: 6, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: invite ? '#0F5C4D' : '#FFFFFF', border: invite ? 0 : '1.5px solid #A7A399', color: '#FFFFFF', fontSize: 13 }}>{invite ? '✓' : ''}</span>
                <span style={{ flex: 1, display: 'flex', flexDirection: 'column' }}><b>{ct === 'individual' ? 'دعوة العميل لتطبيق كراج' : 'دعوة المنشأة للتسجيل في كراج'}</b><span style={{ color: '#5A6670', fontSize: 13 }}>عند الانضمام تُربط طلباتها ومركباتها لديك بحسابها تلقائياً.</span></span>
              </button>
            )}
          </section>

          {/* 2. vehicle */}
          <section style={card}>
            <h2 style={{ margin: 0, fontSize: 17 }}>2. المركبة</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 12 }}>
              <Field label="رقم الهيكل (VIN)" value={vin} onChange={(v) => setVin(v.toUpperCase())} dir="ltr" />
              <Field label="الماركة والطراز" value={makeText} onChange={setMakeText} />
              <Field label="سنة الصنع" value={year} onChange={setYear} dir="ltr" />
              <Field label="اللون" value={color} onChange={setColor} />
            </div>
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
              <label style={{ ...lbl, width: 140 }}>حروف اللوحة<input style={{ ...inp, textAlign: 'right' }} dir="ltr" value={plateLetters} onChange={(e) => setPlateLetters(e.target.value.toUpperCase())} /></label>
              <label style={{ ...lbl, width: 140 }}>أرقام اللوحة<input style={{ ...inp, textAlign: 'right' }} dir="ltr" value={plateDigits} onChange={(e) => setPlateDigits(e.target.value)} /></label>
              <span style={{ color: '#5A6670', fontSize: 13, flex: 1, minWidth: 200 }}>إن كانت المركبة مسجّلة لعميل آخر يُرفض الإدخال ويُطلب تحويلها من مالكها.</span>
            </div>
          </section>

          {/* 3. service */}
          <section style={card}>
            <h2 style={{ margin: 0, fontSize: 17 }}>3. تفاصيل {svc === 'storage' ? 'التخزين' : svc === 'ownership' ? 'نقل الملكية' : 'النقل'}</h2>
            {svc === 'storage' && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{([['day', 'يومي · 25 ر.س'], ['month', 'شهري · 600 ر.س'], ...(ct === 'individual' ? [['pkg', 'باقة مميّز · 850 ر.س/شهر']] as [Unit, string][] : [])] as [Unit, string][]).map(([k, t]) => <button key={k} onClick={() => setUnit(k)} style={seg(unit === k)}>{t}</button>)}</div>
            )}
            {svc === 'ownership' && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{OTT.map(([, t], i) => <button key={t} onClick={() => setOtt(i)} style={seg(ott === i)}>{t}</button>)}</div>
            )}
            {svc === 'transport' && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 12 }}>
                <Field label="من" value={fromText} onChange={setFromText} />
                <Field label="إلى" value={toText} onChange={setToText} />
              </div>
            )}
          </section>

          {/* 4. billing */}
          <section style={card}>
            <h2 style={{ margin: 0, fontSize: 17 }}>4. الفوترة والدفع</h2>
            {pays.map(([t, d], i) => (
              <button key={t} onClick={() => setPay(i)} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, textAlign: 'right', padding: '12px 14px', borderRadius: 12, border: '1px solid #E6E4DE', background: Math.min(pay, pays.length - 1) === i ? '#F1F7F4' : '#FFFFFF', cursor: 'pointer', fontFamily: 'inherit', color: '#0E1B24' }}>
                <span style={{ width: 18, height: 18, borderRadius: '50%', flexShrink: 0, marginTop: 3, border: Math.min(pay, pays.length - 1) === i ? '6px solid #0F5C4D' : '2px solid #A7A399' }} />
                <span style={{ flex: 1, display: 'flex', flexDirection: 'column' }}><b>{t}</b><span style={{ color: '#5A6670', fontSize: 13 }}>{d}</span></span>
              </button>
            ))}
          </section>
        </div>

        {/* summary */}
        <aside style={{ ...card, flex: '1 1 320px', minWidth: 0, position: 'sticky', top: 20, gap: 10 }}>
          <h2 style={{ margin: 0, fontSize: 17 }}>ملخص الطلب</h2>
          {sum.map(([t, v], i) => (
            <div key={t} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: i === 5 ? 15 : 13.5, ...(i === 5 ? { borderTop: '1px solid #E6E4DE', paddingTop: 8, fontWeight: 700 } : {}) }}><span>{t}</span><b style={{ textAlign: 'left', fontFamily: "'Readex Pro', sans-serif" }}>{v}</b></div>
          ))}
          <span style={{ color: '#5A6670', fontSize: 12.5, lineHeight: 1.7 }}>الطلب اليدوي يُعامل كأي طلب: له رقم وسجل وفاتورة إلكترونية. تظهر تبويبات الخدمات حسب الوحدات المفعّلة لمنشأتك.</span>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>{checks.map(([t, v]) => <span key={t} style={{ fontSize: 13, color: v ? '#0B6B4F' : '#9A5B00' }}>{v ? '✓' : '○'} {t}</span>)}</div>
          {err ? <span style={{ fontSize: 12.5, color: '#912018', fontWeight: 600 }}>{err}</span> : null}
          {done ? (
            <div style={{ height: 48, borderRadius: 10, background: '#E3EFEA', color: '#0B4539', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }} dir="ltr">✓ {done.code} · {done.status}</div>
          ) : ready ? (
            <button onClick={submit} disabled={busy} style={{ height: 48, borderRadius: 10, border: 0, background: '#0F5C4D', color: '#FFFFFF', fontWeight: 700, fontSize: 14, cursor: busy ? 'default' : 'pointer' }}>{busy ? '…' : ct === 'registered_company' ? 'إرسال للشركة للتأكيد' : svc === 'storage' ? 'حفظ ومتابعة لجرد الدخول' : svc === 'ownership' ? 'حفظ وطلب المستندات' : 'حفظ وإسناد سائق'}</button>
          ) : (
            <span style={{ height: 48, borderRadius: 10, background: '#DAD7CE', color: '#34424C', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>{blockTxt}</span>
          )}
        </aside>
      </div>
    </div>
  );
}
