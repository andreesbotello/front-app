import { Injectable } from '@angular/core';

//OpenLayers
import Map from 'ol/Map';
import View from 'ol/View';
import Layer from 'ol/layer/Layer'; // Tipo base para cualquier capa
import BaseLayer from 'ol/layer/Base'; // Puedes importarlo si lo necesi
import TileLayer from 'ol/layer/Tile';
import { Projection } from 'ol/proj';
import GeoJSON from 'ol/format/GeoJSON.js';
import OSM from 'ol/source/OSM.js';
import XYZ from 'ol/source/XYZ.js';
import TileWMS from 'ol/source/TileWMS';
import LayerGroup from 'ol/layer/Group';
import MousePosition from 'ol/control/MousePosition.js';
import {createStringXY} from 'ol/coordinate.js';
import Interaction from 'ol/interaction/Interaction'; // Importa la clase Interaction
import MouseWheelZoom from 'ol/interaction/MouseWheelZoom'; // Importa MouseWheelZoom
import DragPan from 'ol/interaction/DragPan';             // Importa DragPan

import proj4 from 'proj4';
import { register } from 'ol/proj/proj4';

// Registramos la proyección EPSG:25830 en proj4 para que OpenLayers pueda reproyectar
// de forma automática las capas en EPSG:3857 (OSM/Satelite) al mapa en EPSG:25830.
proj4.defs("EPSG:25830", "+proj=utm +zone=30 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs +type=crs");
register(proj4);

//vector layers
import { Vector as VectorLayer} from 'ol/layer';
import { Vector as VectorSource } from 'ol/source';
//layerswitcher
import LayerSwitcher from 'ol-layerswitcher';
import { SettingsService } from './settings.service';

@Injectable({
  providedIn: 'root'
})
export class MapService {
  //Map can be a Map or undefined
  map: Map;
  baseLayersGroup:LayerGroup;
  myLayersGroup:LayerGroup;

  constructor(public settingsService: SettingsService) { 
      this.baseLayersGroup= this.createBaseLayers();
      this.myLayersGroup= this.createMyLayers();
      this.map= this.createMap();//Create the map and store it in the mapService
      this.addLayerSwitcherControl();
      this.addMousePositionControl();
  }

  createBaseLayers(): LayerGroup {
    var osmStandard = new TileLayer({
      properties: { 
        title: 'OSM Standard',
        type: 'base'
      },
      source: new OSM()
    });

    var osmSatellite = new TileLayer({
      properties: { 
        title: 'OSM Satellite',
        type: 'base',
        visible: false
      },
      source: new XYZ({
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        maxZoom: 19
      })
    });

    const baseLayersGroup = new LayerGroup({
      properties: { title: 'Base Layers' },
      layers: [osmStandard, osmSatellite]
    });
    return baseLayersGroup;
  }

  createMyLayers(): LayerGroup {
    var parcels = new TileLayer({
      properties: { title: 'Parcels Polygon' },
      source: new TileWMS({
        url: this.settingsService.GEOSERVER_URL + 'wms?',
        params: {
          'LAYERS': 'botello:crop_parcelas', 'VERSION': '1.3.0', 'TILED': true, 'TRANSPARENT': true, 'FORMAT': 'image/png'
        }
      })
    });

    var irrigationLines = new TileLayer({
      properties: { title: 'Irrigation Lines Line' },
      source: new TileWMS({
        url: this.settingsService.GEOSERVER_URL + 'wms?',
        params: {
          'LAYERS': 'botello:crop_lineasriego', 'VERSION': '1.3.0', 'TILED': true, 'TRANSPARENT': true, 'FORMAT': 'image/png'
        }
      })
    });

    var plants = new TileLayer({
      properties: { title: 'Plants Point' },
      source: new TileWMS({
        url: this.settingsService.GEOSERVER_URL + 'wms?',
        params: {
          'LAYERS': 'botello:crop_plantas', 'VERSION': '1.3.0', 'TILED': true, 'TRANSPARENT': true, 'FORMAT': 'image/png'
        }
      })
    });

    var drawVectorLayer = new VectorLayer({
      source: new VectorSource({ wrapX: false }),
      properties: { title: 'Draw vector' }
    });

    var myLayersGroup = new LayerGroup({
        properties: {
          title: 'My layers'
        },
        layers: [parcels, irrigationLines, plants, drawVectorLayer]
      });
    return myLayersGroup;
  }


  createMap(): Map { 
    let epsg25830: Projection = new Projection({
      code: 'EPSG:25830',
      extent: [-729785.76, 3715125.82, 945351.10, 9522561.39],
      units: 'm'
    });

    var map: Map = new Map({
      controls: [],
      view: new View({
        center: [710900, 4245700], // Centrado en Alicante (San Vicente del Raspeig)
        zoom: 15,
        projection: epsg25830,
      }),
      layers: [this.baseLayersGroup, this.myLayersGroup],
      target: undefined
    }); 

    return map;
  }

  addLayerSwitcherControl() {
    const layerSwitcher = new LayerSwitcher(
      {
        activationMode: 'mouseover',
        startActive: true,
        tipLabel: 'Show-hide layers',
        groupSelectStyle: 'group',
        reverse: false
      }
    );
    this.map.addControl(layerSwitcher); //! --> tells typescript that map is not undefined
    
  }
  addMousePositionControl(){
      //Adds the mouse coordinate position to the map
      const mousePositionControl = new MousePosition({
        coordinateFormat: createStringXY(0),
        projection: 'EPSG:25830',
        // comment the following two lines to have the mouse position
        // be placed within the map.
        //className: 'custom-mouse-position',
        //target: document.getElementById('map_mouse_position_control'),
        //undefinedHTML: '----------------------'
      });
      this.map.addControl(mousePositionControl);//! --> tells typescript that map is not undefined
  }

  /**
   * Busca una capa en el mapa (o dentro de LayerGroups) por su propiedad 'title'.
   *
   * @param title El título de la capa a buscar.
   * @param layers La colección de capas a buscar (normalmente map.getLayers() o group.getLayers()).
   * @returns El objeto de la capa si se encuentra, o undefined.
   */
  getLayerByTitle(title: string, layers?: BaseLayer[]): Layer<any> | undefined {
    // Si no se proporciona una colección de capas, empezamos desde la raíz del mapa
    const currentLayers = layers || this.map.getLayers().getArray();

    for (const baseLayer of currentLayers) {
      // 1. Comprobar si es un Layer y tiene el título
      if (this.isLayer(baseLayer)) {
        const layerProperties = baseLayer.getProperties();
        if (layerProperties && layerProperties['title'] === title) {
          //console.log(`Capa '${title}' encontrada!`, baseLayer);
          return baseLayer;
        }
      }
      // 2. Comprobar si es un LayerGroup y buscar recursivamente dentro de él
      else if (this.isLayerGroup(baseLayer)) {
        //console.log(`Entrando en el grupo de capas: ${baseLayer.getProperties()['title'] || 'Unnamed Group'}`);
        const foundLayerInGroup = this.getLayerByTitle(title, baseLayer.getLayers().getArray());
        if (foundLayerInGroup) {
          return foundLayerInGroup; // Capa encontrada dentro de este grupo
        }
      }
    }
    //console.log(`Capa '${title}' no encontrada en la jerarquía actual.`);
    return undefined; // No se encontró ninguna capa con ese título en este nivel o sus subgrupos
  }

  /**
 * Función de guardia de tipo para determinar si un BaseLayer es un Layer (y no un LayerGroup).
 * @param layer El objeto BaseLayer a comprobar.
 * @returns true si el objeto es una instancia de ol/layer/Layer, false en caso contrario.
 */
  private isLayer(layer: BaseLayer): layer is Layer<any> {
    // Una forma robusta es comprobar si tiene el método getSource.
    // LayerGroup no tiene getSource.
    return (layer as Layer<any>).getSource !== undefined;

    // Otra forma si ol/layer/Layer es una clase concreta y no abstracta en tu versión:
    // return layer instanceof Layer; // Esto puede dar problemas si Layer es abstracta o si la importación no es directa.
    // La comprobación de `getSource` es más fiable en este caso.
  } 

  // Helper para verificar si un BaseLayer es un LayerGroup (y tiene .getLayers())
  private isLayerGroup(layer: BaseLayer): layer is LayerGroup {
    return (layer as LayerGroup).getLayers !== undefined;
  }

  disableMapInteractions(): void {
    if (this.map) {
      this.map.getInteractions().forEach((interaction: Interaction) => {
        // Comprueba si la interacción NO es una instancia de MouseWheelZoom o DragPan
        if (!(interaction instanceof MouseWheelZoom) && !(interaction instanceof DragPan)) {
          interaction.setActive(false);
        }
      });
    }
  }

  refreshWmsLayers(): void {
    const titles = ['Parcels Polygon', 'Irrigation Lines Line', 'Plants Point'];
    titles.forEach(title => {
      const layer = this.getLayerByTitle(title);
      if (layer) {
        const source = layer.getSource();
        if (source && source instanceof TileWMS) {
          source.updateParams({ 'olSalt': Date.now() });
          console.log(`Layer ${title} refreshed`);
        }
      }
    });
  }
}

