import type {
  Category,
  Account,
  Debt,
  Recurrent,
  RecurrentSummary,
} from '@/components/props';
import { Repeat } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  daysUntil,
  formatAmount,
  formatPeriod,
  daysText,
} from '@/lib/formatos';
import { TYPE_STYLES } from '@/lib/estilos';
import { Badge } from '@/components/ui/badge';
import EmptyState from '@/components/emptyState';
import ExpandableText from '@/components/textoDesplegable';
import AccionesRecurrente from './accionesRecurrente';

export default function RecurrentList({
  resumen,
  recurrentes,
  cuentas,
  categorias,
  deudas,
}: {
  resumen: RecurrentSummary;
  recurrentes: Recurrent[];
  cuentas: Account[];
  categorias: Category[];
  deudas: Debt[];
}) {
  const accountNames = new Map(
    cuentas.map((account) => [account.cuentaId, account.nombre]),
  );
  const debtNames = new Map(deudas.map((debt) => [debt.deudaId, debt.nombre]));

  // Listas en que se divide la pestaña: suscripciones, pagos fijos y pausados
  const active = recurrentes.filter((recurrent) => recurrent.activo);
  const sections = [
    {
      title: 'Suscripciones',
      list: active.filter((recurrent) => recurrent.esSuscripcion),
    },
    {
      title: 'Pagos fijos',
      list: active.filter((recurrent) => !recurrent.esSuscripcion),
    },
    {
      title: 'Pausados',
      list: recurrentes.filter((recurrent) => !recurrent.activo),
    },
  ];

  // El back ya los devuelve ordenados por proximaFecha asc
  const nextPayment = active[0];

  if (recurrentes.length === 0) {
    return <EmptyState className="mt-5">Sin recurrentes</EmptyState>;
  }

  return (
    <div className="flex flex-col gap-6 mt-5">
      {/* Móvil: apilado (suscripciones a todo el ancho, próximo pago debajo con
          raya superior). Desde lg: tres columnas con raya izquierda */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-0">
        <div className="flex flex-col gap-1 lg:pr-4">
          <span className="text-xs uppercase tracking-wider text-muted-foreground">
            Suscripciones al mes
          </span>
          <span className="text-2xl lg:text-3xl font-semibold tabular-nums">
            {formatAmount(resumen.suscripcionesMes)}
          </span>
          <span className="text-xs text-muted-foreground">
            Anuales prorrateadas ÷ 12
          </span>
        </div>
        <div className="flex flex-col gap-1 border-t pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-4">
          <span className="text-xs uppercase tracking-wider text-muted-foreground">
            Próximo pago
          </span>
          {nextPayment ? (
            // Móvil: nombre a la izquierda y fecha a la derecha (el nombre solo
            // se corta si no cabe). Desde lg: uno encima del otro, como antes
            <div className="flex items-baseline justify-between gap-3 lg:flex-col lg:items-start lg:justify-start lg:gap-1">
              <span className="min-w-0 truncate text-lg font-semibold">
                {nextPayment.nombre}
              </span>
              <span className="shrink-0 text-right text-sm text-muted-foreground lg:text-left">
                {formatPeriod(nextPayment.proximaFecha)} ·{' '}
                {daysText(daysUntil(nextPayment.proximaFecha))}
              </span>
            </div>
          ) : (
            <span className="text-sm text-muted-foreground">
              Ninguno activo
            </span>
          )}
        </div>
      </div>

      {sections.map((section) =>
        section.list.length === 0 ? null : (
          <section key={section.title}>
            <p className="text-sm text-muted-foreground mb-2">
              {section.title} · {section.list.length}
            </p>
            <ul
              className={cn(
                'rounded-xl border divide-y overflow-hidden',
                section.title === 'Pausados' && 'border-dashed opacity-70',
              )}
            >
              {section.list.map((recurrent) => {
                const style = TYPE_STYLES[recurrent.tipo];
                const date = formatPeriod(recurrent.proximaFecha);
                const when = recurrent.activo
                  ? daysText(daysUntil(recurrent.proximaFecha))
                  : 'Pausado';
                const debtName =
                  recurrent.deudaId !== null
                    ? debtNames.get(recurrent.deudaId)
                    : undefined;
                const details = [
                  recurrent.categoria.nombre,
                  accountNames.get(recurrent.cuentaId),
                  debtName ? 'Deuda: ' + debtName : undefined,
                ]
                  .filter(Boolean)
                  .join(' · ');

                return (
                  <li
                    key={recurrent.recurrenteId}
                    className="flex flex-wrap items-center gap-3 lg:flex-nowrap lg:gap-4 px-4 py-3 bg-card"
                  >
                    <div
                      className={cn(
                        'size-10 shrink-0 rounded-lg flex items-center justify-center',
                        recurrent.activo
                          ? style.classes
                          : 'bg-muted text-muted-foreground',
                      )}
                    >
                      <Repeat />
                    </div>

                    {/* Móvil: la fecha va en la línea secundaria */}
                    <div className="flex flex-1 min-w-0 lg:hidden">
                      <ExpandableText
                        primary={recurrent.nombre}
                        secondary={date + ' · ' + when}
                      />
                    </div>
                    <div className="hidden flex-1 min-w-0 lg:flex">
                      <ExpandableText
                        primary={recurrent.nombre}
                        secondary={details}
                      />
                    </div>

                    <Badge variant="outline" className="hidden lg:inline-flex">
                      {recurrent.periodicidad === 'ANUAL' ? 'Anual' : 'Mensual'}
                    </Badge>

                    <div className="hidden lg:flex w-28 flex-col">
                      <span className="font-medium">{date}</span>
                      <span className="text-xs text-muted-foreground">
                        {when}
                      </span>
                    </div>

                    <p
                      className={cn(
                        'tabular-nums font-medium text-right lg:w-28',
                        recurrent.activo
                          ? style.amountColor
                          : 'text-muted-foreground',
                      )}
                    >
                      {style.sign}
                      {formatAmount(recurrent.monto)}
                    </p>

                    <AccionesRecurrente
                      recurrente={recurrent}
                      cuentas={cuentas}
                      categorias={categorias}
                      deudas={deudas}
                    />
                  </li>
                );
              })}
            </ul>
          </section>
        ),
      )}
    </div>
  );
}
