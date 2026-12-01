import { useEffect, useSyncExternalStore } from 'react';
import { toast } from 'sonner';
import type { FormState } from '@/lib/helper';

// Hooks compartidos que solo corren en el cliente (componentes 'use client').

// --- useIsMobile ---
// true si la ventana mide menos que el breakpoint lg de Tailwind (64rem).
// Para lo que no se puede resolver con clases (props de Recharts, teclado...).
const QUERY = '(min-width: 64rem)';

function subscribe(callback: () => void) {
  const mediaQuery = window.matchMedia(QUERY);
  mediaQuery.addEventListener('change', callback);
  return () => mediaQuery.removeEventListener('change', callback);
}

function getSnapshot() {
  return !window.matchMedia(QUERY).matches;
}

// En el servidor no hay window: se asume PC
function getServerSnapshot() {
  return false;
}

export function useIsMobile() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

// --- useActionToast ---
// Muestra como toast el resultado de una Server Action (el state de
// useActionState) y, si fue bien, avisa al padre con onSuccess (cerrar el dialogo).
export function useActionToast(state: FormState, onSuccess?: () => void) {
  useEffect(() => {
    // Sin mensaje: la action aun no se ha ejecutado
    if (!state.message) {
      return;
    }

    if (state.ok) {
      toast.success(state.message);
      onSuccess?.();
    } else {
      toast.error(state.message);
    }
  }, [state, onSuccess]);
}
