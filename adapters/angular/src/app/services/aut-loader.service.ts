import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { forkJoin, Observable } from 'rxjs';
import { map } from 'rxjs/operators';

// ─────────────────────────────────────────────
// aut-loader.service.ts
// Loads aut.json and i18n.json via Angular's
// HttpClient and returns them together.
//
// Equivalent to the fetch() calls in React's
// index.jsx — just Angular's HTTP idiom.
// ─────────────────────────────────────────────

export interface AUTBundle {
  aut:  any;
  i18n: any;
}

@Injectable({ providedIn: 'root' })
export class AUTLoaderService {

  constructor(private http: HttpClient) {}

  // Load both AUT and i18n in parallel
  // Returns an observable that emits once both are loaded
  load(): Observable<AUTBundle> {
    return forkJoin({
      aut:  this.http.get<any>('/aut.json'),
      i18n: this.http.get<any>('/i18n.json'),
    }).pipe(
      map(({ aut, i18n }) => ({ aut, i18n }))
    );
  }
}
