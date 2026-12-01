import { formatearDia, formatearMonto } from '@/lib/formatos';
import type { Cuenta, Categoria, Deuda, Movimiento } from '@/components/props';
import { ESTILO_TIPO } from '@/lib/estilos';
import MovimientoMenu from './movimientoMenu';
import TextoDesplegable from '@/components/textoDesplegable';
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

export default async function Movimientos({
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

  const [resCuenta, resMovimientos, resCategorias, resDeudas] =
    await Promise.all([
      fetch(process.env.API_URL + '/cuentas'),
      fetch(process.env.API_URL + '/movimientos?' + query),
      fetch(process.env.API_URL + '/categorias'),
      fetch(process.env.API_URL + '/deudas'),
    ]);

  if (
    !resCuenta.ok ||
    !resMovimientos.ok ||
    !resCategorias.ok ||
    !resDeudas.ok
  ) {
    throw new Error('Error al obtener las cuentas, movimientos o categorias');
  }

  const deudas: Deuda[] = await resDeudas.json();

  const cuentas: Cuenta[] = await resCuenta.json();
  const categorias: Categoria[] = await resCategorias.json();
  const movimientos: Movimiento[] = await resMovimientos.json();

  const nombreCuenta = new Map(
    cuentas.map((cuenta) => [cuenta.cuentaId, cuenta.nombre]),
  );

  const selectMeses = [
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
  const grupos = new Map<string, Movimiento[]>();

  for (const mov of movimientos) {
    const clave = formatearDia(mov.fecha);

    if (!grupos.has(clave)) {
      grupos.set(clave, []);
    }

    grupos.get(clave)?.push(mov);
  }

  return (
    <main className="px-5 py-2 mx-auto w-full max-w-7xl">
      <div className="flex flex-wrap items-end justify-between gap-y-3 lg:flex-nowrap">
        <div>
          <h1 className="text-3xl font-semibold text-primary">Movimientos</h1>
          <span className="text-muted-foreground">
            {movimientos.length} movimientos en {selectMeses[month - 1].label}
          </span>
        </div>
        <div className="items-center gap-2 contents lg:flex">
          <form
            method="get"
            className="flex items-center gap-2 order-last w-full lg:order-0 lg:w-auto"
          >
            <Select
              items={selectMeses}
              name="month"
              defaultValue={String(month)}
            >
              <SelectTrigger id="month" className="flex-1 lg:w-36 lg:flex-none">
                <SelectValue />
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false}>
                <SelectGroup>
                  {selectMeses.map((mes) => (
                    <SelectItem key={mes.value} value={mes.value}>
                      {mes.label}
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
            cuentas={cuentas}
            categorias={categorias}
            deudas={deudas}
          />
        </div>
      </div>

      {/* Sin movimientos en el mes elegido: aviso en lugar de las listas */}
      {grupos.size === 0 ? (
        <EmptyState className="mt-5">
          Sin movimientos en {selectMeses[month - 1].label} de {year}
        </EmptyState>
      ) : (
        <div className="flex flex-col stagger  gap-6 mt-5">
          {[...grupos].map(([dia, lista]) => (
            <section key={dia}>
              <p className="text-sm text-muted-foreground mb-2 first-letter:uppercase">
                {dia}
              </p>
              <ul className="rounded-xl border divide-y overflow-hidden">
                {lista.map((movimiento) => {
                  const partes =
                    movimiento.tipo === 'TRANSFERENCIA'
                      ? [
                          [
                            nombreCuenta.get(movimiento.cuentaBaseId),
                            movimiento.cuentaDestinoId !== null
                              ? nombreCuenta.get(movimiento.cuentaDestinoId)
                              : undefined,
                          ]
                            .filter(Boolean)
                            .join(' → '),
                          movimiento.nota,
                        ]
                      : [
                          movimiento.categoria?.nombre,
                          nombreCuenta.get(movimiento.cuentaBaseId),
                          movimiento.nota,
                        ];

                  const datos = partes.filter(Boolean).join(' · ');
                  const estilo = ESTILO_TIPO[movimiento.tipo];
                  const Icono = estilo.icono;

                  return (
                    <li
                      className="flex items-center gap-4 px-4 py-3 bg-card"
                      key={movimiento.movimientoId}
                    >
                      <div
                        className={cn(
                          'size-10 rounded-lg flex items-center justify-center',
                          estilo.clases,
                        )}
                      >
                        <Icono />
                      </div>
                      <TextoDesplegable
                        principal={movimiento.nombre}
                        secundario={datos}
                      />

                      <p
                        className={cn(
                          'tabular-nums font-medium',
                          estilo.colorMonto,
                        )}
                      >
                        {estilo.signo}
                        {formatearMonto(movimiento.monto)}
                      </p>

                      <MovimientoMenu
                        cuentas={cuentas}
                        categorias={categorias}
                        deudas={deudas}
                        movimiento={movimiento}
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
