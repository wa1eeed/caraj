'use client';

import { useState } from 'react';

export function WatchButton({ code, initialWatching }: { code: string; initialWatching: boolean }) {
  const [watching, setWatching] = useState(initialWatching);
  const [busy, setBusy] = useState(false);

  const toggle = async () => {
    setBusy(true);
    const next = !watching;
    try {
      const r = await fetch(`/api/auctions/mine/watch/${code}`, { method: next ? 'POST' : 'DELETE' });
      if (r.ok) setWatching(next);
    } finally { setBusy(false); }
  };

  return (
    <button onClick={toggle} disabled={busy} aria-pressed={watching} aria-label={watching ? 'إلغاء المتابعة' : 'متابعة'}
      style={{ width: 44, height: 44, borderRadius: 14, border: '1px solid #E6E4DE', background: watching ? '#F1F7F4' : '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill={watching ? '#0F5C4D' : 'none'} stroke={watching ? '#0F5C4D' : '#5A6670'} strokeWidth={2} aria-hidden="true">
        <path d="M12 21s-7-4.35-9.5-8.5C1 9 2.5 5.5 6 5.5c2 0 3.2 1.2 4 2.3.8-1.1 2-2.3 4-2.3 3.5 0 5 3.5 3.5 7C19 16.65 12 21 12 21z" />
      </svg>
    </button>
  );
}
