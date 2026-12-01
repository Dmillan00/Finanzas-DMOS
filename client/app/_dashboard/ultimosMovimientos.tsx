import type { Dashboard } from '@/components/props';
import { formatAmount } from '@/lib/formatos';
import { TYPE_STYLES } from '@/lib/estilos';
import { cn } from '@/lib/utils';
import EmptyState from '@/components/emptyState';

// Los ultimos movimientos apuntados (ingresos y gastos); el back ya los manda
// ordenados y limitados a 5.
export default function UltimosMovimientos({
  ultimos,
}: {
  ultimos: Dashboard['ultimos'];
}) {
  return (
    <section className="flex flex-col gap-3 min-w-0">
      <h2 className="text-xs uppercase tracking-wider text-muted-foreground">
        Últimos movimientos
      </h2>

      {ultimos.length === 0 ? (
        <EmptyState className="flex-1">Sin movimientos</EmptyState>
      ) : (
        <ul className="flex flex-1 flex-col bg-card border rounded-xl divide-y">
          {ultimos.map((movement) => {
            const style = TYPE_STYLES[movement.tipo];
            const Icon = style.icon;
            return (
              <li
                key={movement.movimientoId}
                className="flex flex-1 max-h-28 items-center gap-4 px-4 py-3"
              >
                <div
                  className={cn(
                    'size-10 rounded-lg flex items-center justify-center',
                    style.classes,
                  )}
                >
                  <Icon />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{movement.nombre}</p>
                  <p className="text-sm text-muted-foreground truncate">
                    {movement.categoria?.nombre}
                  </p>
                </div>
                <p
                  className={cn(
                    'font-medium tabular-nums shrink-0',
                    style.amountColor,
                  )}
                >
                  {style.sign}
                  {formatAmount(movement.monto)}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
