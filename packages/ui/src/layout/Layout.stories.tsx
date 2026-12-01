import type { Meta, StoryObj } from '@storybook/react';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { AppNav } from './AppNav';

const meta: Meta = { title: 'Layout/Chrome', parameters: { layout: 'fullscreen' } };
export default meta;
type Story = StoryObj;

const Rail = ({ children }: { children: React.ReactNode }) => (
  <div style={{ width: 264, height: 900 }}>{children}</div>
);

export const SidebarAdmin: Story = { render: () => <Rail><Sidebar portal="admin" active="overview" /></Rail> };
export const SidebarClient: Story = { render: () => <Rail><Sidebar portal="client" active="home" /></Rail> };
export const SidebarProviderTransportStorage: Story = {
  name: 'Sidebar · provider t,s',
  render: () => <Rail><Sidebar portal="provider" modules="t,s" active="transport" /></Rail>,
};
export const SidebarAuctionOwnership: Story = {
  name: 'Sidebar · auction a,o',
  render: () => <Rail><Sidebar portal="auction" modules="a,o" active="auctions" /></Rail>,
};
export const SidebarAllModules: Story = {
  name: 'Sidebar · provider t,s,a,o',
  render: () => <Rail><Sidebar portal="provider" modules="t,s,a,o" active="home" /></Rail>,
};
export const SidebarAssess: Story = { render: () => <Rail><Sidebar portal="assess" active="today" /></Rail> };

export const TopbarStory: Story = {
  name: 'Topbar',
  render: () => (
    <div style={{ width: 1176 }}>
      <Topbar section="العمليات" page="طلبات النقل" action="طلب جديد" />
    </div>
  ),
};

export const AppNavStory: Story = {
  name: 'AppNav',
  render: () => (
    <div style={{ padding: 24 }}>
      <AppNav active="orders" />
    </div>
  ),
};
