import { Routes } from '@angular/router';
import { MapComponent } from './components/map/map.component';
import { AboutComponent } from './components/about/about.component';
import { HelpComponent } from './components/help/help.component';
import { HomeComponent } from './components/home/home.component';
import { ParcelaFormComponent } from './components/forms/parcela-form/parcela-form.component';
import { LineaRiegoFormComponent } from './components/forms/linea-riego-form/linea-riego-form.component';
import { PlantaFormComponent } from './components/forms/planta-form/planta-form.component';
import { LoginFormComponent } from './components/forms/login-form/login-form.component';
import { LogoutFormComponent } from './components/forms/logout-form/logout-form.component';
import { TestComponent } from './components/test/test.component';



export const routes: Routes = [
    {path: '', redirectTo: '/home', pathMatch: 'full'},
    {path: 'home', component: HomeComponent},
    {path: 'help', component: HelpComponent},
    {path: 'about', component: AboutComponent},
    {path: 'map', component: MapComponent},
    {path: 'parcela-form', component: ParcelaFormComponent},
    {path: 'linea-riego-form', component: LineaRiegoFormComponent},
    {path: 'planta-form', component: PlantaFormComponent},
    {path: 'login-form', component: LoginFormComponent},
    {path: 'logout-form', component: LogoutFormComponent},
    {path: 'test', component: TestComponent},
];
