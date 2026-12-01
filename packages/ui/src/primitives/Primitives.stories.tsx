import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { Button } from './Button';
import { Field, Input, Select } from './form';
import { Toggle, SegmentedTabs, FilterChips } from './controls';
import { StatusPill, Card, KpiTile } from './display';
import { DataTable } from './DataTable';
import { OtpBoxes } from './OtpInput';
import { Timeline } from './Timeline';
import { RouteStops } from './RouteStops';

const meta: Meta = { title: 'Primitives/Gallery', parameters: { layout: 'padded' } };
export default meta;
type Story = StoryObj;

const Row = ({ children }: { children: React.ReactNode }) => (
  <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>{children}</div>
);
const Group = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 28 }}>
    <b style={{ fontSize: 13, color: '#5A6670' }}>{title}</b>
    {children}
  </div>
);

export const Gallery: Story = {
  render: () => {
    const Demo = () => {
      const [tab, setTab] = useState('all');
      const [chip, setChip] = useState('new');
      const [on, setOn] = useState(true);
      return (
        <div dir="rtl" style={{ maxWidth: 760 }}>
          <Group title="Button">
            <Row>
              <Button variant="primary">إجراء رئيسي</Button>
              <Button variant="secondary">ثانوي</Button>
              <Button variant="dark">داكن</Button>
              <Button variant="amber">كهرماني</Button>
              <Button variant="dangerText">حذف</Button>
              <Button variant="primary" disabled>معطّل</Button>
            </Row>
          </Group>
          <Group title="StatusPill">
            <Row>
              <StatusPill toneName="success">مكتمل</StatusPill>
              <StatusPill toneName="warning">قيد الانتظار</StatusPill>
              <StatusPill toneName="danger">متأخر</StatusPill>
              <StatusPill toneName="info">قيد المعالجة</StatusPill>
              <StatusPill toneName="purple">مزاد</StatusPill>
              <StatusPill toneName="neutral">مسودّة</StatusPill>
            </Row>
          </Group>
          <Group title="Field / Input / Select">
            <Row>
              <div style={{ width: 240 }}>
                <Field label="رقم اللوحة" hint="مثال: KTE 4040">
                  <Input dir="ltr" placeholder="KTE 4040" />
                </Field>
              </div>
              <div style={{ width: 200 }}>
                <Field label="المدينة">
                  <Select defaultValue="riyadh">
                    <option value="riyadh">الرياض</option>
                    <option value="jeddah">جدة</option>
                  </Select>
                </Field>
              </div>
            </Row>
          </Group>
          <Group title="Toggle · SegmentedTabs · FilterChips">
            <Row>
              <Toggle checked={on} onChange={setOn} label="تفعيل" />
              <SegmentedTabs value={tab} onChange={setTab} items={[{ key: 'all', label: 'الكل' }, { key: 'active', label: 'نشط' }, { key: 'done', label: 'منتهٍ' }]} />
              <FilterChips value={chip} onChange={setChip} items={[{ key: 'new', label: 'جديد' }, { key: 'review', label: 'مراجعة' }, { key: 'closed', label: 'مغلق' }]} />
            </Row>
          </Group>
          <Group title="KpiTile">
            <Row>
              <div style={{ width: 200 }}><KpiTile label="طلبات اليوم" value="128" delta="+12% عن أمس" deltaTone="success" /></div>
              <div style={{ width: 200 }}><KpiTile label="قيد التنفيذ" value="34" /></div>
            </Row>
          </Group>
          <Group title="OtpBoxes">
            <Row>
              <OtpBoxes value="12" />
              <OtpBoxes value="1234" status="success" />
              <OtpBoxes value="12" status="error" />
            </Row>
          </Group>
          <Group title="DataTable">
            <DataTable
              getRowKey={(r) => r.code}
              selectedKey="TR26AK47"
              columns={[
                { key: 'code', header: 'الطلب', render: (r) => <span dir="ltr" style={{ fontFamily: "'Readex Pro'" }}>{r.code}</span> },
                { key: 'city', header: 'الوجهة', render: (r) => r.city },
                { key: 'status', header: 'الحالة', render: (r) => <StatusPill toneName={r.tone}>{r.status}</StatusPill> },
              ]}
              rows={[
                { code: 'TR26AK47', city: 'الدمام', status: 'قيد النقل', tone: 'info' as const },
                { code: 'TR26AK48', city: 'جدة', status: 'مكتمل', tone: 'success' as const },
                { code: 'TR26AK49', city: 'الرياض', status: 'متأخر', tone: 'danger' as const },
              ]}
            />
          </Group>
          <Group title="RouteStops · Timeline">
            <Row>
              <Card style={{ width: 300 }}>
                <RouteStops stops={[{ label: 'الاستلام', sub: 'معرض الأفق · الرياض', type: 'pickup' }, { label: 'مركز تقدير', sub: 'الملز', type: 'stop' }, { label: 'التسليم', sub: 'مستودعات الشرقية', type: 'final' }]} />
              </Card>
              <Card style={{ width: 300 }}>
                <Timeline entries={[{ time: '19 نوفمبر · 08:30', title: 'دخلت المستودع', current: true }, { time: '18 نوفمبر · 14:10', title: 'وصلت مركز التقدير' }, { time: '18 نوفمبر · 09:00', title: 'أُنشئ الطلب' }]} />
              </Card>
            </Row>
          </Group>
        </div>
      );
    };
    return <Demo />;
  },
};
