'use client';
import type { Cuenta, Categoria, Deuda, Movimiento } from '@/components/props';
import { useState } from 'react';
import { MoreVertical, Pencil, Trash } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import EditarMovimiento from './editarMovimiento';
import EliminarMovimiento from './eliminarMovimiento';

// Botones de editar y borrar de cada fila (iconos en PC, menu en movil).
// Guarda el estado de abierto de los dos dialogos y se lo pasa a cada uno
export default function MovimientoMenu({
  cuentas,
  categorias,
  deudas,
  movimiento,
}: {
  cuentas: Cuenta[];
  categorias: Categoria[];
  deudas?: Deuda[];
  movimiento: Movimiento;
}) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <>
      {/* PC: los dos iconos de siempre */}
      <div className="hidden lg:flex">
        <Button
          variant={'ghost'}
          className={'text-muted-foreground'}
          size="icon-sm"
          aria-label="Editar"
          onClick={() => setEditOpen(true)}
        >
          <Pencil />
        </Button>
        <Button
          variant={'ghost'}
          className={'text-muted-foreground hover:text-destructive'}
          size="icon-sm"
          aria-label="Borrar"
          onClick={() => setDeleteOpen(true)}
        >
          <Trash />
        </Button>
      </div>

      {/* Móvil: menú ⋯ */}
      <div className="lg:hidden">
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant={'ghost'}
                className={'text-muted-foreground'}
                size="icon-sm"
                aria-label="Opciones"
              >
                <MoreVertical />
              </Button>
            }
          />
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setEditOpen(true)}>
              <Pencil />
              Editar
            </DropdownMenuItem>
            <DropdownMenuItem
              variant="destructive"
              onClick={() => setDeleteOpen(true)}
            >
              <Trash />
              Borrar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Diálogos: fuera del menú para que no se desmonten al cerrarlo */}
      <EditarMovimiento
        cuentas={cuentas}
        categorias={categorias}
        deudas={deudas}
        movimiento={movimiento}
        open={editOpen}
        onOpenChange={setEditOpen}
      />
      <EliminarMovimiento
        movimiento={movimiento}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
      />
    </>
  );
}
