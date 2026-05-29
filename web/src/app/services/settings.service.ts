import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class SettingsService {
  public mode = 1;// 1 for local, 2 for old VPS (gisserver), 3 for botello VPS

  public API_URL;
  public GEOSERVER_URL;
  public WEB_URL;
  constructor() {
    if (this.mode == 1) {
      this.API_URL = 'http://localhost:8001/';
      this.GEOSERVER_URL = 'http://localhost:8080/geoserver/';
      this.WEB_URL = 'http://localhost:4200/';

    } else if (this.mode == 2) {
      this.API_URL = 'https://gisserver.car.upv.es/desweb-api/';
      this.GEOSERVER_URL = 'https://gisserver.car.upv.es/geoserver/';
      this.WEB_URL = 'https://gisserver.car.upv.es/desweb/';

    } else if (this.mode == 3) {
      this.API_URL = 'https://botello.geomaticaupv.es/api/';
      this.GEOSERVER_URL = 'https://geomaticaupv.es/geoserver/';
      this.WEB_URL = 'https://botello.geomaticaupv.es/';
    }
  }
}
