import { HttpErrorResponse } from '@angular/common/http';

export function mensagemErro(error: unknown, fallback = 'Não foi possível concluir a operação.'): string {
  if (error instanceof HttpErrorResponse) {
    return mensagemDoCorpo(error.error) ?? (error.status === 0 ? 'Não foi possível conectar à API.' : fallback);
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

export function mensagemDoCorpo(body: unknown): string | null {
  if (!body) {
    return null;
  }
  if (typeof body === 'string' && body.trim()) {
    return body;
  }
  if (Array.isArray(body)) {
    const textos = body.map((item) => String(item)).filter(Boolean);
    return textos.length ? textos.join(' ') : null;
  }
  if (typeof body === 'object') {
    const registro = body as { message?: unknown; title?: unknown; errors?: unknown };
    if (typeof registro.message === 'string' && registro.message.trim()) {
      return registro.message;
    }
    if (registro.errors && typeof registro.errors === 'object') {
      const textos = Object.values(registro.errors as Record<string, unknown>)
        .flatMap((item) => (Array.isArray(item) ? item : [item]))
        .map((item) => String(item))
        .filter(Boolean);
      if (textos.length) {
        return textos.join(' ');
      }
    }
    if (typeof registro.title === 'string' && registro.title.trim()) {
      return registro.title;
    }
  }
  return null;
}
