import { Component, OnInit, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { MatInputModule } from '@angular/material/input';
import { MatTooltip } from '@angular/material/tooltip';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { FormControl, FormGroup } from '@angular/forms';

import { ApiService } from '../../../services/api.service';
import { ServerAnswerModel } from '../../../models/server-answer.model';
import { PlantaModel } from '../../../models/planta.model';
import { ActivatedRoute, Router } from '@angular/router';

type ViewMode = 'view' | 'edit' | 'add';

@Component({
  selector: 'app-planta-form',
  standalone: true,
  imports: [
    CommonModule,
    MatInputModule,
    ReactiveFormsModule,
    FormsModule,
    MatTooltip,
    MatButtonModule,
    MatCardModule,
    MatSelectModule,
    MatIconModule,
    MatDialogModule
  ],
  templateUrl: './planta-form.component.html',
  styleUrl: './planta-form.component.scss'
})
export class PlantaFormComponent implements OnInit {
  allPlantas: PlantaModel[] = [];
  selectedPlanta: PlantaModel | null = null;
  viewMode: ViewMode = 'view';
  responseMessage = '';
  requestMessage = '';
  private isFirstLoad = true;

  id = new FormControl({ value: '', disabled: true });
  variedad = new FormControl({ value: '', disabled: true });
  estado_salud = new FormControl({ value: '', disabled: true });
  fecha_cosecha_est = new FormControl({ value: '', disabled: true });
  geom = new FormControl({ value: '', disabled: true });

  controlsGroup = new FormGroup({
    id: this.id,
    variedad: this.variedad,
    estado_salud: this.estado_salud,
    fecha_cosecha_est: this.fecha_cosecha_est,
    geom: this.geom,
  });

  constructor(
    private apiService: ApiService,
    private activatedRoute: ActivatedRoute,
    private router: Router,
    private dialog: MatDialog
  ) { }

  ngOnInit(): void {
    this.loadAllPlantas();
    this.activatedRoute.queryParamMap.subscribe(params => {
      const geom = params.get('geom');
      const id = params.get('id');

      if (geom) {
        // Activar el modo añadir y habilitar los campos
        this.onAddNew();
        this.geom.setValue(geom);
      } else if (id) {
        setTimeout(() => {
          this.onSelectPlanta({ id: Number(id) } as any);
        }, 300);
      }
    });
  }

  loadAllPlantas(silent = false) {
    if (silent) {
      this.apiService.get('crop/plantas_view/selectall/').subscribe({
        next: response => {
          this.allPlantas = response.data as PlantaModel[];
        }
      });
    } else {
      this.requestMessage = 'GET ' + this.apiService.settingsService.API_URL + 'crop/plantas_view/selectall/';
      this.responseMessage = '';
      this.apiService.get('crop/plantas_view/selectall/').subscribe({
        next: response => {
          this.allPlantas = response.data as PlantaModel[];
          this.responseMessage = JSON.stringify(response, null, 2);
          this.isFirstLoad = false;
        },
        error: err => {
          console.log(err);
          this.responseMessage = JSON.stringify(err, null, 2);
        }
      });
    }
  }

  onSelectPlanta(planta: PlantaModel, modeAfterLoad: ViewMode = 'view') {
    this.selectedPlanta = planta;
    this.viewMode = 'view';
    this.clearForm();

    const url = 'GET ' + this.apiService.settingsService.API_URL + 'crop/plantas_view/selectone/' + planta.id + '/';
    this.requestMessage = url;
    this.responseMessage = '';

    this.apiService.get('crop/plantas_view/selectone/' + planta.id + '/').subscribe({
      next: (response: ServerAnswerModel) => {
        this.responseMessage = JSON.stringify(response, null, 2);
        const selectedPlanta = this.getPlantaFromSelectOne(response);
        if (selectedPlanta && this.selectedPlanta?.id === planta.id) {
          this.selectedPlanta = selectedPlanta;
          this.setDataInForm(selectedPlanta);
          if (modeAfterLoad === 'edit') {
            this.onEdit();
          }
        }
      },
      error: err => {
        this.responseMessage = JSON.stringify(err, null, 2);
      }
    });
  }

  onEdit() {
    this.viewMode = 'edit';
    this.enableFields(true);
    this.variedad.enable();
    this.estado_salud.enable();
    this.fecha_cosecha_est.enable();
    this.geom.enable();
    this.id.disable();
  }

  onDelete() {
    if (!this.selectedPlanta) return;

    const dialogRef = this.dialog.open(DeleteConfirmDialogComponent, {
      width: '400px',
      data: {
        id: this.selectedPlanta.id,
        variedad: this.selectedPlanta.variedad
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result === true) {
        this.executeDelete();
      }
    });
  }

  executeDelete() {
    if (!this.selectedPlanta) return;

    const url = 'POST ' + this.apiService.settingsService.API_URL + 'crop/plantas_view/delete/' + this.selectedPlanta.id + '/';
    const body = JSON.stringify({});
    this.requestMessage = url + '\nBody: ' + body;
    this.responseMessage = '';

    this.apiService.post('crop/plantas_view/delete/' + this.selectedPlanta.id + '/', {}).subscribe({
      next: (response: ServerAnswerModel) => {
        this.responseMessage = JSON.stringify(response, null, 2);
        if (response.ok) {
          this.clearForm();
          this.selectedPlanta = null;
          this.loadAllPlantas(true);
        }
      },
      error: err => {
        this.responseMessage = JSON.stringify(err, null, 2);
      }
    });
  }

  onAddNew() {
    this.selectedPlanta = null;
    this.viewMode = 'add';
    this.clearForm();
    this.enableFields(true);
    this.variedad.enable();
    this.estado_salud.enable();
    this.fecha_cosecha_est.enable();
    this.geom.enable();
    this.id.disable();
  }

  onConfirm() {
    if (this.viewMode === 'edit') {
      this.executeUpdate();
    } else if (this.viewMode === 'add') {
      this.executeInsert();
    }
  }

  onClear() {
    this.clearForm();
    this.selectedPlanta = null;
    this.viewMode = 'view';
    this.enableFields(false);
  }

  executeInsert() {
    const data = {
      variedad: this.variedad.value,
      estado_salud: this.estado_salud.value,
      fecha_cosecha_est: this.fecha_cosecha_est.value,
      geom: this.geom.value
    };

    const url = 'POST ' + this.apiService.settingsService.API_URL + 'crop/plantas_view/insert/';
    this.requestMessage = url + '\nBody: ' + JSON.stringify(data, null, 2);
    this.responseMessage = '';

    this.apiService.post('crop/plantas_view/insert/', data).subscribe({
      next: (response: ServerAnswerModel) => {
        this.responseMessage = JSON.stringify(response, null, 2);
        if (response.ok) {
          this.onClear();
          this.loadAllPlantas(true);
        }
      },
      error: err => {
        this.responseMessage = JSON.stringify(err, null, 2);
      }
    });
  }

  executeUpdate() {
    if (!this.selectedPlanta) return;

    const data = {
      variedad: this.variedad.value,
      estado_salud: this.estado_salud.value,
      fecha_cosecha_est: this.fecha_cosecha_est.value,
      geom: this.geom.value
    };

    const url = 'POST ' + this.apiService.settingsService.API_URL + 'crop/plantas_view/update/' + this.selectedPlanta.id + '/';
    this.requestMessage = url + '\nBody: ' + JSON.stringify(data, null, 2);
    this.responseMessage = '';

    this.apiService.post('crop/plantas_view/update/' + this.selectedPlanta.id + '/', data).subscribe({
      next: (response: ServerAnswerModel) => {
        this.responseMessage = JSON.stringify(response, null, 2);
        if (response.ok) {
          this.viewMode = 'view';
          this.enableFields(false);
          this.loadAllPlantas(true);
        }
      },
      error: err => {
        this.responseMessage = JSON.stringify(err, null, 2);
      }
    });
  }

  clearForm() {
    this.controlsGroup.reset();
    this.enableFields(false);
  }

  enableFields(enabled: boolean) {
    if (enabled) {
      this.variedad.enable();
      this.estado_salud.enable();
      this.fecha_cosecha_est.enable();
      this.geom.enable();
    } else {
      this.variedad.disable();
      this.estado_salud.disable();
      this.fecha_cosecha_est.disable();
      this.geom.disable();
    }
    this.id.disable();
  }

  setDataInForm(data: PlantaModel) {
    this.id.setValue(data.id.toString());
    this.variedad.setValue(data.variedad);
    this.estado_salud.setValue(data.estado_salud);
    this.fecha_cosecha_est.setValue(this.formatDateForDisplay(data.fecha_cosecha_est) || '');
    this.geom.setValue(data.geom);
  }

  private getPlantaFromSelectOne(response: ServerAnswerModel): PlantaModel | null {
    if (!response.ok || !Array.isArray(response.data) || response.data.length === 0) {
      return null;
    }

    return response.data[0] as PlantaModel;
  }

  formatDateForDisplay(isoDate: string | null): string {
    if (!isoDate) return '';
    const date = new Date(isoDate);
    if (isNaN(date.getTime())) return isoDate;
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  }

  viewOnMap(planta: PlantaModel) {
    this.router.navigate(['/map'], {
      queryParams: {
        geom: planta.geom,
        layer: 'planta',
        id: planta.id,
        prop1: planta.variedad,
        prop2: planta.estado_salud
      }
    });
  }

}

@Component({
  selector: 'app-delete-confirm-dialog',
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatDialogModule],
  template: `
    <h2 mat-dialog-title>Confirm Delete</h2>
    <mat-dialog-content>
      <p>Are you sure you want to delete plant {{data.id}} - {{data.variedad}}?</p>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancel</button>
      <button mat-raised-button color="warn" [mat-dialog-close]="true">Delete</button>
    </mat-dialog-actions>
  `
})
export class DeleteConfirmDialogComponent {
  constructor(
    public dialogRef: MatDialogRef<DeleteConfirmDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { id: number, variedad: string }
  ) { }
}