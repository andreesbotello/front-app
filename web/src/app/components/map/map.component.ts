import { AfterViewInit, Component, OnDestroy, OnInit, ViewChild, ElementRef} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltip } from '@angular/material/tooltip';
import Overlay from 'ol/Overlay';
import { Router, ActivatedRoute } from '@angular/router';
import { WKT } from 'ol/format';

//My imports
import { MapService } from '../../services/map.service';
import { DrawParcelaComponent } from '../draw-parcela/draw-parcela.component';
import { DrawLineaRiegoComponent } from '../draw-linea-riego/draw-linea-riego.component';
import { DrawPlantaComponent } from '../draw-planta/draw-planta.component';
import { EventService } from '../../services/event.service';
import { EventModel } from '../../models/event.model';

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
  @ViewChild('popupContainer', { static: true }) popupContainer!: ElementRef;
  @ViewChild('popupContent', { static: true }) popupContent!: ElementRef;
  @ViewChild('popupCloser', { static: true }) popupCloser!: ElementRef;

  overlay: Overlay | undefined;
  isDrawing: boolean = false;

  //Usually only to inject services
  constructor(
    public mapService: MapService, 
    private eventService: EventService,
    private router: Router,
    private activatedRoute: ActivatedRoute
  ) {
    this.eventService.eventActivated$.subscribe((event: EventModel) => {
      if (['drawParcelaActivated', 'drawLineaRiegoActivated', 'drawPlantaActivated'].includes(event.type)) {
        this.isDrawing = true;
        this.closePopup(null);
      } else if (event.type !== 'undoLastPoint') {
        this.isDrawing = false;
      }
    });
  }
  

  //Called when the component is created
  //It is called before the template objects are created
  //but after the constructor
  ngOnInit(): void {
    // Wait slightly to ensure map is initialized if we have routing params
    this.activatedRoute.queryParams.subscribe(params => {
      if (params['geom']) {
        setTimeout(() => {
          this.handleZoomToFeature(params);
        }, 500);
      }
    });
  }

  handleZoomToFeature(params: any) {
    if (!this.mapService.map) return;
    
    try {
      const format = new WKT();
      const geometry = format.readGeometry(params['geom']);
      const extent = geometry.getExtent();
      
      this.mapService.map.getView().fit(extent, {
        padding: [50, 50, 50, 50],
        duration: 1000,
        maxZoom: 19
      });

      // Show popup at center
      const center = this.mapService.map.getView().getCenter();
      
      let contentHtml = '';
      const layerType = params['layer'];
      
      if (layerType === 'parcel') {
        contentHtml = `${params['id']} - ${params['prop1']} - ${params['prop2']}`;
      } else if (layerType === 'linea') {
        contentHtml = `${params['id']} - ${params['prop1']} - ${params['prop2']}`;
      } else if (layerType === 'planta') {
        contentHtml = `${params['id']} - ${params['prop1']} - ${params['prop2']}`;
      }
      
      if (this.popupContent && center) {
        this.popupContent.nativeElement.innerHTML = '<div style="font-family: Arial; padding-bottom: 5px;">' + contentHtml + '</div>';
        if (this.overlay) {
          this.overlay.setPosition(center);
        }
      }
    } catch (e) {
      console.error('Error parsing geom:', e);
    }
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
    
    // Setup popup overlay
    this.overlay = new Overlay({
      element: this.popupContainer.nativeElement,
      autoPan: {
        animation: {
          duration: 250,
        },
      },
    });
    this.mapService.map.addOverlay(this.overlay);

    // Setup map click event for WMS GetFeatureInfo
    this.mapService.map.on('singleclick', (evt) => {
      if (this.isDrawing) return;

      const viewResolution = this.mapService.map.getView().getResolution();
      const viewProjection = this.mapService.map.getView().getProjection();
      
      const layersToCheck = [
        { title: 'Parcels Polygon', type: 'parcel' },
        { title: 'Irrigation Lines Line', type: 'linea' },
        { title: 'Plants Point', type: 'planta' }
      ];

      if (viewResolution !== undefined) {
        const fetchPromises: Promise<any>[] = [];
        const layerTypes: string[] = [];

        for (const layerInfo of layersToCheck) {
          const layer = this.mapService.getLayerByTitle(layerInfo.title);
          if (layer && layer.getVisible()) {
            const source = layer.getSource();
            if (source && (source as any).getFeatureInfoUrl) {
              const url = (source as any).getFeatureInfoUrl(
                evt.coordinate,
                viewResolution,
                viewProjection,
                { 'INFO_FORMAT': 'application/json' }
              );

              if (url) {
                fetchPromises.push(fetch(url).then(res => res.json()));
                layerTypes.push(layerInfo.type);
              }
            }
          }
        }

        Promise.all(fetchPromises).then(results => {
          let found = false;
          for (let i = 0; i < results.length; i++) {
            const data = results[i];
            if (data && data.features && data.features.length > 0) {
              found = true;
              this.showFeatureInfo(data.features[0], evt.coordinate, layerTypes[i]);
              break;
            }
          }
          if (!found) {
            this.closePopup(null);
          }
        }).catch(err => console.error('Error fetching feature info:', err));
      }
    });

    console.log('Mapa reasociado al nuevo DOM');
  }

  refreshMap(): void {
    this.mapService.refreshWmsLayers();
  }

  getProp(props: any, keys: string[]): any {
    const foundKey = Object.keys(props).find(k => keys.includes(k.toLowerCase()));
    return foundKey ? props[foundKey] : 'undefined';
  }

  showFeatureInfo(feature: any, coordinate: any, layerType: string) {
    const props = feature.properties;
    let contentStr = '';

    if (layerType === 'parcel') {
      const id = this.getProp(props, ['id']);
      const owner = this.getProp(props, ['dueno', 'owner']);
      const crop = this.getProp(props, ['cultivo', 'crop']);
      contentStr = id + ' - ' + owner + ' - ' + crop;
    } else if (layerType === 'linea') {
      const id = this.getProp(props, ['id']);
      const material = this.getProp(props, ['material']);
      const status = this.getProp(props, ['estado', 'status']);
      contentStr = id + ' - ' + material + ' - ' + status;
    } else if (layerType === 'planta') {
      const id = this.getProp(props, ['id']);
      const variety = this.getProp(props, ['variedad', 'variety']);
      const status = this.getProp(props, ['estado_salud', 'status']);
      contentStr = id + ' - ' + variety + ' - ' + status;
    }

    if (this.popupContent) {
      this.popupContent.nativeElement.innerHTML = 
        '<div style="font-family: Arial; padding-bottom: 5px;">' +
          contentStr +
        '</div>' +
        '<button id="ver-btn" style="background-color: #1976d2; color: white; border: none; border-radius: 4px; padding: 4px 8px; cursor: pointer; font-size: 12px; margin-top: 5px;">Ver</button>';
      
      const verBtn = this.popupContent.nativeElement.querySelector('#ver-btn');
      if (verBtn) {
        verBtn.addEventListener('click', () => {
          this.navigateToForm(layerType, props);
        });
      }
    }
    if (this.overlay) {
      this.overlay.setPosition(coordinate);
    }
  }

  navigateToForm(layerType: string, props: any) {
    const id = this.getProp(props, ['id']);
    let path = '';
    if (layerType === 'parcel') path = '/parcela-form';
    else if (layerType === 'linea') path = '/linea-riego-form';
    else if (layerType === 'planta') path = '/planta-form';
    
    if (path) {
      this.router.navigate([path], { queryParams: { id: id } });
    }
  }

  closePopup(event: any) {
    if (event) {
      event.preventDefault();
    }
    if (this.overlay) {
      this.overlay.setPosition(undefined);
    }
    return false;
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
