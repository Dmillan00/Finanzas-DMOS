import type {
  Category,
  Account,
  Debt,
  Recurrent,
  DebtSummary,
} from '@/components/props';
import { CircleCheck, Landmark, Repeat } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import EmptyState from '@/components/emptyState';
import { formatAmount, formatPeriod } from '@/lib/formatos';
import AccionesDeuda, { AnadirPago } from './accionesDeuda';

export default function DebtList({
  resumen,
  deudas,
  recurrentes,
  cuentas,
  categorias,
}: {
  resumen: DebtSummary;
  deudas: Debt[];
  recurrentes: Recurrent[];
  cuentas: Account[];
  categorias: Category[];
}) {
  if (deudas.length === 0) {
    return <EmptyState className="mt-5">Sin deudas</EmptyState>;
  }

  // Saldada = pendiente a 0 (lo calcula el back, sin campo en BD)
  const openDebts = deudas.filter((debt) => !debt.saldada);
  const paidOffDebts = deudas.filter((debt) => debt.saldada);

  // Cuotas = recurrentes activos enlazados a una deuda
  const installments = recurrentes.filter(
    (recurrent) => recurrent.activo && recurrent.deudaId !== null,
  );

  return (
    <div className="flex flex-col gap-6 mt-5">
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-y-4">
        {/* Móvil: el total ocupa toda la fila y Pagado | Cuotas van debajo, en dos
            columnas. Desde lg, las tres en una sola fila */}
        <div className="col-span-2 flex flex-col gap-1 lg:col-span-1 lg:pr-4">
          <span className="text-xs uppercase tracking-wider text-muted-foreground">
            Total pendiente
          </span>
          <span className="text-2xl lg:text-3xl font-semibold tabular-nums text-red-400">
            {formatAmount(resumen.pendiente)}
          </span>
          <span className="text-xs text-muted-foreground">
            De {formatAmount(resumen.total)} en {resumen.numDeudas} deudas
          </span>
        </div>
        <div className="flex flex-col gap-1 pr-4 lg:border-l lg:pl-4">
          <span className="text-xs uppercase tracking-wider text-muted-foreground">
            Pagado
          </span>
          <span className="text-lg font-semibold tabular-nums">
            {formatAmount(resumen.pagado)}
          </span>
          <span className="text-sm text-muted-foreground">
            {resumen.porcentaje} % del total
          </span>
        </div>
        <div className="flex flex-col gap-1 border-l pl-4">
          <span className="text-xs uppercase tracking-wider text-muted-foreground">
            Cuotas al mes
          </span>
          <span className="text-lg font-semibold tabular-nums">
            {formatAmount(resumen.cuotasMes)}
          </span>
          <span className="text-sm text-muted-foreground">
            Recurrentes enlazados
          </span>
        </div>
      </div>

      {/* Dos listas: deudas abiertas y saldadas (la vacia no se pinta) */}
      {[
        { title: 'Abiertas', list: openDebts },
        { title: 'Saldadas', list: paidOffDebts },
      ].map((section) =>
        section.list.length === 0 ? null : (
          <section key={section.title}>
            <p className="text-sm text-muted-foreground mb-2">
              {section.title} · {section.list.length}
            </p>
            <div
              className={cn(
                'flex flex-col gap-3',
                section.title === 'Saldadas' && 'opacity-70',
              )}
            >
              {section.list.map((debt) => {
                const isPaidOff = debt.saldada;
                const debtInstallments = installments.filter(
                  (recurrent) => recurrent.deudaId === debt.deudaId,
                );

                return (
                  <article
                    key={debt.deudaId}
                    className="rounded-xl border p-4 lg:p-5 flex flex-col gap-4 bg-card"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={cn(
                          'size-10 shrink-0 rounded-lg flex items-center justify-center',
                          isPaidOff
                            ? 'bg-green-500/15 text-green-400'
                            : 'bg-red-500/15 text-red-400',
                        )}
                      >
                        {isPaidOff ? <CircleCheck /> : <Landmark />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h2 className="font-semibold truncate">
                            {debt.nombre}
                          </h2>
                          {isPaidOff && (
                            <Badge
                              variant="outline"
                              className="border-green-500/40 text-green-400"
                            >
                              Saldada
                            </Badge>
                          )}
                        </div>
                        {debt.nota && (
                          <p className="text-sm text-muted-foreground truncate">
                            {debt.nota}
                          </p>
                        )}
                      </div>
                      <AccionesDeuda
                        deuda={debt}
                        saldada={isPaidOff}
                        deudas={deudas}
                        cuentas={cuentas}
                        categorias={categorias}
                      />
                    </div>

                    <div className="flex flex-col gap-2">
                      <div
                        role="progressbar"
                        aria-label={'Pagado de ' + debt.nombre}
                        aria-valuenow={Number(debt.porcentaje)}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        className="h-2 rounded-full bg-muted overflow-hidden"
                      >
                        <div
                          className="h-full rounded-full bg-primary"
                          style={{ width: debt.porcentaje + '%' }}
                        />
                      </div>
                      <div className="flex flex-wrap justify-between gap-2 text-sm tabular-nums text-muted-foreground">
                        <span>
                          Pagado{' '}
                          <span className="text-foreground font-medium">
                            {formatAmount(debt.pagado)}
                          </span>{' '}
                          de {formatAmount(debt.montoTotal)}
                        </span>
                        <span>
                          Queda{' '}
                          <span className="text-foreground font-semibold text-base">
                            {formatAmount(debt.pendiente)}
                          </span>
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 border-t pt-3 text-sm text-muted-foreground">
                      <Repeat className="size-3.5 shrink-0" />
                      <span className="truncate">
                        {isPaidOff
                          ? 'Saldada · sus cuotas se han pausado'
                          : debtInstallments.length === 0
                            ? 'Sin cuota fija · pagos sueltos con "Añadir pago"'
                            : debtInstallments
                                .map(
                                  (recurrent) =>
                                    `Cuota: ${recurrent.nombre} · ${formatAmount(recurrent.monto)} / ${
                                      recurrent.periodicidad === 'ANUAL'
                                        ? 'año'
                                        : 'mes'
                                    } · próxima ${formatPeriod(recurrent.proximaFecha)}`,
                                )
                                .join(' — ')}
                      </span>
                    </div>
                    {!isPaidOff && (
                      <AnadirPago
                        deuda={debt}
                        deudas={deudas}
                        cuentas={cuentas}
                        categorias={categorias}
                        className="w-full lg:hidden"
                      />
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        ),
      )}
    </div>
  );
}
