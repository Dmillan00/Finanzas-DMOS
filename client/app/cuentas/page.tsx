import type { Cuenta } from '@/components/props';
import EliminarCuenta from './eliminarCuenta';
import EditarCuenta from './editarCuenta';
import NuevaCuenta from './nuevaCuenta';
import TarjetaCuenta from '@/components/tarjetaCuenta';
import { connection } from 'next/server';
import EmptyState from '@/components/emptyState';

export default async function Cuentas() {
  // Pagina dinamica: no se pre-renderiza en el build (no hay back)
  await connection();
  const responseAccount = await fetch(process.env.API_URL + '/cuentas');

  if (!responseAccount.ok) {
    throw new Error('Error al obtener las cuentas');
  }

  const cuentas: Cuenta[] = await responseAccount.json();

  return (
    <main className="px-5 py-2 mx-auto w-full max-w-7xl">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-semibold  text-primary">Cuentas</h1>
          <span className="text-muted-foreground">
            {cuentas.length} cuentas
          </span>
        </div>
        <div className="flex items-center gap-2">
          <NuevaCuenta />
        </div>
      </div>

      {/* Sin cuentas: aviso en lugar de la lista */}
      {cuentas.length === 0 ? (
        <EmptyState className="mt-5">Sin cuentas</EmptyState>
      ) : (
        <ul className="grid stagger  mt-5 gap-4  grid-cols-[repeat(auto-fill,minmax(250px,1fr))]">
          {cuentas.map((cuenta) => {
            return (
              <li key={cuenta.cuentaId}>
                <TarjetaCuenta cuenta={cuenta}>
                  {/* Botones de editar y borrar sobre la esquina de la tarjeta */}
                  <div className="absolute top-2 right-2 flex rounded-lg bg-black/40">
                    <EditarCuenta cuenta={cuenta} />
                    <EliminarCuenta cuenta={cuenta} />
                  </div>
                </TarjetaCuenta>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
