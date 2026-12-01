import type { Dashboard } from '@/components/props';
import { formatearRangoPeriodo, formatearMonto } from '@/lib/formatos';
import { ESTILO_TIPO } from '@/lib/estilos';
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
  const income = formatearMonto(totales.ingresos);
  const expenses = formatearMonto(totales.gastos);

  const title = formatearRangoPeriodo(periodo);
  const remaining = formatearMonto(totales.queda);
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
            isNegative && ESTILO_TIPO.GASTO.colorMonto,
          )}
        >
          {remaining}
        </p>
        <div className="flex flex-col gap-2 tabular-nums">
          <div className="flex justify-between">
            <span className="text-muted-foreground">↑ Ingresos</span>
            <span className={ESTILO_TIPO.INGRESO.colorMonto}>{income}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">↓ Gastos</span>
            <span className={ESTILO_TIPO.GASTO.colorMonto}>{expenses}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
