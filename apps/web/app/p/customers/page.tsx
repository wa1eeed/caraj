import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';
import { CustomerDirectory, type Customer } from '@/components/provider/CustomerDirectory';

interface Kpis { active: number; unregisteredDueMinor: number; joinedAfterInvite: number }
const sar = (m: number) => `${(m / 100).toLocaleString('en-US')} ر.س`;

export default async function ProviderCustomersPage() {
  let customers: Customer[] = [];
  let kpis: Kpis = { active: 0, unregisteredDueMinor: 0, joinedAfterInvite: 0 };
  let error: string | null = null;
  try {
    [customers, kpis] = await Promise.all([apiGet<Customer[]>('/provider/customers'), apiGet<Kpis>('/provider/customers/kpis')]);
  } catch (e) {
    error = (e as Error).message;
  }
  const tiles = [
    { t: 'عملاء نشطون', v: String(kpis.active), s: 'شركات وأفراد تخدمهم' },
    { t: 'مركبات لعملاء يدويين', v: String(customers.filter((c) => c.kind === 'external_company' || c.kind === 'individual').reduce((a, c) => a + Number(c.cars), 0)), s: 'في مستودعك' },
    { t: 'مستحقات غير مسجّلين', v: sar(kpis.unregisteredDueMinor), s: 'بانتظار السداد' },
    { t: 'انضموا بعد الدعوة', v: String(kpis.joinedAfterInvite), s: 'آخر 90 يوماً' },
  ];

  return (
    <>
      <Topbar section="الطلبات" page="العملاء" action="+ طلب يدوي" actionHref="/p/transport/new" resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>العملاء</h1>
          <p style={{ margin: '6px 0 0', color: '#5A6670' }}>كل من تخدمهم: شركات مسجّلة في كراج، شركات غير مسجّلة، وأفراد. الطلبات اليدوية تُربط بحساباتهم إن انضموا.</p>
        </div>
        {error ? <ErrorBox message={error} /> : (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: 12 }}>
              {tiles.map((k) => (
                <div key={k.t} style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 16, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <span style={{ color: '#5A6670', fontSize: 13 }}>{k.t}</span>
                  <b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 24, fontWeight: 600 }}>{k.v}</b>
                  <span style={{ color: '#5A6670', fontSize: 13 }}>{k.s}</span>
                </div>
              ))}
            </div>
            <CustomerDirectory customers={customers} />
          </>
        )}
      </main>
    </>
  );
}
