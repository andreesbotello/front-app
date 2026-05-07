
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
import { LineaRiegoModel } from '../../../models/linea-riego.model';
import { ActivatedRoute, Router } from '@angular/router';

@Component({
  selector: 'app-linea-riego-form',
  standalone: true,
  imports: [CommonModule, MatInputModule, ReactiveFormsModule, MatTooltip, MatButtonModule, MatCardModule],
  templateUrl: './linea-riego-form.component.html',
  styleUrl: './linea-riego-form.component.scss'
})
export class LineaRiegoFormComponent implements OnInit {
  geomInUrl = false;
  l: LineaRiegoModel[] = [];
  serverMessage = '';

  id            = new FormControl('');
  material      = new FormControl('');
  estado        = new FormControl('');
  diametro_pulg = new FormControl('');
  longitud_m    = new FormControl('');
  geom          = new FormControl('', [Validators.required, Validators.minLength(10)]);

  controlsGroup = new FormGroup({
    id:            this.id,
    material:      this.material,
    estado:        this.estado,
    diametro_pulg: this.diametro_pulg,
    longitud_m:    this.longitud_m,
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
    this.apiService.post('crop/lineas_riego_view/insert/', this.controlsGroup.value).subscribe({
      next: (response: ServerAnswerModel) => { console.log(response); this.selectAll(); },
      error: err => { console.log(err); }
    });
  }

  select() {
    this.serverMessage = '';
    if (!this.id.value) { this.serverMessage = 'Put an id'; return; }
    this.apiService.get('crop/lineas_riego_view/selectone/' + this.id.value + '/').subscribe({
      next: (response: ServerAnswerModel) => {
        if (response.ok) { this.setDataInForm(response.data[0] as LineaRiegoModel); this.clearList(); }
        this.serverMessage = response.message;
      },
      error: err => { console.log(err); }
    });
  }

  selectAll() {
    this.serverMessage = '';
    this.apiService.get('crop/lineas_riego_view/selectall/').subscribe({
      next: response => { this.l = response.data as LineaRiegoModel[]; this.serverMessage = response.message; },
      error: err => { console.log(err); }
    });
  }

  deleteRow() {
    this.serverMessage = '';
    if (!this.id.value) { this.serverMessage = 'Put an id'; return; }
    this.apiService.post('crop/lineas_riego_view/delete/' + this.id.value + '/').subscribe({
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
    this.apiService.post('crop/lineas_riego_view/update/' + this.id.value + '/', this.controlsGroup.value).subscribe({
      next: (response: ServerAnswerModel) => {
        if (response.ok) { this.selectAll(); }
        this.serverMessage = response.message;
      },
      error: err => { console.log(err); }
    });
  }

  clearForm() { this.controlsGroup.reset(); }
  clearList() { this.l = []; }

  setDataInForm(data: LineaRiegoModel) {
    this.id.setValue(data.id.toString());
    this.material.setValue(data.material);
    this.estado.setValue(data.estado);
    this.diametro_pulg.setValue(data.diametro_pulg.toString());
    this.longitud_m.setValue(data.longitud_m.toString());
    this.geom.setValue(data.geom);
  }

  useGeomInUrl() {
    this.activatedRoute.queryParamMap.subscribe(params => {
      this.geom.setValue(params.get('geom'));
    });
  }
}
