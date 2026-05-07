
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
import { PlantaModel } from '../../../models/planta.model';
import { ActivatedRoute, Router } from '@angular/router';

@Component({
  selector: 'app-planta-form',
  standalone: true,
  imports: [CommonModule, MatInputModule, ReactiveFormsModule, MatTooltip, MatButtonModule, MatCardModule],
  templateUrl: './planta-form.component.html',
  styleUrl: './planta-form.component.scss'
})
export class PlantaFormComponent implements OnInit {
  geomInUrl = false;
  l: PlantaModel[] = [];
  serverMessage = '';

  id               = new FormControl('');
  variedad         = new FormControl('');
  estado_salud     = new FormControl('');
  fecha_cosecha_est = new FormControl('');
  geom             = new FormControl('', [Validators.required, Validators.minLength(10)]);

  controlsGroup = new FormGroup({
    id:                this.id,
    variedad:          this.variedad,
    estado_salud:      this.estado_salud,
    fecha_cosecha_est: this.fecha_cosecha_est,
    geom:              this.geom,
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
    this.apiService.post('crop/plantas_view/insert/', this.controlsGroup.value).subscribe({
      next: (response: ServerAnswerModel) => { console.log(response); this.selectAll(); },
      error: err => { console.log(err); }
    });
  }

  select() {
    this.serverMessage = '';
    if (!this.id.value) { this.serverMessage = 'Put an id'; return; }
    this.apiService.get('crop/plantas_view/selectone/' + this.id.value + '/').subscribe({
      next: (response: ServerAnswerModel) => {
        if (response.ok) { this.setDataInForm(response.data[0] as PlantaModel); this.clearList(); }
        this.serverMessage = response.message;
      },
      error: err => { console.log(err); }
    });
  }

  selectAll() {
    this.serverMessage = '';
    this.apiService.get('crop/plantas_view/selectall/').subscribe({
      next: response => { this.l = response.data as PlantaModel[]; this.serverMessage = response.message; },
      error: err => { console.log(err); }
    });
  }

  deleteRow() {
    this.serverMessage = '';
    if (!this.id.value) { this.serverMessage = 'Put an id'; return; }
    this.apiService.post('crop/plantas_view/delete/' + this.id.value + '/').subscribe({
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
    this.apiService.post('crop/plantas_view/update/' + this.id.value + '/', this.controlsGroup.value).subscribe({
      next: (response: ServerAnswerModel) => {
        if (response.ok) { this.selectAll(); }
        this.serverMessage = response.message;
      },
      error: err => { console.log(err); }
    });
  }

  clearForm() { this.controlsGroup.reset(); }
  clearList() { this.l = []; }

  setDataInForm(data: PlantaModel) {
    this.id.setValue(data.id.toString());
    this.variedad.setValue(data.variedad);
    this.estado_salud.setValue(data.estado_salud);
    this.fecha_cosecha_est.setValue(data.fecha_cosecha_est);
    this.geom.setValue(data.geom);
  }

  useGeomInUrl() {
    this.activatedRoute.queryParamMap.subscribe(params => {
      this.geom.setValue(params.get('geom'));
    });
  }
}
