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
import LayerGroup from 'ol/layer/Group';
import MousePosition from 'ol/control/MousePosition.js';
import {createStringXY} from 'ol/coordinate.js';
import Interaction from 'ol/interaction/Interaction'; // Importa la clase Interaction
import MouseWheelZoom from 'ol/interaction/MouseWheelZoom'; // Importa MouseWheelZoom
import DragPan from 'ol/interaction/DragPan';             // Importa DragPan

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
    var osm = new TileLayer({
      properties: {
            title: 'OpenStreetMap'
          },
      source: new OSM(),
      opacity: 1
    });

    const baseLayersGroup = new LayerGroup({
        properties: {
          title: 'Base Layers',
        },
        layers: [osm]
      });
     return baseLayersGroup;
  }

  createMyLayers(): LayerGroup {
    var parcelsSource = new VectorSource({
      format: new GeoJSON(),
      url: this.settingsService.GEOSERVER_URL + 'botello/wfs?service=WFS&version=1.1.0&request=GetFeature&typeName=botello:crop_parcelas&outputFormat=application/json&srsName=EPSG:3857'
    });
    var parcels = new VectorLayer({
      source: parcelsSource,
      properties: { title: 'Parcels Polygon' }
    });

    var irrigationLinesSource = new VectorSource({
      format: new GeoJSON(),
      url: this.settingsService.GEOSERVER_URL + 'botello/wfs?service=WFS&version=1.1.0&request=GetFeature&typeName=botello:crop_lineasriego&outputFormat=application/json&srsName=EPSG:3857'
    });
    var irrigationLines = new VectorLayer({
      source: irrigationLinesSource,
      properties: { title: 'Irrigation Lines Line' }
    });

    var plantsSource = new VectorSource({
      format: new GeoJSON(),
      url: this.settingsService.GEOSERVER_URL + 'botello/wfs?service=WFS&version=1.1.0&request=GetFeature&typeName=botello:crop_plantas&outputFormat=application/json&srsName=EPSG:3857'
    });
    var plants = new VectorLayer({
      source: plantsSource,
      properties: { title: 'Plants Point' }
    });

    var myLayersGroup = new LayerGroup({
        properties: {
          title: 'My layers'
        },
        layers: [parcels, irrigationLines, plants]
      });
    return myLayersGroup;
  }


  createMap(): Map { 
    var map: Map = new Map({
      controls: [],
      view: new View({
        center: [-38302.7, 4786500],
        zoom: 12,
        projection: 'EPSG:3857',
      }),
      layers: [this.baseLayersGroup, this.myLayersGroup],
      target: undefined
    }); 

    map.getLayers().once('change:length', () => {
      const extent = this.myLayersGroup.getExtent();
      if (extent && extent[0] !== Infinity) {
        map.getView().fit(extent, { padding: [50, 50, 50, 50] });
      }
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
        projection: 'EPSG:3857',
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
}
