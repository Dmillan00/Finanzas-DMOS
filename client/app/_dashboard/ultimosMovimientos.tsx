import type { Dashboard } from '@/components/props';
import { formatearMonto } from '@/lib/formatos';
import { ESTILO_TIPO } from '@/lib/estilos';
import { cn } from '@/lib/utils';
import EmptyState from '@/components/emptyState';

export default function UltimosMovimientos({
  ultimos,
}: {
  ultimos: Dashboard['ultimos'];
}) {
  return (
    <section className="flex flex-col gap-3 min-w-0">
      <h2 className="text-sm text-muted-foreground">Últimos movimientos</h2>

      {ultimos.length === 0 ? (
        <EmptyState className="flex-1">Sin movimientos</EmptyState>
      ) : (
        <ul className="flex flex-1 flex-col bg-card border rounded-xl divide-y">
          {ultimos.map((m) => {
            const estilo = ESTILO_TIPO[m.tipo];
            const Icono = estilo.icono;
            return (
              <li
                key={m.movimientoId}
                className="flex flex-1 max-h-28 items-center gap-4 px-4 py-3"
              >
                <div
                  className={cn(
                    'size-10 rounded-lg flex items-center justify-center',
                    estilo.clases,
                  )}
                >
                  <Icono />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{m.nombre}</p>
                  <p className="text-sm text-muted-foreground truncate">
                    {m.categoria?.nombre}
                  </p>
                </div>
                <p
                  className={cn(
                    'font-medium tabular-nums shrink-0',
                    estilo.colorMonto,
                  )}
                >
                  {estilo.signo}
                  {formatearMonto(m.monto)}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
