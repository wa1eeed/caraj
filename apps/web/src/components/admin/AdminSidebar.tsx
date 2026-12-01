'use client';
import { usePathname } from 'next/navigation';
import { Sidebar } from '@caraj/ui';
import { hrefFor } from '@/lib/routes';

// pathname prefix → active sidebar item key (object C in Sidebar.dc.html).
const ACTIVE: [string, string][] = [
  ['/admin/tenants', 'companies'],
  ['/admin/providers', 'regs'],
  ['/admin/orders', 'orders'],
  ['/admin/claims', 'claims'],
  ['/admin/auctions', 'auctions'],
  ['/admin/finance', 'finance'],
  ['/admin/catalog', 'catalog'],
  ['/admin/locations', 'cities'],
  ['/admin/billing', 'fees'],
  ['/admin/bundles', 'bundles'],
  ['/admin/policies', 'roles'],
  ['/admin/entitlements', 'entitlements'],
  ['/admin/integrations', 'integrations'],
  ['/admin/support', 'support'],
  ['/admin/audit', 'audit'],
  ['/admin', 'overview'],
];

export function AdminSidebar() {
  const pathname = usePathname() ?? '/admin';
  const active = ACTIVE.find(([p]) => pathname.startsWith(p))?.[1] ?? 'overview';
  return <Sidebar portal="admin" active={active} resolveHref={hrefFor} />;
}
