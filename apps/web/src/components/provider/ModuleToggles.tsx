'use client';
import { useState } from 'react';
import { Card, StatusPill, Toggle } from '@caraj/ui';

interface ModuleRow {
  module: string;
  state: string;
}
const LABEL: Record<string, string> = { transport: 'النقل', storage: 'التخزين', auction: 'المزادات', ownership: 'نقل الملكية' };
const ALL = ['transport', 'storage', 'auction', 'ownership'];
const LICENSED = new Set(['auction', 'ownership']);

export function ModuleToggles({ modules }: { modules: ModuleRow[] }) {
  const state: Record<string, string> = Object.fromEntries(modules.map((m) => [m.module, m.state]));
  const [busy, setBusy] = useState<string | null>(null);

  async function toggle(mod: string, activate: boolean) {
    setBusy(mod);
    try {
      await fetch('/api/v1/provider/services/modules', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ module: mod, activate }),
      });
      window.location.reload();
    } finally {
      setBusy(null);
    }
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
      {ALL.map((mod) => {
        const s = state[mod] ?? 'off';
        const on = s === 'on';
        return (
          <Card key={mod} padding={16}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
              <div>
                <b style={{ fontSize: 15 }}>{LABEL[mod]}</b>
                <div style={{ fontSize: 12.5, color: '#5A6670', marginTop: 4 }}>{LICENSED.has(mod) ? 'مرخّصة · تحتاج اعتماد المنصة' : 'تفعيل ذاتي'}</div>
              </div>
              <StatusPill toneName={on ? 'success' : s === 'review' ? 'info' : 'neutral'}>{on ? 'مفعّل' : s === 'review' ? 'قيد المراجعة' : 'غير مفعّل'}</StatusPill>
            </div>
            <div style={{ marginTop: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 13, color: '#34424C' }}>{on ? 'الخدمة فعّالة' : s === 'review' ? 'بانتظار الاعتماد' : 'تفعيل الوحدة'}</span>
              <Toggle checked={on} disabled={busy === mod} onChange={(v) => toggle(mod, v)} label={LABEL[mod]} />
            </div>
          </Card>
        );
      })}
    </div>
  );
}
