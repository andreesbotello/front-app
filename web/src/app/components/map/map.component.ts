import { AfterViewInit, Component, OnDestroy, OnInit, ViewChild, ElementRef} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltip } from '@angular/material/tooltip';

//My imports
import { MapService } from '../../services/map.service';
import { DrawParcelaComponent } from '../draw-parcela/draw-parcela.component';
import { DrawLineaRiegoComponent } from '../draw-linea-riego/draw-linea-riego.component';
import { DrawPlantaComponent } from '../draw-planta/draw-planta.component';

@Component({
  selector: 'app-map',
  standalone: true,
  imports: [
    DrawParcelaComponent, 
    DrawLineaRiegoComponent, 
    DrawPlantaComponent,
    MatButtonModule,
    MatIconModule,
    MatTooltip
  ],
  templateUrl: './map.component.html',
  styleUrl: './map.component.scss'
})
export class MapComponent implements OnInit, AfterViewInit, OnDestroy{
  //Referemce to the map div
  //It is available in this.mapContainer.nativeElement
  //! is a non-null assertion operator. Means that the variable is not null or undefined
  @ViewChild('mapContainer', { static: true }) mapContainer!: ElementRef;

  //Usually only to inject services
  constructor(public mapService: MapService) {}
  

  //Called when the component is created
  //It is called before the template objects are created
  //but after the constructor
  ngOnInit(): void {

  }

  //After the template objects are created.
  //This method is called after ngOnInit
  //It is necessary to give time to build the component, so
  // de div with the id map is created
  //and the map can be created
  ngAfterViewInit(): void {
    console.log('mapComponent initialized');
    this.mapService.map.setTarget(this.mapContainer.nativeElement);
    
    // Limpiar el lienzo de dibujo al cargar/recargar el mapa para que no queden restos visuales
    this.mapService.getLayerByTitle('Draw vector')?.getSource()?.clear();
    
    console.log('Mapa reasociado al nuevo DOM');
  }

  refreshMap(): void {
    this.mapService.refreshWmsLayers();
  }

  ngOnDestroy(): void {
    if (this.mapService.map) {
      // Cuando el componente se destruye, es CRUCIAL 
      // desvincular el mapa del elemento DOM.
      // Si no lo haces, OpenLayers puede intentar renderizar 
      // en un elemento inexistente,
      // lo que puede causar errores o pérdidas de memoria.
      this.mapService.map.setTarget(undefined);

      console.log('Mapa desvinculado del DOM antes de destruir el componente');
    }
  }
}
