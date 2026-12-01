import type { Meta, StoryObj } from '@storybook/react';
import { EmptyState, TableSkeleton, ErrorState, NoPermission, FeatureLocked, LimitReached, NotFound404, Toast, AppOffline, AppGarageEmpty, AppPaymentFailed, PhoneFrame } from './index';

const meta: Meta = { title: 'States/Unified', parameters: { layout: 'padded' } };
export default meta;
type Story = StoryObj;

const Card = ({ label, w = 320, children }: { label: string; w?: number; children: React.ReactNode }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
    <span style={{ fontSize: 12, fontWeight: 700, color: '#5A6670' }}>{label}</span>
    <div style={{ width: w, background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, overflow: 'hidden' }}>{children}</div>
  </div>
);

export const DashboardStates: Story = {
  render: () => (
    <div dir="rtl" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 320px)', gap: 16 }}>
      <Card label="فارغ · أول استخدام">
        <EmptyState title="لا توجد طلبات بعد" description="عند إنشاء أول طلب نقل سيظهر هنا مع حالته." action={{ label: 'طلب نقل جديد', href: '#' }} />
      </Card>
      <Card label="فارغ · نتيجة بحث">
        <EmptyState tone="neutral" title="لا نتائج لـ «KTE 4041»" description="تحقق من الحروف والأرقام، أو ابحث برقم الهيكل." action={{ label: 'مسح الفلاتر' }} />
      </Card>
      <Card label="تحميل · هيكل الجدول">
        <TableSkeleton />
      </Card>
      <Card label="خطأ · تعذّر التحميل">
        <ErrorState refId="gw_7Hq2" status={503} />
      </Card>
      <Card label="لا صلاحية">
        <NoPermission />
      </Card>
      <Card label="ميزة غير مفعّلة">
        <FeatureLocked />
      </Card>
      <Card label="تجاوز الحد">
        <LimitReached />
      </Card>
      <Card label="404">
        <NotFound404 />
      </Card>
      <Card label="تنبيهات (Toast)">
        <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <Toast variant="success" message="تم إسناد الطلب لفهد العتيبي" action={{ label: 'تراجع' }} />
          <Toast variant="error" message="تعذّر إرسال الرسالة · ستُعاد المحاولة" action={{ label: 'التفاصيل' }} />
          <Toast variant="warning" message="الرابط ينتهي خلال 5 دقائق" action={{ label: 'تمديد' }} />
        </div>
      </Card>
    </div>
  ),
};

export const AppStates: Story = {
  render: () => (
    <div dir="rtl" style={{ display: 'flex', gap: 24 }}>
      <PhoneFrame height={520}>
        <AppOffline />
      </PhoneFrame>
      <PhoneFrame height={520}>
        <AppGarageEmpty />
      </PhoneFrame>
      <PhoneFrame height={520}>
        <AppPaymentFailed />
      </PhoneFrame>
    </div>
  ),
};
