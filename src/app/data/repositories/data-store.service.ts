import { Injectable } from '@angular/core';
import { AppDatabase } from '../../shared/models/models';
import { clone } from '../../shared/utils/format';
import { createSeedDatabase, SEED_VERSION } from '../mocks/seed';

const STORAGE_KEY = 'meucaixa.db.v1';

@Injectable({ providedIn: 'root' })
export class DataStoreService {
  private db: AppDatabase = this.loadOrSeed();

  snapshot(): AppDatabase {
    return clone(this.db);
  }

  mutate(mutator: (db: AppDatabase) => void): AppDatabase {
    mutator(this.db);
    this.persist();
    return this.snapshot();
  }

  restoreSeed(): AppDatabase {
    this.db = createSeedDatabase();
    this.persist();
    return this.snapshot();
  }

  private loadOrSeed(): AppDatabase {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AppDatabase;
        if (parsed?.version === SEED_VERSION && Array.isArray(parsed.clientes)) {
          return parsed;
        }
      }
    } catch {
      // Recarrega a massa original se o armazenamento estiver inválido.
    }
    const seed = createSeedDatabase();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
    return seed;
  }

  private persist(): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.db));
  }
}
