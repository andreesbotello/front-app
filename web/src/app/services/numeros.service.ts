import { Injectable } from '@angular/core';
import { NumeroModel } from '../models/numero.model';

@Injectable({
  providedIn: 'root'
})
export class NumerosService {
  private readonly storageKey = 'test-numeros';

  getNumeros(): NumeroModel {
    const storedValue = localStorage.getItem(this.storageKey);

    if (!storedValue) {
      return { numero1: 0, numero2: 0 };
    }

    try {
      const parsedValue = JSON.parse(storedValue) as Partial<NumeroModel>;

      return {
        numero1: Number(parsedValue.numero1 ?? 0),
        numero2: Number(parsedValue.numero2 ?? 0),
      };
    } catch {
      return { numero1: 0, numero2: 0 };
    }
  }

  saveNumeros(numeros: NumeroModel): void {
    localStorage.setItem(this.storageKey, JSON.stringify(numeros));
  }
}
