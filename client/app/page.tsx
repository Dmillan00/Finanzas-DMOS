import type { Category, Account, Dashboard } from '@/components/props';
import EsteMes from './_dashboard/esteMes';
import UltimosMovimientos from './_dashboard/ultimosMovimientos';
import CarruselCuentas from './_dashboard/carruselCuentas';
import NuevoMovimiento from './_dashboard/nuevoMovimiento';
import CategoryCarousel from './_dashboard/categoryCarousel';
import { connection } from 'next/server';

// Dashboard: todos los datos vienen de la API y los importes ya calculados por el back
export default async function Home() {
  // Pagina dinamica: no se pre-renderiza en el build (no hay back)
  await connection();
  const [dashboardRes, accountsRes, categoriesRes] = await Promise.all([
    fetch(process.env.API_URL + '/dashboard'),
    fetch(process.env.API_URL + '/cuentas'),
    fetch(process.env.API_URL + '/categorias'),
  ]);

  if (!dashboardRes.ok || !accountsRes.ok || !categoriesRes.ok) {
    throw new Error('Error al obtener el dashboard, cuentas o categorias');
  }

  const dashboard: Dashboard = await dashboardRes.json();
  const accounts: Account[] = await accountsRes.json();
  const categories: Category[] = await categoriesRes.json();

  return (
    <main className="w-full max-w-7xl mx-auto px-5 py-2">
      <h1 className="text-3xl font-semibold text-primary">Dashboard</h1>

      <div className="stagger grid grid-cols-1 lg:grid-cols-3 gap-x-4 gap-y-6 mt-5">
        {/* Fila de arriba: cuentas, resumen del periodo y atajo de nuevo movimiento */}
        <CarruselCuentas cuentas={accounts} />
        <EsteMes periodo={dashboard.periodo} totales={dashboard.totales} />
        <NuevoMovimiento categorias={categories} cuentas={accounts} />
        {/* Fila de abajo: gasto por categoria (2 columnas) y ultimos movimientos */}
        <section className="lg:col-span-2 flex flex-col gap-3 min-w-0">
          <h2 className="text-xs uppercase tracking-wider text-muted-foreground">
            Gasto por categoría
          </h2>
          <CategoryCarousel categories={dashboard.gastosPorCategoria.periodo} />
        </section>
        <UltimosMovimientos ultimos={dashboard.ultimos} />
      </div>
    </main>
  );
}
