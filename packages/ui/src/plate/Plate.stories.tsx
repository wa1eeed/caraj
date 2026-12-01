import type { Meta, StoryObj } from '@storybook/react';
import { Plate } from './Plate';

const meta: Meta<typeof Plate> = {
  title: 'Plate/Plate',
  component: Plate,
  args: { letters: 'ZEA', digits: '999', type: 'private', format: 'standard', width: 220 },
};
export default meta;
type Story = StoryObj<typeof Plate>;

export const PrivateStandard: Story = {};
export const Transport: Story = { args: { letters: 'XXX', digits: '777', type: 'transport' } };
export const Truck: Story = { args: { letters: 'TBE', digits: '3150', type: 'truck' } };
export const LongPrivate: Story = { args: { format: 'long', letters: 'KTE', digits: '4040', width: 420 } };
export const LongTransportCells: Story = { args: { format: 'long', type: 'transport', letters: 'XXX', digits: '777', width: 420 } };
export const Gold: Story = { args: { emblem: 'palm-swords-gold' } };

const Caption = ({ children }: { children: string }) => (
  <span style={{ fontSize: 13, color: '#5A6670' }}>{children}</span>
);
const Cell = ({ children }: { children: React.ReactNode }) => (
  <div style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>{children}</div>
);

/** Mirrors design-source/PlateShowcase.dc.html for the visual-diff. */
export const PlateShowcase: Story = {
  parameters: { layout: 'fullscreen' },
  render: () => (
    <div dir="rtl" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16, background: '#F4F3EF' }}>
      <Cell>
        <Plate letters="KTE" digits="4040" type="private" format="standard" width={420} />
        <Caption>اعتيادية · خصوصي · KTE 4040 · 420px</Caption>
      </Cell>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
        <Cell>
          <Plate letters="ZEA" digits="999" type="private" format="standard" width={220} />
          <Caption>اعتيادية · خصوصي · شريط أبيض</Caption>
        </Cell>
        <Cell>
          <Plate letters="XXX" digits="777" type="transport" format="standard" width={220} />
          <Caption>اعتيادية · نقل خفيف · شريط أزرق</Caption>
        </Cell>
        <Cell>
          <Plate letters="TBE" digits="3150" type="truck" format="standard" width={220} />
          <Caption>اعتيادية · شاحنة · شريط أصفر</Caption>
        </Cell>
      </div>
    </div>
  ),
};
