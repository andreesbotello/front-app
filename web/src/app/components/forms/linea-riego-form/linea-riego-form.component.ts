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
import { LineaRiegoModel } from '../../../models/linea-riego.model';
import { ActivatedRoute, Router } from '@angular/router';

type ViewMode = 'view' | 'edit' | 'add';

@Component({
  selector: 'app-linea-riego-form',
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
  templateUrl: './linea-riego-form.component.html',
  styleUrl: './linea-riego-form.component.scss'
})
export class LineaRiegoFormComponent implements OnInit {
  allLineas: LineaRiegoModel[] = [];
  selectedLinea: LineaRiegoModel | null = null;
  viewMode: ViewMode = 'view';
  responseMessage = '';
  requestMessage = '';
  private isFirstLoad = true;

  id            = new FormControl({ value: '', disabled: true });
  material      = new FormControl({ value: '', disabled: true });
  estado        = new FormControl({ value: '', disabled: true });
  diametro_pulg = new FormControl({ value: '', disabled: true });
  longitud_m    = new FormControl({ value: '', disabled: true });
  geom          = new FormControl({ value: '', disabled: true });

  controlsGroup = new FormGroup({
    id:            this.id,
    material:      this.material,
    estado:        this.estado,
    diametro_pulg: this.diametro_pulg,
    longitud_m:    this.longitud_m,
    geom:          this.geom,
  });

  constructor(
    private apiService: ApiService,
    private activatedRoute: ActivatedRoute,
    private router: Router,
    private dialog: MatDialog
  ) { }

  ngOnInit(): void {
    this.loadAllLineas();
    this.activatedRoute.queryParamMap.subscribe(params => {
      const geom = params.get('geom');
      const id = params.get('id');

      if (geom) {
        this.onAddNew();
        this.geom.setValue(geom);
      } else if (id) {
        setTimeout(() => {
          this.onSelectLinea({ id: Number(id) } as any);
        }, 300);
      }
    });
  }

  loadAllLineas(silent = false) {
    if (silent) {
      this.apiService.get('crop/lineasriego_view/selectall/').subscribe({
        next: response => {
          this.allLineas = response.data as LineaRiegoModel[];
        }
      });
    } else {
      this.requestMessage = 'GET ' + this.apiService.settingsService.API_URL + 'crop/lineasriego_view/selectall/';
      this.responseMessage = '';
      this.apiService.get('crop/lineasriego_view/selectall/').subscribe({
        next: response => {
          this.allLineas = response.data as LineaRiegoModel[];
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

  onSelectLinea(linea: LineaRiegoModel, modeAfterLoad: ViewMode = 'view') {
    this.selectedLinea = linea;
    this.viewMode = 'view';
    this.clearForm();

    const url = 'GET ' + this.apiService.settingsService.API_URL + 'crop/lineasriego_view/selectone/' + linea.id + '/';
    this.requestMessage = url;
    this.responseMessage = '';

    this.apiService.get('crop/lineasriego_view/selectone/' + linea.id + '/').subscribe({
      next: (response: ServerAnswerModel) => {
        this.responseMessage = JSON.stringify(response, null, 2);
        const selectedLinea = this.getLineaFromSelectOne(response);
        if (selectedLinea && this.selectedLinea?.id === linea.id) {
          this.selectedLinea = selectedLinea;
          this.setDataInForm(selectedLinea);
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
    this.material.enable();
    this.estado.enable();
    this.diametro_pulg.enable();
    this.geom.enable();
    this.id.disable();
    this.longitud_m.disable();
  }

  onDelete() {
    if (!this.selectedLinea) return;

    const dialogRef = this.dialog.open(DeleteConfirmDialogComponent, {
      width: '400px',
      data: {
        id: this.selectedLinea.id,
        material: this.selectedLinea.material
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result === true) {
        this.executeDelete();
      }
    });
  }

  executeDelete() {
    if (!this.selectedLinea) return;

    const url = 'POST ' + this.apiService.settingsService.API_URL + 'crop/lineasriego_view/delete/' + this.selectedLinea.id + '/';
    const body = JSON.stringify({});
    this.requestMessage = url + '\nBody: ' + body;
    this.responseMessage = '';

    this.apiService.post('crop/lineasriego_view/delete/' + this.selectedLinea.id + '/', {}).subscribe({
      next: (response: ServerAnswerModel) => {
        this.responseMessage = JSON.stringify(response, null, 2);
        if (response.ok) {
          this.clearForm();
          this.selectedLinea = null;
          this.loadAllLineas(true);
        }
      },
      error: err => {
        this.responseMessage = JSON.stringify(err, null, 2);
      }
    });
  }

  onAddNew() {
    this.selectedLinea = null;
    this.viewMode = 'add';
    this.clearForm();
    this.enableFields(true);
    this.material.enable();
    this.estado.enable();
    this.diametro_pulg.enable();
    this.geom.enable();
    this.id.disable();
    this.longitud_m.disable();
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
    this.selectedLinea = null;
    this.viewMode = 'view';
    this.enableFields(false);
  }

  executeInsert() {
    const data = {
      material: this.material.value,
      estado: this.estado.value,
      diametro_pulg: this.diametro_pulg.value,
      geom: this.geom.value
    };

    const url = 'POST ' + this.apiService.settingsService.API_URL + 'crop/lineasriego_view/insert/';
    this.requestMessage = url + '\nBody: ' + JSON.stringify(data, null, 2);
    this.responseMessage = '';

    this.apiService.post('crop/lineasriego_view/insert/', data).subscribe({
      next: (response: ServerAnswerModel) => {
        this.responseMessage = JSON.stringify(response, null, 2);
        if (response.ok) {
          this.onClear();
          this.loadAllLineas(true);
        }
      },
      error: err => {
        this.responseMessage = JSON.stringify(err, null, 2);
      }
    });
  }

  executeUpdate() {
    if (!this.selectedLinea) return;

    const data = {
      material: this.material.value,
      estado: this.estado.value,
      diametro_pulg: this.diametro_pulg.value,
      geom: this.geom.value
    };

    const url = 'POST ' + this.apiService.settingsService.API_URL + 'crop/lineasriego_view/update/' + this.selectedLinea.id + '/';
    this.requestMessage = url + '\nBody: ' + JSON.stringify(data, null, 2);
    this.responseMessage = '';

    this.apiService.post('crop/lineasriego_view/update/' + this.selectedLinea.id + '/', data).subscribe({
      next: (response: ServerAnswerModel) => {
        this.responseMessage = JSON.stringify(response, null, 2);
        if (response.ok) {
          this.viewMode = 'view';
          this.enableFields(false);
          this.loadAllLineas(true);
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
      this.material.enable();
      this.estado.enable();
      this.geom.enable();
    } else {
      this.material.disable();
      this.estado.disable();
      this.geom.disable();
    }
    this.id.disable();
    this.diametro_pulg.disable();
    this.longitud_m.disable();
  }

  setDataInForm(data: LineaRiegoModel) {
    this.id.setValue(data.id ? data.id.toString() : '');
    this.material.setValue(data.material);
    this.estado.setValue(data.estado);
    this.diametro_pulg.setValue(data.diametro_pulg !== null && data.diametro_pulg !== undefined ? data.diametro_pulg.toString() : '');
    this.longitud_m.setValue(data.longitud_m !== null && data.longitud_m !== undefined ? data.longitud_m.toString() : '');
    this.geom.setValue(data.geom);
  }

  private getLineaFromSelectOne(response: ServerAnswerModel): LineaRiegoModel | null {
    if (!response.ok || !Array.isArray(response.data) || response.data.length === 0) {
      return null;
    }

    return response.data[0] as LineaRiegoModel;
  }

  viewOnMap(linea: LineaRiegoModel) {
    this.router.navigate(['/map'], { 
      queryParams: { 
        geom: linea.geom,
        layer: 'linea',
        id: linea.id,
        prop1: linea.material,
        prop2: linea.estado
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
      <p>Are you sure you want to delete irrigation line {{data.id}} - {{data.material}}?</p>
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
    @Inject(MAT_DIALOG_DATA) public data: { id: number, material: string }
  ) {}
}