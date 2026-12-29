import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { mensagemDoCorpo, mensagemErro } from './api-error';
import { ApiConfigService } from './api-config.service';

export interface JsonResponse<T> {
  codeResponse: number;
  data: T;
  message?: string | null;
}

@Injectable({ providedIn: 'root' })
export class ApiClient {
  constructor(
    private readonly http: HttpClient,
    private readonly config: ApiConfigService,
  ) {}

  get<T>(path: string, query?: Record<string, string | undefined | null>): Promise<T> {
    return this.request<T>('GET', path, undefined, query);
  }

  post<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>('POST', path, body);
  }

  put<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>('PUT', path, body);
  }

  delete<T>(path: string): Promise<T> {
    return this.request<T>('DELETE', path);
  }

  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
    query?: Record<string, string | undefined | null>,
  ): Promise<T> {
    try {
      const resposta = await firstValueFrom(
        this.http.request<JsonResponse<T>>(method, this.url(path), {
          body,
          params: this.params(query),
        }),
      );
      if (!resposta || resposta.codeResponse !== 1) {
        throw new Error(resposta?.message || 'A API recusou a operação.');
      }
      return resposta.data;
    } catch (error) {
      if (error instanceof HttpErrorResponse) {
        throw new Error(mensagemDoCorpo(error.error) ?? mensagemErro(error));
      }
      throw error instanceof Error ? error : new Error(mensagemErro(error));
    }
  }

  private url(path: string): string {
    return `${this.config.apiUrl}${path.startsWith('/') ? path : `/${path}`}`;
  }

  private params(query?: Record<string, string | undefined | null>): HttpParams | undefined {
    if (!query) {
      return undefined;
    }
    let params = new HttpParams();
    for (const [chave, valor] of Object.entries(query)) {
      if (valor !== undefined && valor !== null && valor !== '') {
        params = params.set(chave, valor);
      }
    }
    return params;
  }
}
