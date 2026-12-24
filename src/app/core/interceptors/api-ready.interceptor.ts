import { HttpInterceptorFn } from '@angular/common/http';

/**
 * Interceptor reservado para a futura API ASP.NET Core 10.
 * Nesta etapa a aplicação não realiza chamadas HTTP; o ponto de extensão
 * permanece disponível para autenticação e tratamento centralizado de erros.
 */
export const apiReadyInterceptor: HttpInterceptorFn = (req, next) => next(req);
