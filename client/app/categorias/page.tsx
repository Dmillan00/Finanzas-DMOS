import type { Categoria } from '@/components/props';
import EliminarCategoria from './eliminarCategoria';
import EditarCategoria from './editarCategoria';
import { connection } from 'next/server';
import NuevaCategoria from './nuevaCategoria';
import { ESTILO_TIPO } from '@/lib/estilos';
import { cn } from '@/lib/utils';
import TextoDesplegable from '@/components/textoDesplegable';
import EmptyState from '@/components/emptyState';

// Orden y titulo de las listas en que se divide la pagina
const SECCIONES = [
  { tipo: 'INGRESO', titulo: 'Ingresos' },
  { tipo: 'GASTO', titulo: 'Gastos' },
] as const;

export default async function Categorias() {
  // Pagina dinamica: no se pre-renderiza en el build (no hay back)
  await connection();
  const responseCategory = await fetch(process.env.API_URL + '/categorias');
  if (!responseCategory.ok) {
    throw new Error('Error al obtener las categorias');
  }
  const categorias: Categoria[] = await responseCategory.json();

  return (
    <main className="px-5 py-2 mx-auto w-full max-w-7xl">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-semibold  text-primary">Categorías</h1>
          <span className="text-muted-foreground">
            {categorias.length} categorías
          </span>
        </div>
        <div className="flex items-center gap-2">
          <NuevaCategoria />
        </div>
      </div>

      {/* Sin ninguna categoria: un solo aviso en lugar de las dos secciones */}
      {categorias.length === 0 ? (
        <EmptyState>Sin categorías</EmptyState>
      ) : (
        <div className="flex flex-col stagger  gap-6 mt-5">
          {SECCIONES.map((seccion) => {
            const lista = categorias.filter(
              (categoria) => categoria.tipo === seccion.tipo,
            );

            return (
              <section key={seccion.tipo}>
                <p className="text-sm text-muted-foreground mb-2">
                  {seccion.titulo} · {lista.length}
                </p>
                {/* Hay categorias, pero ninguna de este tipo (ingreso o gasto) */}
                {lista.length === 0 ? (
                  <EmptyState>Sin categorías</EmptyState>
                ) : (
                  <ul className="rounded-xl border divide-y overflow-hidden">
                    {lista.map((categoria) => {
                      const estilo = ESTILO_TIPO[categoria.tipo];
                      const Icono = estilo.icono;

                      return (
                        <li
                          className="flex items-center gap-4 px-4 py-3 bg-card"
                          key={categoria.categoriaId}
                        >
                          <div
                            className={cn(
                              'size-10 rounded-lg flex items-center justify-center',
                              estilo.clases,
                            )}
                          >
                            <Icono />
                          </div>
                          <TextoDesplegable principal={categoria.nombre} />

                          <EditarCategoria categoria={categoria} />
                          <EliminarCategoria categoria={categoria} />
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}
    </main>
  );
}
