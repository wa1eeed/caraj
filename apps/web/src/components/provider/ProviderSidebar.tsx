'use client';
import { usePathname } from 'next/navigation';
import { Sidebar } from '@caraj/ui';
import { hrefFor } from '@/lib/routes';

const ACTIVE: [string, string][] = [
  ['/p/services', 'services'],
  ['/p/transport', 'transport'],
  ['/p/tracking', 'tracking'],
  ['/p/fleet', 'fleet'],
  ['/p/new', 'neworder'],
  ['/p/customers', 'customers'],
  ['/p/pricing', 'pricing'],
  ['/p/finance', 'billing'],
  ['/p/claims', 'claims'],
  ['/p/bays', 'bays'],
  ['/p/intake', 'intake'],
  ['/p/stored', 'stored'],
  ['/p/exits', 'exits'],
  ['/p/packages', 'packages'],
  ['/p', 'home'],
];

export function ProviderSidebar({ modules }: { modules: string }) {
  const pathname = usePathname() ?? '/p';
  const active = ACTIVE.find(([p]) => pathname.startsWith(p))?.[1] ?? 'home';
  return <Sidebar portal="provider" modules={modules} active={active} resolveHref={hrefFor} />;
}
