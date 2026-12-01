import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { TenantsTable } from '@/components/admin/TenantsTable';

const TABS = [
  { key: 'co', label: 'الشركات العميلة' },
  { key: 'pv', label: 'مزوّدو الخدمة' },
  { key: 'ind', label: 'الأفراد' },
];

interface TenantRow {
  code: string;
  name: string;
  type?: string;
  status: string;
  phone?: string;
}

export default async function AdminTenantsPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const type = (await searchParams)?.type ?? 'co';
  let rows: TenantRow[] = [];
  let error: string | null = null;
  try {
    rows = await apiGet<TenantRow[]>(`/admin/tenants?type=${type}`);
  } catch (e) {
    error = (e as Error).message;
  }

  return (
    <>
      <Topbar section="المستأجرون" page={TABS.find((t) => t.key === type)?.label ?? ''} resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>المستأجرون</h1>
          {!error ? <span style={{ color: '#5A6670', fontSize: 14 }}>{rows.length} سجل</span> : null}
        </div>
        <div style={{ display: 'inline-flex', background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 10, padding: 4, gap: 4, alignSelf: 'flex-start' }}>
          {TABS.map((t) => {
            const active = t.key === type;
            return (
              <a
                key={t.key}
                href={`/admin/tenants?type=${t.key}`}
                style={{
                  height: 36,
                  display: 'inline-flex',
                  alignItems: 'center',
                  padding: '0 14px',
                  borderRadius: 8,
                  fontSize: 14,
                  fontWeight: active ? 600 : 500,
                  textDecoration: 'none',
                  background: active ? '#0E1B24' : 'transparent',
                  color: active ? '#FFFFFF' : '#5A6670',
                }}
              >
                {t.label}
              </a>
            );
          })}
        </div>
        <TenantsTable rows={rows} type={type} error={error} />
      </main>
    </>
  );
}
