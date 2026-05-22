import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NumerosService } from '../../services/numeros.service';
import { NumeroModel } from '../../models/numero.model';

@Component({
  selector: 'app-test',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './test.component.html'
})
export class TestComponent implements OnInit {
  numeros: NumeroModel = {
    numero1: 0,
    numero2: 0,
  };

  resultado = 0;

  constructor(private numerosService: NumerosService) {}

  ngOnInit(): void {
    this.numeros = this.numerosService.getNumeros();
  }

  sumar(): void {
    this.guardarNumeros();
    this.resultado = this.numeros.numero1 + this.numeros.numero2;
  }

  restar(): void {
    this.guardarNumeros();
    this.resultado = this.numeros.numero1 - this.numeros.numero2;
  }

  guardarNumeros(): void {
    this.numerosService.saveNumeros(this.numeros);
  }
}
