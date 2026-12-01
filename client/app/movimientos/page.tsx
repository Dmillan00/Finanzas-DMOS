import { formatDay, formatAmount } from '@/lib/formatos';
import type { Account, Category, Debt, Movement } from '@/components/props';
import { TYPE_STYLES } from '@/lib/estilos';
import MovimientoMenu from './movimientoMenu';
import ExpandableText from '@/components/textoDesplegable';
import EmptyState from '@/components/emptyState';
import { Button } from '@/components/ui/button';
import { connection } from 'next/server';
import NuevoMovimiento from './nuevoMovimiento';
import { cn } from '@/lib/utils';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';

export default async function MovementsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  // Pagina dinamica: no se pre-renderiza en el build (no hay back)
  await connection();
  // Filtro por mes y año en la URL; si no son validos, se usa el mes actual
  const params = await searchParams;

  let year = Number(params.year);
  let month = Number(params.month);

  if (!Number.isInteger(year) || year < 1) {
    year = new Date().getFullYear();
  }

  if (!Number.isInteger(month) || month < 1 || month > 12) {
    month = new Date().getMonth() + 1;
  }

  const query = new URLSearchParams({
    year: String(year),
    month: String(month),
  });

  const [accountsRes, movementsRes, categoriesRes, debtsRes] =
    await Promise.all([
      fetch(process.env.API_URL + '/cuentas'),
      fetch(process.env.API_URL + '/movimientos?' + query),
      fetch(process.env.API_URL + '/categorias'),
      fetch(process.env.API_URL + '/deudas'),
    ]);

  if (
    !accountsRes.ok ||
    !movementsRes.ok ||
    !categoriesRes.ok ||
    !debtsRes.ok
  ) {
    throw new Error('Error al obtener las cuentas, movimientos o categorias');
  }

  const debts: Debt[] = await debtsRes.json();

  const accounts: Account[] = await accountsRes.json();
  const categories: Category[] = await categoriesRes.json();
  const movements: Movement[] = await movementsRes.json();

  const accountNames = new Map(
    accounts.map((account) => [account.cuentaId, account.nombre]),
  );

  const monthOptions = [
    { label: 'Enero', value: '1' },
    { label: 'Febrero', value: '2' },
    { label: 'Marzo', value: '3' },
    { label: 'Abril', value: '4' },
    { label: 'Mayo', value: '5' },
    { label: 'Junio', value: '6' },
    { label: 'Julio', value: '7' },
    { label: 'Agosto', value: '8' },
    { label: 'Septiembre', value: '9' },
    { label: 'Octubre', value: '10' },
    { label: 'Noviembre', value: '11' },
    { label: 'Diciembre', value: '12' },
  ];

  // Agrupa los movimientos por dia para pintar una lista por cada uno
  const groups = new Map<string, Movement[]>();

  for (const movement of movements) {
    const key = formatDay(movement.fecha);

    if (!groups.has(key)) {
      groups.set(key, []);
    }

    groups.get(key)?.push(movement);
  }

  return (
    <main className="px-5 py-2 mx-auto w-full max-w-7xl">
      <div className="flex flex-wrap items-end justify-between gap-y-3 lg:flex-nowrap">
        <div>
          <h1 className="text-3xl font-semibold text-primary">Movimientos</h1>
          <span className="text-muted-foreground">
            {movements.length} movimientos en {monthOptions[month - 1].label}
          </span>
        </div>
        <div className="items-center gap-2 contents lg:flex">
          <form
            method="get"
            className="flex items-center gap-2 order-last w-full lg:order-0 lg:w-auto"
          >
            <Select
              items={monthOptions}
              name="month"
              defaultValue={String(month)}
            >
              <SelectTrigger id="month" className="flex-1 lg:w-36 lg:flex-none">
                <SelectValue />
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false}>
                <SelectGroup>
                  {monthOptions.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>

            <Input
              className="w-20 lg:w-24"
              name="year"
              defaultValue={year}
              type="number"
            />
            <Button variant="outline" type="submit">
              Filtrar
            </Button>
          </form>
          <NuevoMovimiento
            cuentas={accounts}
            categorias={categories}
            deudas={debts}
          />
        </div>
      </div>

      {/* Sin movimientos en el mes elegido: aviso en lugar de las listas */}
      {groups.size === 0 ? (
        <EmptyState className="mt-5">
          Sin movimientos en {monthOptions[month - 1].label} de {year}
        </EmptyState>
      ) : (
        <div className="flex flex-col stagger  gap-6 mt-5">
          {[...groups].map(([day, list]) => (
            <section key={day}>
              <p className="text-sm text-muted-foreground mb-2 first-letter:uppercase">
                {day}
              </p>
              <ul className="rounded-xl border divide-y overflow-hidden">
                {list.map((movement) => {
                  const parts =
                    movement.tipo === 'TRANSFERENCIA'
                      ? [
                          [
                            accountNames.get(movement.cuentaBaseId),
                            movement.cuentaDestinoId !== null
                              ? accountNames.get(movement.cuentaDestinoId)
                              : undefined,
                          ]
                            .filter(Boolean)
                            .join(' → '),
                          movement.nota,
                        ]
                      : [
                          movement.categoria?.nombre,
                          accountNames.get(movement.cuentaBaseId),
                          movement.nota,
                        ];

                  const details = parts.filter(Boolean).join(' · ');
                  const style = TYPE_STYLES[movement.tipo];
                  const Icon = style.icon;

                  return (
                    <li
                      className="flex items-center gap-4 px-4 py-3 bg-card"
                      key={movement.movimientoId}
                    >
                      <div
                        className={cn(
                          'size-10 rounded-lg flex items-center justify-center',
                          style.classes,
                        )}
                      >
                        <Icon />
                      </div>
                      <ExpandableText
                        primary={movement.nombre}
                        secondary={details}
                      />

                      <p
                        className={cn(
                          'tabular-nums font-medium',
                          style.amountColor,
                        )}
                      >
                        {style.sign}
                        {formatAmount(movement.monto)}
                      </p>

                      <MovimientoMenu
                        cuentas={accounts}
                        categorias={categories}
                        deudas={debts}
                        movimiento={movement}
                      />
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </main>
  );
}
