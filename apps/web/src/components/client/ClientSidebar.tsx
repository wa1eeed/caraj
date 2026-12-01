'use client';
import { usePathname } from 'next/navigation';
import { Sidebar } from '@caraj/ui';
import { hrefFor } from '@/lib/routes';

const ACTIVE: [string, string][] = [
  ['/c/new', 'new'],
  ['/c/vehicles', 'vehicles'],
  ['/c/orders', 'orders'],
  ['/c/bulk', 'bulk'],
  ['/c/auctions', 'auctions'],
  ['/c/claims', 'claims'],
  ['/c/invoices', 'invoices'],
  ['/c/account', 'account'],
  ['/c/reports', 'reports'],
  ['/c', 'home'],
];

export function ClientSidebar() {
  const pathname = usePathname() ?? '/c';
  const active = ACTIVE.find(([p]) => pathname.startsWith(p))?.[1] ?? 'home';
  return <Sidebar portal="client" active={active} resolveHref={hrefFor} />;
}
