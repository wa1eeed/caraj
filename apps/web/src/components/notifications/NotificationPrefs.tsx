'use client';
import { useState } from 'react';

interface Pref { event: string; channels: Record<string, boolean> }
const EVENT_AR: Record<string, string> = { 'order.placed': 'تأكيد الطلب', 'order.accepted': 'قبول المزوّد', 'order.en_route': 'السائق في الطريق', 'handover.done': 'تسليم السيارة', 'payment.captured': 'الدفع', 'storage.expiring': 'قرب انتهاء التخزين', 'auction.outbid': 'المزايدة عليك', 'auction.won': 'الفوز بالمزاد', 'claim.update': 'تحديث مطالبة', 'settlement.paid': 'تسوية مدفوعة', 'invoice.issued': 'إصدار فاتورة' };
const CH_AR: Record<string, string> = { sms: 'رسالة', email: 'بريد', push: 'إشعار' };

export function NotificationPrefs({ prefs: initial }: { prefs: Pref[] }) {
  const [prefs, setPrefs] = useState(initial);
  async function toggle(event: string, channel: string) {
    const next = !prefs.find((p) => p.event === event)!.channels[channel];
    setPrefs((ps) => ps.map((p) => (p.event === event ? { ...p, channels: { ...p.channels, [channel]: next } } : p)));
    fetch('/api/v1/notifications/prefs', { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'include', body: JSON.stringify({ event, channel, enabled: next }) }).catch(() => undefined);
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {prefs.map((p) => (
        <div key={p.event} style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <b style={{ fontSize: 14.5 }}>{EVENT_AR[p.event] ?? p.event}</b>
          <div style={{ display: 'flex', gap: 8 }}>
            {(['sms', 'email', 'push'] as const).map((ch) => {
              const on = p.channels[ch];
              return <button key={ch} onClick={() => toggle(p.event, ch)} style={{ flex: 1, height: 38, borderRadius: 10, cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, fontWeight: 600, border: on ? 0 : '1px solid #CFCBC0', background: on ? '#0F5C4D' : '#FFFFFF', color: on ? '#FFFFFF' : '#5A6670' }}>{CH_AR[ch]}</button>;
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
