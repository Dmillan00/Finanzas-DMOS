import type {
  Category,
  Account,
  Debt,
  Recurrent,
  DebtSummary,
  RecurrentSummary,
} from '@/components/props';
import { connection } from 'next/server';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import RecurrentList from './_recurrentes/listaRecurrentes';
import DebtList from './_deudas/listaDeudas';
import NuevoRecurrente from './_recurrentes/nuevoRecurrente';
import NuevaDeuda from './_deudas/nuevaDeuda';

// Pestañas de la pagina; la activa se guarda en la URL (?tab=)
const TABS = [
  { value: 'recurrentes', label: 'Recurrentes' },
  { value: 'deudas', label: 'Deudas' },
] as const;

export default async function PaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  await connection();
  const params = await searchParams;
  const tab = params.tab === 'deudas' ? 'deudas' : 'recurrentes';

  // Los totales los calcula el back (resumen de la pestaña activa)
  const [recurrentsRes, debtsRes, accountsRes, categoriesRes, summaryRes] =
    await Promise.all([
      fetch(process.env.API_URL + '/recurrentes'),
      fetch(process.env.API_URL + '/deudas'),
      fetch(process.env.API_URL + '/cuentas'),
      fetch(process.env.API_URL + '/categorias'),
      fetch(process.env.API_URL + '/' + tab + '/resumen'),
    ]);

  if (
    !recurrentsRes.ok ||
    !debtsRes.ok ||
    !accountsRes.ok ||
    !categoriesRes.ok ||
    !summaryRes.ok
  ) {
    throw new Error('Error al obtener los pagos');
  }

  const recurrents: Recurrent[] = await recurrentsRes.json();
  const debts: Debt[] = await debtsRes.json();
  const accounts: Account[] = await accountsRes.json();
  const categories: Category[] = await categoriesRes.json();
  const summary: RecurrentSummary | DebtSummary = await summaryRes.json();

  return (
    <main className="px-5 py-2 mx-auto w-full max-w-7xl">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-semibold text-primary">Pagos</h1>
          <span className="text-muted-foreground">
            {tab === 'deudas'
              ? `${debts.length} deudas`
              : `${recurrents.length} recurrentes`}
          </span>
        </div>
        {tab === 'deudas' ? (
          <NuevaDeuda />
        ) : (
          <NuevoRecurrente
            cuentas={accounts}
            categorias={categories}
            deudas={debts}
          />
        )}
      </div>

      {/* Pestañas por searchParams: la página sigue siendo Server Component */}
      <nav aria-label="Secciones de pagos" className="mt-4 flex gap-6 border-b">
        {TABS.map((item) => (
          <Link
            key={item.value}
            href={'/pagos?tab=' + item.value}
            aria-current={tab === item.value ? 'page' : undefined}
            className={cn(
              '-mb-px border-b-2 py-2 font-medium transition-colors',
              tab === item.value
                ? 'border-primary text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      {tab === 'deudas' ? (
        <DebtList
          resumen={summary as DebtSummary}
          deudas={debts}
          recurrentes={recurrents}
          cuentas={accounts}
          categorias={categories}
        />
      ) : (
        <RecurrentList
          resumen={summary as RecurrentSummary}
          recurrentes={recurrents}
          cuentas={accounts}
          categorias={categories}
          deudas={debts}
        />
      )}
    </main>
  );
}
