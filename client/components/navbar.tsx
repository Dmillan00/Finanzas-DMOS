'use client';

import { usePathname } from 'next/navigation';
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from '@/components/ui/navigation-menu';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import CampanaRecordatorios from '@/components/campanaRecordatorios';
import type { PendingResponse, Reminder } from '@/components/props';
import {
  ArrowLeftRight,
  CreditCard,
  LayoutDashboard,
  type LucideIcon,
  Repeat,
  Tag,
} from 'lucide-react';
const links: { href: string; label: string; icon: LucideIcon }[] = [
  {
    href: '/',
    label: 'Dashboard',
    icon: LayoutDashboard,
  },

  {
    href: '/cuentas',
    label: 'Cuentas',
    icon: CreditCard,
  },

  {
    href: '/movimientos',
    label: 'Movimientos',
    icon: ArrowLeftRight,
  },

  {
    href: '/categorias',
    label: 'Categorias',
    icon: Tag,
  },

  {
    href: '/pagos',
    label: 'Pagos',
    icon: Repeat,
  },
];

function dbBadge(db: string | null) {
  if (db === null) {
    return { text: 'BD ?', variant: 'destructive' as const };
  }
  if (db === 'finanzas_main') {
    return null;
  }
  return {
    text: 'dev',
    variant: 'outline' as const,
    classes: 'border-amber-500/40 text-amber-400',
  };
}

export default function Navbar({
  db,
  reminders,
  pending,
}: {
  db: string | null;
  reminders: Reminder[] | null;
  pending: PendingResponse | null;
}) {
  const path = usePathname();
  const activeIndex = links.findIndex((item) => item.href === path);
  const badge = dbBadge(db);
  return (
    <header className="flex items-center mx-auto w-full justify-between px-5 py-2 max-w-7xl">
      <div className="flex items-center gap-3">
        <h2 className="text-2xl">Finanzas DMOS</h2>
        {badge && (
          <Badge variant={badge.variant} className={badge.classes}>
            {badge.text}
          </Badge>
        )}
      </div>

      <div className="flex items-center gap-2">
        <NavigationMenu className="fixed inset-x-3 bottom-4 z-50 max-w-none lg:static lg:max-w-max">
          <NavigationMenuList className="relative rounded-full border p-1 bg-background/90 backdrop-blur-md  lg:bg-transparent lg:backdrop-blur-none w-full">
            <li
              aria-hidden="true"
              className="absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/5)] lg:w-32 rounded-full bg-muted transition-[transform,opacity] duration-200 ease-(--ease-in-out) motion-reduce:transition-none"
              style={{
                transform: `translateX(${Math.max(activeIndex, 0) * 100}%)`,
                opacity: activeIndex === -1 ? 0 : 1,
              }}
            />
            {links.map((item) => {
              const Icon = item.icon;
              return (
                <NavigationMenuItem
                  key={item.href}
                  className="min-w-0 flex-1 lg:w-32 lg:flex-none"
                >
                  <NavigationMenuLink
                    className="justify-center flex-col text-xs lg:text-sm px-1 lg:px-4 lg:flex-row rounded-full  py-2 text-muted-foreground transition-[color,transform] duration-200 ease-(--ease-out) active:scale-[0.97] data-active:text-primary"
                    render={<Link href={item.href} />}
                    active={path === item.href}
                  >
                    <Icon className="size-4 lg:hidden" />
                    {/* Móvil: solo icono (la activa se marca con la píldora); el nombre lo lee el lector de pantalla */}
                    <span className="sr-only lg:not-sr-only">{item.label}</span>
                  </NavigationMenuLink>
                </NavigationMenuItem>
              );
            })}
          </NavigationMenuList>
        </NavigationMenu>
        <CampanaRecordatorios reminders={reminders} pending={pending} />
      </div>
    </header>
  );
}
