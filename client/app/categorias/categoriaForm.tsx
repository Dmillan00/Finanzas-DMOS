'use client';

import { useActionState, useState } from 'react';
import { createCategory, updateCategory } from './actions';
import type { Categoria } from '@/components/props';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useActionToast } from '@/lib/clientHooks';
import { Input } from '@/components/ui/input';

const selectTipo = [
  { label: 'Ingreso', value: 'INGRESO' },
  { label: 'Gasto', value: 'GASTO' },
];

// Form compartido: con categoria edita, sin ella crea. onSuccess cierra el dialogo
export default function CategoriaForm({
  categoria,
  onSuccess,
}: {
  categoria?: Categoria;
  onSuccess?: () => void;
}) {
  const action = categoria
    ? updateCategory.bind(null, categoria.categoriaId)
    : createCategory;

  // Controla el tipo elegido: el limite solo se muestra en GASTO
  const [tipo, setTipo] = useState(categoria?.tipo ?? 'GASTO');

  const [state, formAction, isPending] = useActionState(action, {
    ok: false,
    message: '',
  });

  // Par de textos segun editar o crear; luego se elige segun isPending
  const labels = categoria
    ? { idle: 'Guardar', pending: 'Guardando...' }
    : { idle: 'Crear', pending: 'Creando...' };

  const buttonText = isPending ? labels.pending : labels.idle;

  // Toast con el resultado de la action; si fue bien, llama a onSuccess
  useActionToast(state, onSuccess);

  return (
    <form action={formAction}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="nombre"> Nombre </FieldLabel>

          <Input
            name="nombre"
            type="text"
            id="nombre"
            defaultValue={categoria?.nombre ?? ''}
            placeholder="Comida"
          />
        </Field>
        <Field>
          {/* El tipo es inmutable: al editar solo se muestra, no se elige */}
          {categoria ? (
            <p>Tipo : {categoria?.tipo}</p>
          ) : (
            <>
              <FieldLabel htmlFor="tipo">Tipo</FieldLabel>
              <Select
                value={tipo}
                onValueChange={(value) => {
                  if (value !== null) {
                    setTipo(value);
                  }
                }}
                items={selectTipo}
                name="tipo"
              >
                <SelectTrigger id="tipo" className="w-full">
                  <SelectValue placeholder="Elige un tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {selectTipo.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </>
          )}
        </Field>
        {tipo === 'GASTO' && (
          <Field>
            <FieldLabel htmlFor="limite"> Limite de gasto</FieldLabel>

            <Input
              name="limite"
              type="number"
              id="limite"
              min={0.01}
              step={'0.01'}
              defaultValue={categoria?.limite ?? ''}
              placeholder="10"
            />
          </Field>
        )}

        <Button type="submit" disabled={isPending} className={'font-bold'}>
          {buttonText}
        </Button>
      </FieldGroup>
    </form>
  );
}
