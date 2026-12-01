import { revalidatePath } from 'next/cache';

// Type de estadoForm
export type FormState = { ok: boolean; message: string };

//Type de peticion
type RequestOptions = {
  route: string;
  method: 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  okMessage: string;
  errorMessage: string;
  revalidate: string[];
};

//Helper para msj de error
async function readErrorMessage(
  res: Response,
  defaultMessage: string,
): Promise<string> {
  const body: unknown = await res.json().catch(() => null);

  if (typeof body === 'object' && body !== null) {
    const message = (body as { message?: unknown }).message;

    if (typeof message === 'string') {
      return message;
    } else if (Array.isArray(message)) {
      return message.join(', ');
    }
  }

  return defaultMessage;
}

//Helper para opciones de peticion
export async function apiRequest(options: RequestOptions): Promise<FormState> {
  const { route, method, body, okMessage, errorMessage, revalidate } = options;

  const config: RequestInit = { method };

  if (body !== undefined) {
    config.headers = { 'content-type': 'application/json' };
    config.body = JSON.stringify(body);
  }

  let res: Response;

  try {
    res = await fetch(process.env.API_URL + route, config);
  } catch (error) {
    console.error(error);
    return { ok: false, message: 'Servidor no disponible' };
  }

  if (!res.ok) {
    return { ok: false, message: await readErrorMessage(res, errorMessage) };
  }

  revalidate.forEach((path) => {
    revalidatePath(path);
  });

  return { ok: true, message: okMessage };
}
