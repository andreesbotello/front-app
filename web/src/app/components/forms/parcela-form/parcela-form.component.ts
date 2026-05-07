
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { MatInputModule } from '@angular/material/input';
import { MatTooltip } from '@angular/material/tooltip';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { FormControl, FormGroup, Validators } from '@angular/forms';

import { ApiService } from '../../../services/api.service';
import { ServerAnswerModel } from '../../../models/server-answer.model';
import { ParcelaModel } from '../../../models/parcela.model';
import { ActivatedRoute, Router } from '@angular/router';

@Component({
  selector: 'app-parcela-form',
  standalone: true,
  imports: [CommonModule, MatInputModule, ReactiveFormsModule, MatTooltip, MatButtonModule, MatCardModule],
  templateUrl: './parcela-form.component.html',
  styleUrl: './parcela-form.component.scss'
})
export class ParcelaFormComponent implements OnInit {
  geomInUrl = false;
  l: ParcelaModel[] = [];
  serverMessage = '';

  id          = new FormControl('');
  dueno       = new FormControl('');
  area        = new FormControl('');
  perimetro   = new FormControl('');
  cultivo     = new FormControl('');
  fecha_siembra = new FormControl('');
  geom        = new FormControl('', [Validators.required, Validators.minLength(10)]);

  controlsGroup = new FormGroup({
    id:            this.id,
    dueno:         this.dueno,
    area:          this.area,
    perimetro:     this.perimetro,
    cultivo:       this.cultivo,
    fecha_siembra: this.fecha_siembra,
    geom:          this.geom,
  });

  constructor(private apiService: ApiService, private activatedRoute: ActivatedRoute, public router: Router) {}

  ngOnInit(): void {
    this.activatedRoute.queryParamMap.subscribe(params => {
      const geom = params.get('geom');
      if (geom) {
        this.geom.setValue(geom);
        this.geomInUrl = true;
      }
    });
  }

  insert() {
    this.serverMessage = '';
    this.apiService.post('crop/parcelas_view/insert/', this.controlsGroup.value).subscribe({
      next: (response: ServerAnswerModel) => { console.log(response); this.selectAll(); },
      error: err => { console.log(err); }
    });
  }

  select() {
    this.serverMessage = '';
    if (!this.id.value) { this.serverMessage = 'Put an id'; return; }
    this.apiService.get('crop/parcelas_view/selectone/' + this.id.value + '/').subscribe({
      next: (response: ServerAnswerModel) => {
        if (response.ok) { this.setDataInForm(response.data[0] as ParcelaModel); this.clearList(); }
        this.serverMessage = response.message;
      },
      error: err => { console.log(err); }
    });
  }

  selectAll() {
    this.serverMessage = '';
    this.apiService.get('crop/parcelas_view/selectall/').subscribe({
      next: response => { this.l = response.data as ParcelaModel[]; this.serverMessage = response.message; },
      error: err => { console.log(err); }
    });
  }

  deleteRow() {
    this.serverMessage = '';
    if (!this.id.value) { this.serverMessage = 'Put an id'; return; }
    this.apiService.post('crop/parcelas_view/delete/' + this.id.value + '/').subscribe({
      next: (response: ServerAnswerModel) => {
        if (response.ok) { this.clearForm(); this.selectAll(); }
        this.serverMessage = response.message;
      },
      error: err => { console.log(err); }
    });
  }

  update() {
    this.serverMessage = '';
    if (!this.id.value) { this.serverMessage = 'Put an id'; return; }
    this.apiService.post('crop/parcelas_view/update/' + this.id.value + '/', this.controlsGroup.value).subscribe({
      next: (response: ServerAnswerModel) => {
        if (response.ok) { this.selectAll(); }
        this.serverMessage = response.message;
      },
      error: err => { console.log(err); }
    });
  }

  clearForm() { this.controlsGroup.reset(); }
  clearList() { this.l = []; }

  setDataInForm(data: ParcelaModel) {
    this.id.setValue(data.id.toString());
    this.dueno.setValue(data.dueno);
    this.area.setValue(data.area.toString());
    this.perimetro.setValue(data.perimetro.toString());
    this.cultivo.setValue(data.cultivo);
    this.fecha_siembra.setValue(data.fecha_siembra);
    this.geom.setValue(data.geom);
  }

  useGeomInUrl() {
    this.activatedRoute.queryParamMap.subscribe(params => {
      this.geom.setValue(params.get('geom'));
    });
  }
}
