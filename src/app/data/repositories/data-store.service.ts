import { Injectable } from '@angular/core';

/**
 * A persistência de negócio passou para a API.
 * Este serviço permanece apenas para não quebrar referências antigas e não grava mais dados em localStorage.
 */
@Injectable({ providedIn: 'root' })
export class DataStoreService {}
