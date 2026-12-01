import type { Account } from '@/components/props';
import EliminarCuenta from './eliminarCuenta';
import EditarCuenta from './editarCuenta';
import NuevaCuenta from './nuevaCuenta';
import AccountCard from '@/components/tarjetaCuenta';
import { connection } from 'next/server';
import EmptyState from '@/components/emptyState';

export default async function AccountsPage() {
  // Pagina dinamica: no se pre-renderiza en el build (no hay back)
  await connection();
  const responseAccount = await fetch(process.env.API_URL + '/cuentas');

  if (!responseAccount.ok) {
    throw new Error('Error al obtener las cuentas');
  }

  const accounts: Account[] = await responseAccount.json();

  return (
    <main className="px-5 py-2 mx-auto w-full max-w-7xl">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-semibold  text-primary">Cuentas</h1>
          <span className="text-muted-foreground">
            {accounts.length} cuentas
          </span>
        </div>
        <div className="flex items-center gap-2">
          <NuevaCuenta />
        </div>
      </div>

      {/* Sin cuentas: aviso en lugar de la lista */}
      {accounts.length === 0 ? (
        <EmptyState className="mt-5">Sin cuentas</EmptyState>
      ) : (
        <ul className="grid stagger  mt-5 gap-4  grid-cols-[repeat(auto-fill,minmax(250px,1fr))]">
          {accounts.map((account) => {
            return (
              <li key={account.cuentaId}>
                <AccountCard account={account}>
                  {/* Botones de editar y borrar sobre la esquina de la tarjeta */}
                  <div className="absolute top-2 right-2 flex rounded-lg bg-black/40">
                    <EditarCuenta cuenta={account} />
                    <EliminarCuenta cuenta={account} />
                  </div>
                </AccountCard>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
