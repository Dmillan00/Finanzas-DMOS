import type { Category } from '@/components/props';
import EliminarCategoria from './eliminarCategoria';
import EditarCategoria from './editarCategoria';
import { connection } from 'next/server';
import NuevaCategoria from './nuevaCategoria';
import { TYPE_STYLES } from '@/lib/estilos';
import { cn } from '@/lib/utils';
import ExpandableText from '@/components/textoDesplegable';
import EmptyState from '@/components/emptyState';

// Orden y titulo de las listas en que se divide la pagina
const SECTIONS = [
  { type: 'INGRESO', title: 'Ingresos' },
  { type: 'GASTO', title: 'Gastos' },
] as const;

export default async function CategoriesPage() {
  // Pagina dinamica: no se pre-renderiza en el build (no hay back)
  await connection();
  const responseCategory = await fetch(process.env.API_URL + '/categorias');
  if (!responseCategory.ok) {
    throw new Error('Error al obtener las categorias');
  }
  const categories: Category[] = await responseCategory.json();

  return (
    <main className="px-5 py-2 mx-auto w-full max-w-7xl">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-semibold  text-primary">Categorías</h1>
          <span className="text-muted-foreground">
            {categories.length} categorías
          </span>
        </div>
        <div className="flex items-center gap-2">
          <NuevaCategoria />
        </div>
      </div>

      {/* Sin ninguna categoria: un solo aviso en lugar de las dos secciones */}
      {categories.length === 0 ? (
        <EmptyState>Sin categorías</EmptyState>
      ) : (
        <div className="flex flex-col stagger  gap-6 mt-5">
          {SECTIONS.map((section) => {
            const list = categories.filter(
              (category) => category.tipo === section.type,
            );

            return (
              <section key={section.type}>
                <p className="text-sm text-muted-foreground mb-2">
                  {section.title} · {list.length}
                </p>
                {/* Hay categorias, pero ninguna de este tipo (ingreso o gasto) */}
                {list.length === 0 ? (
                  <EmptyState>Sin categorías</EmptyState>
                ) : (
                  <ul className="rounded-xl border divide-y overflow-hidden">
                    {list.map((category) => {
                      const style = TYPE_STYLES[category.tipo];
                      const Icon = style.icon;

                      return (
                        <li
                          className="flex items-center gap-4 px-4 py-3 bg-card"
                          key={category.categoriaId}
                        >
                          <div
                            className={cn(
                              'size-10 rounded-lg flex items-center justify-center',
                              style.classes,
                            )}
                          >
                            <Icon />
                          </div>
                          <ExpandableText primary={category.nombre} />

                          <EditarCategoria categoria={category} />
                          <EliminarCategoria categoria={category} />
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
