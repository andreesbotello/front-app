import { AfterViewInit, Component, OnDestroy, HostListener } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltip } from '@angular/material/tooltip';
import { MapService } from '../../services/map.service';
import { Draw } from 'ol/interaction';
import { DrawEvent } from 'ol/interaction/Draw';
import { WKT } from 'ol/format';
import VectorSource from 'ol/source/Vector';
import { Router } from '@angular/router';
import { EventService } from '../../services/event.service';
import { EventModel } from '../../models/event.model';

@Component({
  selector: 'app-draw-linea-riego',
  standalone: true,
  imports: [MatIconModule, MatTooltip],
  templateUrl: './draw-linea-riego.component.html',
  styleUrl: './draw-linea-riego.component.scss'
})
export class DrawLineaRiegoComponent implements AfterViewInit, OnDestroy {
  drawMode: boolean = false;
  drawInteraction: Draw | undefined;

  constructor(
    public mapService: MapService,
    public router: Router,
    public eventService: EventService
  ) {
    this.eventService.eventActivated$.subscribe((event: EventModel) => {
      if (event.type === 'undoLastPoint' && this.drawMode && this.drawInteraction) {
        this.drawInteraction.removeLastPoint();
      } else if (event.type !== 'drawLineaRiegoActivated' && event.type !== 'undoLastPoint') {
        this.drawMode = false;
        this.disableDrawing();
      }
    });
  }

  ngAfterViewInit(): void {
    this.addDrawInteraction();
    this.disableDrawing();
  }

  toggleDrawMode() {
    this.drawMode = !this.drawMode;
    if (this.drawMode) {
      this.enableDrawing();
      console.log("Drawing Linea Riego mode activated");
    } else {
      this.disableDrawing();
      this.clearVectorLayer();
      console.log("Drawing Linea Riego mode deactivated");
    }
  }

  addDrawInteraction() {
    var source: VectorSource = this.mapService.getLayerByTitle('Draw vector')?.getSource();
    if (source) {
      this.drawInteraction = new Draw({
        source: source,
        type: 'LineString'
      });
      this.drawInteraction.on('drawend', this.manageDrawEnd);
      this.mapService.map!.addInteraction(this.drawInteraction);
    } else {
      console.error("Error: Draw vector layer not found");
    }
  }

  enableDrawing() {
    this.mapService.disableMapInteractions();
    if (this.drawInteraction) {
      this.drawInteraction.setActive(true);
    }
    this.eventService.emitEvent(new EventModel('drawLineaRiegoActivated', {}));
  }

  disableDrawing() {
    if (this.drawInteraction) {
      this.drawInteraction.setActive(false);
    }
  }

  clearVectorLayer() {
    this.mapService.getLayerByTitle('Draw vector')?.getSource().clear();
  }

  manageDrawEnd = (e: DrawEvent) => {
    var feature = e.feature;
    var geometry = feature.getGeometry()?.clone();
    if (geometry) {
      var wktFormat = new WKT();
      var wktRepresentation = wktFormat.writeGeometry(geometry);
      console.log("Parsed Linea Riego Geometry (25830):", wktRepresentation);
      
      this.clearVectorLayer();
      this.disableDrawing();
      this.drawMode = false;
      
      this.router.navigate(['/linea-riego-form'], { queryParams: { geom: wktRepresentation } });
    }
  }

  @HostListener('window:keydown', ['$event'])
  handleKeyDown(event: KeyboardEvent) {
    if (this.drawMode) {
      if (event.key === 'Enter') {
        event.preventDefault();
        if (this.drawInteraction) {
          this.drawInteraction.finishDrawing();
        }
      } else if (event.key === 'Backspace') {
        event.preventDefault();
        if (this.drawInteraction) {
          this.drawInteraction.removeLastPoint();
        }
      }
    }
  }

  ngOnDestroy(): void {
    if (this.drawInteraction) {
      this.mapService.map?.removeInteraction(this.drawInteraction);
    }
  }
}
