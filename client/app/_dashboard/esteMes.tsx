import type { Dashboard } from '@/components/props';
import { formatPeriodRange, formatAmount } from '@/lib/formatos';
import { TYPE_STYLES } from '@/lib/estilos';
import { cn } from '@/lib/utils';

// Resumen del periodo de cobro: lo que queda en grande y, debajo, ingresos y
// gastos. Los importes los calcula el back; aqui solo se formatean.
export default function EsteMes({
  periodo,
  totales,
}: {
  periodo: Dashboard['periodo'];
  totales: Dashboard['totales'];
}) {
  const income = formatAmount(totales.ingresos);
  const expenses = formatAmount(totales.gastos);

  const title = formatPeriodRange(periodo);
  const remaining = formatAmount(totales.queda);
  // Si se ha gastado mas de lo ingresado, lo que queda sale en rojo
  const isNegative = Number(totales.queda) < 0;

  return (
    <section className="flex flex-col gap-3 border-t lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5 pt-5 min-w-0">
      <h2 className="text-muted-foreground text-xs uppercase tracking-wider">
        {title}
      </h2>
      <div className="flex-1 flex flex-col justify-center gap-5 @container">
        <p
          className={cn(
            'text-[clamp(1.5rem,14cqi,3rem)] font-semibold tabular-nums',
            isNegative && TYPE_STYLES.GASTO.amountColor,
          )}
        >
          {remaining}
        </p>
        <div className="flex flex-col gap-2 tabular-nums">
          <div className="flex justify-between">
            <span className="text-muted-foreground">↑ Ingresos</span>
            <span className={TYPE_STYLES.INGRESO.amountColor}>{income}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">↓ Gastos</span>
            <span className={TYPE_STYLES.GASTO.amountColor}>{expenses}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
