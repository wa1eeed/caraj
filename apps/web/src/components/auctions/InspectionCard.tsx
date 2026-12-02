'use client';

import { useState } from 'react';

interface Section { status: 'ok' | 'note' | 'defect'; note?: string }
export interface Inspection { sections?: Record<string, Section>; score?: number; inspector?: string | null; at?: string }

const LABELS: Record<string, string> = { eng: 'المحرك', gear: 'ناقل الحركة', body: 'الهيكل والطلاء', int: 'المقصورة', tyres: 'الإطارات', elec: 'الكهرباء والشاشة' };
const ORDER = ['eng', 'gear', 'body', 'int', 'tyres', 'elec'];
const STATUS: Record<string, [string, string, string]> = { ok: ['سليم', '#E3EFEA', '#0B4539'], note: ['ملاحظة', '#FDF1D6', '#6B4700'], defect: ['عيب', '#FBE4DD', '#912018'] };

export function InspectionCard({ inspection }: { inspection: Inspection }) {
  const [open, setOpen] = useState(false);
  const sections = inspection.sections ?? {};
  const keys = ORDER.filter((k) => k in sections);
  const score = inspection.score != null ? Number(inspection.score).toFixed(1) : null;
  const issues = keys.filter((k) => sections[k]!.status !== 'ok').map((k) => sections[k]!.note || LABELS[k]);
  const summary = issues.length ? issues.join(' · ') : 'كل الأقسام سليمة';

  return (
    <div style={{ background: '#FFFFFF', borderRadius: 18, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        {score ? <span style={{ width: 44, height: 44, borderRadius: 12, background: '#E3EFEA', color: '#0B4539', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Readex Pro', sans-serif", fontWeight: 700, flexShrink: 0 }}>{score}</span> : null}
        <span style={{ flex: 1, fontSize: 13, lineHeight: 1.6 }}><b>تقرير الفحص:</b> {summary} · {keys.length ? <button onClick={() => setOpen((o) => !o)} style={{ border: 0, background: 'transparent', color: '#0F5C4D', fontWeight: 600, fontFamily: 'inherit', fontSize: 13, cursor: 'pointer', padding: 0 }}>{open ? 'إخفاء' : 'التقرير كاملاً'}</button> : <span style={{ color: '#6A747C' }}>معتمد من المزوّد</span>}</span>
      </div>
      {open ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, borderTop: '1px solid #F0EEE8', paddingTop: 10 }}>
          {keys.map((k) => {
            const s = sections[k]!;
            const [label, bg, color] = STATUS[s.status] ?? STATUS.ok;
            return (
              <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13 }}>
                <b style={{ width: 96, flexShrink: 0 }}>{LABELS[k]}</b>
                <span style={{ fontSize: 11.5, fontWeight: 700, borderRadius: 999, padding: '2px 9px', background: bg, color }}>{label}</span>
                <span style={{ flex: 1, color: '#5A6670' }}>{s.note ?? ''}</span>
              </div>
            );
          })}
          {inspection.inspector ? <span style={{ fontSize: 12, color: '#6A747C' }}>فحص بواسطة: {inspection.inspector}{inspection.at ? ` · ${inspection.at}` : ''}</span> : null}
        </div>
      ) : null}
    </div>
  );
}
