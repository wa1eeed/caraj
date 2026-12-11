import { Topbar } from '@caraj/ui';
import { hrefFor } from '@/lib/routes';

const ROLES: [string, number][] = [['مدير المنشأة', 1], ['مشرف عمليات', 2], ['موظف مستودع', 3], ['محاسب', 1]];
const MODULES = ['النقل', 'التخزين', 'المزادات', 'المالية', 'الفريق'];
const PERMS = ['عرض', 'إنشاء', 'تعديل', 'اعتماد', 'حذف'];
// manager = full; others vary (demo matrix for the selected role «مشرف عمليات»)
const MATRIX: Record<string, boolean[]> = {
  النقل: [true, true, true, true, false], التخزين: [true, true, true, false, false], المزادات: [true, false, false, false, false], المالية: [true, false, false, false, false], الفريق: [true, false, false, false, false],
};
const MEMBERS: [string, string, string][] = [
  ['خ', 'خالد المطيري', 'مدير المنشأة'], ['ر', 'ريم الدوسري', 'مشرفة عمليات'], ['أ', 'أحمد الزهراني', 'موظف مستودع · فرع السلي'], ['م', 'منى الحربي', 'محاسبة'],
];

const CARD = { background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 20 } as const;
const TD = { padding: '10px 12px', borderBottom: '1px solid #EEECE6', fontSize: 14, textAlign: 'center' as const } as const;

export default function TeamPage() {
  return (
    <>
      <Topbar section="إعدادات المنشأة" page="الفريق والصلاحيات" action="+ دعوة عضو" actionHref="#" resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 1080 }}>
        <div>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>الفريق والصلاحيات</h1>
          <p style={{ margin: '6px 0 0', color: '#5A6670', fontSize: 14 }}>تظهر هنا فقط وحدات الخدمات المفعّلة لمنشأتك.</p>
        </div>

        <section style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><b style={{ fontSize: 15 }}>الأدوار</b><span style={{ color: '#0F5C4D', fontWeight: 600, fontSize: 13.5 }}>+ دور مخصّص</span></div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {ROLES.map(([t, n], i) => (
              <div key={t} style={{ border: i === 1 ? '1.5px solid #0F5C4D' : '1px solid #E6E4DE', background: i === 1 ? '#F1F7F4' : '#FFFFFF', borderRadius: 12, padding: '12px 16px', minWidth: 150 }}>
                <b style={{ fontSize: 14 }}>{t}</b><div style={{ fontSize: 12.5, color: '#6A747C', marginTop: 2 }}>{n} أعضاء</div>
              </div>
            ))}
          </div>

          <div style={{ fontSize: 13.5, color: '#5A6670' }}>صلاحيات: <b style={{ color: '#0E1B24' }}>مشرف عمليات</b></div>
          <div style={{ overflowX: 'auto', border: '1px solid #EEECE6', borderRadius: 12 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr><th style={{ ...TD, textAlign: 'right', color: '#5A6670', fontWeight: 600, borderBottom: '1px solid #E6E4DE' }}>الوحدة</th>{PERMS.map((p) => <th key={p} style={{ ...TD, color: '#5A6670', fontWeight: 600, borderBottom: '1px solid #E6E4DE' }}>{p}</th>)}</tr></thead>
              <tbody>
                {MODULES.map((m) => (
                  <tr key={m}><td style={{ ...TD, textAlign: 'right', fontWeight: 600 }}>{m}</td>{MATRIX[m].map((on, i) => <td key={i} style={TD}>{on ? <span style={{ color: '#0F5C4D', fontWeight: 700 }}>✓</span> : <span style={{ color: '#CFCBC0' }}>—</span>}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section style={{ ...CARD, padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #EEECE6', fontWeight: 700, fontSize: 15 }}>الأعضاء</div>
          {MEMBERS.map(([ini, name, role], i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 20px', borderBottom: i < MEMBERS.length - 1 ? '1px solid #F0ECE3' : 0 }}>
              <span style={{ width: 40, height: 40, borderRadius: 999, background: '#0B1620', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>{ini}</span>
              <div style={{ flex: 1 }}><b style={{ fontSize: 14 }}>{name}</b><div style={{ fontSize: 12.5, color: '#6A747C' }}>{role}</div></div>
              <span style={{ color: '#5A6670', fontSize: 13 }}>⋯</span>
            </div>
          ))}
        </section>
      </main>
    </>
  );
}
