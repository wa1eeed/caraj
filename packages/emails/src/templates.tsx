import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Cta, Detail, EmailShell, P } from './EmailShell';

export interface EmailOutput {
  subject: string;
  html: string;
  text: string;
}
type Props = Record<string, unknown>;
const s = (p: Props, k: string, fallback = ''): string => (p[k] == null ? fallback : String(p[k]));

function wrap(node: ReactNode): string {
  const body = renderToStaticMarkup(node);
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Readex+Pro:wght@400;500;600;700&display=swap" rel="stylesheet"></head><body style="margin:0;background:#F4F3EF;display:flex;justify-content:center;padding:24px">${body}</body></html>`;
}

interface Template {
  subject: (p: Props) => string;
  text: (p: Props) => string;
  render: (p: Props) => ReactNode;
}

export const EMAIL_TEMPLATES: Record<string, Template> = {
  // auth.password_reset — wf-02
  'auth.password_reset': {
    subject: () => 'تعيين كلمة مرور جديدة لحسابك في كراج',
    text: (p) => `طلبت إعادة تعيين كلمة المرور لحساب ${s(p, 'email')}. الرابط صالح 30 دقيقة ولمرة واحدة: ${s(p, 'resetLink')}`,
    render: (p) => (
      <EmailShell tag="أمان الحساب" title="تعيين كلمة مرور جديدة" footerReason={s(p, 'context', 'أُرسلت لأن أحداً طلب الاستعادة لحسابك.')}>
        <P>طلبت إعادة تعيين كلمة المرور لحساب {s(p, 'email')}. الرابط صالح 30 دقيقة ولمرة واحدة.</P>
        <P>إن لم تطلب ذلك فتجاهل الرسالة، ولن يتغير شيء.</P>
        <Cta href={s(p, 'resetLink', '#')}>تعيين كلمة المرور</Cta>
      </EmailShell>
    ),
  },

  // order.placed
  'order.placed': {
    subject: (p) => `استلمنا طلبك ${s(p, 'orderCode')}`,
    text: (p) => `${s(p, 'providerName')} قبل طلب نقل ${s(p, 'vehicle')}. المسار ${s(p, 'route')}، الموعد ${s(p, 'when')}، المدفوع ${s(p, 'amount')} (محجوز حتى التسليم).`,
    render: (p) => (
      <EmailShell tag="طلب جديد" title="طلبك في الطريق للتنفيذ" footerReason="لا تعطِ رمز الاستلام للسائق قبل معاينة السيارة.">
        <P>
          أهلاً {s(p, 'customerName')}، قبل {s(p, 'providerName')} طلب نقل سيارتك {s(p, 'vehicle')}.
        </P>
        <Detail
          rows={[
            ['المسار', s(p, 'route')],
            ['الموعد', s(p, 'when')],
            ['المدفوع (محجوز حتى التسليم)', s(p, 'amount')],
          ]}
        />
        <Cta>تتبّع الطلب</Cta>
      </EmailShell>
    ),
  },

  // invoice.issued (wf-28)
  'invoice.issued': {
    subject: (p) => `فاتورة ضريبية ${s(p, 'invoiceCode')} من ${s(p, 'providerName')}`,
    text: (p) => `صدرت فاتورة ضريبية ${s(p, 'invoiceCode')} باسم ${s(p, 'providerName')} لـ${s(p, 'clientName')} بإجمالي ${s(p, 'total')}.`,
    render: (p) => (
      <EmailShell tag="فاتورة" title="فاتورة جديدة على حسابكم" footerReason={`مرفق: ${s(p, 'invoiceCode')}.pdf و ${s(p, 'invoiceCode')}.xml`}>
        <P>
          صدرت فاتورة ضريبية باسم {s(p, 'providerName')} لـ{s(p, 'clientName')}، ومعتمدة لدى هيئة الزكاة.
        </P>
        <Detail
          rows={[
            ['الطلب', s(p, 'orderCode')],
            ['الإجمالي شامل الضريبة', s(p, 'total')],
            ['تُدرج في كشف', s(p, 'statement')],
          ]}
        />
        <Cta>تنزيل PDF</Cta>
      </EmailShell>
    ),
  },

  // settlement.sent (wf-17)
  'settlement.sent': {
    subject: (p) => `حُوّلت مستحقات ${s(p, 'period')}`,
    text: (p) => `حُوّلت مستحقاتك لـ${s(p, 'period')} بمبلغ ${s(p, 'amount')} إلى حسابك البنكي (تسوية ${s(p, 'settlementCode')}).`,
    render: (p) => (
      <EmailShell tag="تسوية" title="حُوّلت مستحقاتك" footerReason="يُفرج عن المبلغ المحجوز أو يُخصم بعد قرار المطالبة.">
        <P>حُوّلت مستحقاتك عن الأسبوع {s(p, 'period')} إلى حسابك البنكي المسجّل.</P>
        <Detail
          rows={[
            ['المبلغ المحوّل', s(p, 'amount')],
            ['رقم التسوية', s(p, 'settlementCode')],
          ]}
        />
        <Cta>عرض كشف التسوية</Cta>
      </EmailShell>
    ),
  },
};

export function renderEmail(key: string, props: Props = {}): EmailOutput {
  const t = EMAIL_TEMPLATES[key];
  if (!t) throw new Error(`unknown email template: ${key}`);
  return { subject: t.subject(props), html: wrap(t.render(props)), text: t.text(props) };
}

export const EMAIL_TEMPLATE_KEYS = Object.keys(EMAIL_TEMPLATES);
