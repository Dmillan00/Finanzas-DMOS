'use client';

import { useState } from 'react';
import type { CategoryExpense } from '@/components/props';
import EmptyState from '@/components/emptyState';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import CategoryRing from './categoryRing';

// Anillos por pagina: cuadricula de 2x2
const PER_PAGE = 4;

// Carrusel circular de anillos, como el de cuentas: puntos de pagina y dos
// mitades tactiles (izquierda = anterior, derecha = siguiente).
export default function CategoryCarousel({
  categories,
}: {
  categories: CategoryExpense[];
}) {
  const [page, setPage] = useState(0);

  // Solo las categorias con limite, de mayor a menor porcentaje
  // (el back las ordena por importe, el orden por % lo hace el front)
  const withLimit = categories
    .filter((c) => c.limite !== null)
    .sort((a, b) => Number(b.porcentaje) - Number(a.porcentaje));

  const pages = Math.max(1, Math.ceil(withLimit.length / PER_PAGE));
  // Si la lista se acorta, la pagina no se pasa del final
  const currentPage = Math.min(page, pages - 1);
  const items = withLimit.slice(
    currentPage * PER_PAGE,
    (currentPage + 1) * PER_PAGE,
  );

  function next() {
    setPage((currentPage + 1) % pages);
  }

  function previous() {
    setPage((currentPage - 1 + pages) % pages);
  }

  if (withLimit.length === 0) {
    return (
      <EmptyState className="flex-1">Sin categorías con límite</EmptyState>
    );
  }

  // Cuantas han pasado su limite (en todas las paginas), segun el exceso del back
  const overLimit = withLimit.filter((c) => Number(c.exceso) > 0).length;

  return (
    // flex-1: la caja llena el alto de la fila y mide lo mismo que "Ultimos
    // movimientos", haya 1 o 4 categorias
    <div className="relative flex flex-1 flex-col bg-card border rounded-xl">
      {/* Cuantas han pasado el limite, a la derecha (el titulo va fuera, en el
          h2 de page.tsx, y el rango del periodo ya sale en "EsteMes") */}
      {overLimit > 0 && (
        <div className="flex justify-end px-4 pt-4 pb-3">
          <Badge variant="destructive">
            {overLimit} {overLimit === 1 ? 'excedida' : 'excedidas'}
          </Badge>
        </div>
      )}

      {/* 2 columnas en todos los tamaños. Separadores: linea vertical entre las
          dos columnas y horizontal bajo la primera fila */}
      <div className="grid flex-1 auto-rows-fr grid-cols-2">
        {items.map((category, i) => (
          <div
            key={category.categoriaId}
            className={cn(
              // min-w-0: sin esto el nombre largo estira la celda y no se corta.
              // items-center: si la fila se estira, el anillo queda centrado
              'flex min-w-0 items-center p-3 sm:p-4',
              i % 2 === 0 && i + 1 < items.length && 'border-r',
              // La primera fila lleva siempre border-b (transparente si no hay
              // segunda fila): sin él, la página con menos de 3 anillos mide
              // 1 px menos y la caja salta al cambiar de página
              i < 2 && 'border-b',
              i < 2 && items.length <= 2 && 'border-transparent',
            )}
          >
            <CategoryRing category={category} />
          </div>
        ))}

        {/* Huecos hasta completar las 4 celdas: copias invisibles de la primera
            para que la caja mida siempre lo mismo (en PC y en movil) y no salte
            al pasar a una pagina con menos categorias */}
        {Array.from({ length: PER_PAGE - items.length }, (_, i) => (
          <div
            key={'empty-' + i}
            aria-hidden
            className="invisible flex min-w-0 items-center p-3 sm:p-4"
          >
            <CategoryRing category={items[0]} />
          </div>
        ))}
      </div>

      {pages > 1 && (
        <>
          <ul aria-hidden className="mt-2 flex justify-center gap-2 pb-3">
            {Array.from({ length: pages }, (_, i) => (
              <li key={i}>
                <span
                  className={cn(
                    'block size-2 rounded-full transition-colors duration-200',
                    i === currentPage ? 'bg-foreground' : 'bg-foreground/30',
                  )}
                />
              </li>
            ))}
          </ul>

          <button
            type="button"
            aria-label="Página anterior"
            onClick={previous}
            className="group/zona absolute inset-y-0 left-0 w-1/2 cursor-pointer rounded-l-xl"
          >
            <span className="absolute inset-0 rounded-l-xl bg-linear-to-r from-black/30 to-transparent to-40% opacity-0 transition-opacity duration-150 ease-(--ease-out) group-hover/zona:opacity-100 group-focus-visible/zona:opacity-100" />
          </button>
          <button
            type="button"
            aria-label="Página siguiente"
            onClick={next}
            className="group/zona absolute inset-y-0 right-0 w-1/2 cursor-pointer rounded-r-xl"
          >
            <span className="absolute inset-0 rounded-r-xl bg-linear-to-l from-black/30 to-transparent to-40% opacity-0 transition-opacity duration-150 ease-(--ease-out) group-hover/zona:opacity-100 group-focus-visible/zona:opacity-100" />
          </button>
        </>
      )}
    </div>
  );
}
