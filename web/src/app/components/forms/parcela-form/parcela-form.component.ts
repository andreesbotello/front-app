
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
import { FormControl, FormGroup, Validators } from '@angular/forms';

import { ApiService } from '../../../services/api.service';
import { ServerAnswerModel } from '../../../models/server-answer.model';
import { ParcelaModel } from '../../../models/parcela.model';
import { ActivatedRoute, Router } from '@angular/router';

type ViewMode = 'view' | 'edit' | 'add';

@Component({
  selector: 'app-parcela-form',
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
  templateUrl: './parcela-form.component.html',
  styleUrl: './parcela-form.component.scss'
})
export class ParcelaFormComponent implements OnInit {
  allParcelas: ParcelaModel[] = [];
  selectedParcela: ParcelaModel | null = null;
  viewMode: ViewMode = 'view';
  responseMessage = '';
  requestMessage = '';
  private isFirstLoad = true;

  id = new FormControl({ value: '', disabled: true });
  dueno = new FormControl({ value: '', disabled: true });
  area = new FormControl({ value: '', disabled: true });
  perimetro = new FormControl({ value: '', disabled: true });
  cultivo = new FormControl({ value: '', disabled: true });
  fecha_siembra = new FormControl({ value: '', disabled: true });
  geom = new FormControl({ value: '', disabled: true });

  controlsGroup = new FormGroup({
    id: this.id,
    dueno: this.dueno,
    area: this.area,
    perimetro: this.perimetro,
    cultivo: this.cultivo,
    fecha_siembra: this.fecha_siembra,
    geom: this.geom,
  });

  constructor(
    private apiService: ApiService,
    private activatedRoute: ActivatedRoute,
    private router: Router,
    private dialog: MatDialog
  ) { }

  ngOnInit(): void {
    this.loadAllParcelas();
    this.activatedRoute.queryParamMap.subscribe(params => {
      const geom = params.get('geom');
      const id = params.get('id');
      
      if (geom) {
        // Activar el modo añadir y habilitar los campos
        this.onAddNew();
        this.geom.setValue(geom);
      } else if (id) {
        // Seleccionar elemento de la lista al cargar si viene del mapa
        setTimeout(() => {
          this.onSelectParcela({ id: Number(id) } as any);
        }, 300);
      }
    });
  }

  loadAllParcelas(silent = false) {
    if (silent) {
      this.apiService.get('crop/parcelas_view/selectall/').subscribe({
        next: response => {
          this.allParcelas = response.data as ParcelaModel[];
        }
      });
    } else {
      this.requestMessage = 'GET ' + this.apiService.settingsService.API_URL + 'crop/parcelas_view/selectall/';
      this.responseMessage = '';
      this.apiService.get('crop/parcelas_view/selectall/').subscribe({
        next: response => {
          this.allParcelas = response.data as ParcelaModel[];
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

  setResponseMessage(msg: string) {
    this.responseMessage = msg;
  }

  onSelectParcela(parcela: ParcelaModel, modeAfterLoad: ViewMode = 'view') {
    this.selectedParcela = parcela;
    this.viewMode = 'view';
    this.clearForm();

    const url = 'GET ' + this.apiService.settingsService.API_URL + 'crop/parcelas_view/selectone/' + parcela.id + '/';
    this.requestMessage = url;
    this.responseMessage = '';

    this.apiService.get('crop/parcelas_view/selectone/' + parcela.id + '/').subscribe({
      next: (response: ServerAnswerModel) => {
        this.responseMessage = JSON.stringify(response, null, 2);
        const selectedParcela = this.getParcelaFromSelectOne(response);
        if (selectedParcela && this.selectedParcela?.id === parcela.id) {
          this.selectedParcela = selectedParcela;
          this.setDataInForm(selectedParcela);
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
    this.id.disable();
    this.dueno.enable();
    this.cultivo.enable();
    this.fecha_siembra.enable();
    this.geom.enable();
    this.area.disable();
    this.perimetro.disable();
  }

  onDelete() {
    if (!this.selectedParcela) return;

    const dialogRef = this.dialog.open(DeleteConfirmDialogComponent, {
      width: '400px',
      data: {
        id: this.selectedParcela.id,
        dueno: this.selectedParcela.dueno
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result === true) {
        this.executeDelete();
      }
    });
  }

  executeDelete() {
    if (!this.selectedParcela) return;

    const url = 'POST ' + this.apiService.settingsService.API_URL + 'crop/parcelas_view/delete/' + this.selectedParcela.id + '/';
    const body = JSON.stringify({});
    this.requestMessage = url + '\nBody: ' + body;
    this.responseMessage = '';

    this.apiService.post('crop/parcelas_view/delete/' + this.selectedParcela.id + '/', {}).subscribe({
      next: (response: ServerAnswerModel) => {
        this.responseMessage = JSON.stringify(response, null, 2);
        if (response.ok) {
          this.clearForm();
          this.selectedParcela = null;
          this.loadAllParcelas(true);
        }
      },
      error: err => {
        this.responseMessage = JSON.stringify(err, null, 2);
      }
    });
  }

  onAddNew() {
    this.selectedParcela = null;
    this.viewMode = 'add';
    this.clearForm();
    this.enableFields(true);
    this.dueno.enable();
    this.cultivo.enable();
    this.fecha_siembra.enable();
    this.geom.enable();
    this.id.disable();
    this.area.disable();
    this.perimetro.disable();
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
    this.selectedParcela = null;
    this.viewMode = 'view';
    this.enableFields(false);
  }

  executeInsert() {
    const data = {
      dueno: this.dueno.value,
      cultivo: this.cultivo.value,
      fecha_siembra: this.formatDateForSave(this.fecha_siembra.value),
      geom: this.geom.value
    };

    const url = 'POST ' + this.apiService.settingsService.API_URL + 'crop/parcelas_view/insert/';
    this.requestMessage = url + '\nBody: ' + JSON.stringify(data, null, 2);
    this.responseMessage = '';

    this.apiService.post('crop/parcelas_view/insert/', data).subscribe({
      next: (response: ServerAnswerModel) => {
        this.responseMessage = JSON.stringify(response, null, 2);
        if (response.ok) {
          this.onClear();
          this.loadAllParcelas(true);
        }
      },
      error: err => {
        this.responseMessage = JSON.stringify(err, null, 2);
      }
    });
  }

  executeUpdate() {
    if (!this.selectedParcela) return;

    const data = {
      dueno: this.dueno.value,
      cultivo: this.cultivo.value,
      fecha_siembra: this.formatDateForSave(this.fecha_siembra.value),
      geom: this.geom.value
    };

    const url = 'POST ' + this.apiService.settingsService.API_URL + 'crop/parcelas_view/update/' + this.selectedParcela.id + '/';
    this.requestMessage = url + '\nBody: ' + JSON.stringify(data, null, 2);
    this.responseMessage = '';

    this.apiService.post('crop/parcelas_view/update/' + this.selectedParcela.id + '/', data).subscribe({
      next: (response: ServerAnswerModel) => {
        this.responseMessage = JSON.stringify(response, null, 2);
        if (response.ok) {
          this.viewMode = 'view';
          this.enableFields(false);
          this.loadAllParcelas(true);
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
      this.dueno.enable();
      this.cultivo.enable();
      this.fecha_siembra.enable();
      this.geom.enable();
    } else {
      this.dueno.disable();
      this.cultivo.disable();
      this.fecha_siembra.disable();
      this.geom.disable();
    }
    this.id.disable();
    this.area.disable();
    this.perimetro.disable();
  }

  setDataInForm(data: ParcelaModel) {
    this.id.setValue(data.id ? data.id.toString() : '');
    this.dueno.setValue(data.dueno);
    this.area.setValue(data.area !== null && data.area !== undefined ? data.area.toString() : '');
    this.perimetro.setValue(data.perimetro !== null && data.perimetro !== undefined ? data.perimetro.toString() : '');
    this.cultivo.setValue(data.cultivo);
    this.fecha_siembra.setValue(this.formatDateForDisplay(data.fecha_siembra) || '');
    this.geom.setValue(data.geom);
  }

  private getParcelaFromSelectOne(response: ServerAnswerModel): ParcelaModel | null {
    if (!response.ok || !Array.isArray(response.data) || response.data.length === 0) {
      return null;
    }

    return response.data[0] as ParcelaModel;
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

  formatDateForSave(userDate: string | null): string {
    if (!userDate) return '';
    const date = new Date(userDate);
    if (isNaN(date.getTime())) return userDate + 'T00:00:00Z';
    return date.toISOString();
  }

  viewOnMap(parcela: ParcelaModel) {
    this.router.navigate(['/map'], { 
      queryParams: { 
        geom: parcela.geom,
        layer: 'parcel',
        id: parcela.id,
        prop1: parcela.dueno,
        prop2: parcela.cultivo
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
      <p>Are you sure you want to delete parcel {{data.id}} - {{data.dueno}}?</p>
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
    @Inject(MAT_DIALOG_DATA) public data: { id: number, dueno: string }
  ) { }
}
