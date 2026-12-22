import { AsyncPipe } from '@angular/common';
import { Component, ViewChild, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonMenuButton, IonCard, IonCardHeader, IonCardTitle,
  IonCardSubtitle, IonCardContent, IonItem, IonInput, IonButton, IonSelect, IonSelectOption,
} from '@ionic/angular/standalone';

import type { Cliente } from '../models';
import { DataService } from '../services/data.service';

const PAISES_PREFIJOS = [
  { pais: 'Colombia', codigo: '+57' },
  { pais: 'Ecuador', codigo: '+593' },
  { pais: 'Perú', codigo: '+51' },
  { pais: 'Chile', codigo: '+56' },
  { pais: 'México', codigo: '+52' },
  { pais: 'Panamá', codigo: '+507' },
  { pais: 'Costa Rica', codigo: '+506' },
  { pais: 'Estados Unidos', codigo: '+1' },
  { pais: 'España', codigo: '+34' },
  { pais: 'Otro país', codigo: '+' },
] as const;

@Component({
  selector: 'app-clientes',
  standalone: true,
  imports: [AsyncPipe, FormsModule, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonMenuButton, IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle, IonCardContent, IonItem, IonInput, IonButton, IonSelect, IonSelectOption],
  template: `
    <ion-header><ion-toolbar>
      <ion-buttons slot="start"><ion-menu-button /></ion-buttons>
      <ion-title>Clientes</ion-title>
    </ion-toolbar></ion-header>
    <ion-content class="ion-padding">
      <ion-card><ion-card-content>
        <strong>{{ editandoId ? 'Editar cliente' : 'Nuevo cliente' }}</strong>
        <ion-item><ion-input label="Nombre / empresa *" labelPlacement="floating" [(ngModel)]="form.nombre" /></ion-item>
        <ion-item><ion-input label="NIT / RUC / Cédula" labelPlacement="floating" [(ngModel)]="form.ruc" /></ion-item>
        <ion-item><ion-input label="Persona de contacto" labelPlacement="floating" [(ngModel)]="form.contacto" /></ion-item>

        <div style="display:grid; grid-template-columns:minmax(145px, 1fr) 2fr; gap:8px;">
          <ion-item>
            <ion-select label="País" labelPlacement="floating" [(ngModel)]="paisSeleccionado" (ngModelChange)="onCambioPais($event)">
              @for (p of paises; track p.pais) {
                <ion-select-option [value]="p.pais">{{ p.pais }} ({{ p.codigo }})</ion-select-option>
              }
            </ion-select>
          </ion-item>
          <ion-item>
            <ion-input label="Teléfono / WhatsApp" labelPlacement="floating" type="tel" [(ngModel)]="form.telefono" />
          </ion-item>
        </div>

        <ion-item><ion-input label="Correo electrónico" labelPlacement="floating" type="email" [(ngModel)]="form.email" /></ion-item>
        <ion-item><ion-input label="Ciudad / País" labelPlacement="floating" [(ngModel)]="form.ciudadPais" /></ion-item>
        <ion-item><ion-input label="Notas" labelPlacement="floating" [(ngModel)]="form.notas" /></ion-item>
        <div style="margin-top:12px; display:flex; gap:8px;">
          <ion-button (click)="guardar()">{{ editandoId ? 'Guardar cambios' : 'Guardar cliente' }}</ion-button>
          @if (editandoId) {
            <ion-button fill="outline" color="medium" (click)="limpiar()">Cancelar</ion-button>
          }
        </div>
      </ion-card-content></ion-card>

      @for (c of (clientes$ | async) ?? []; track c.id) {
        <ion-card>
          <ion-card-header>
            <ion-card-title>{{ c.nombre }}</ion-card-title>
            <ion-card-subtitle>{{ c.ciudadPais || 'Sin ubicación' }}{{ c.ruc ? ' · NIT/RUC: ' + c.ruc : '' }}</ion-card-subtitle>
          </ion-card-header>
          <ion-card-content>
            @if (c.contacto) { <div>Contacto: <strong>{{ c.contacto }}</strong></div> }
            @if (c.telefono) { <div>Teléfono: {{ c.telefono }}</div> }
            @if (c.email) { <div>Correo: {{ c.email }}</div> }
            @if (c.notas) { <div style="margin-top:4px; opacity:0.8;">{{ c.notas }}</div> }
            <div style="margin-top:10px; display:flex; gap:8px;">
              <ion-button size="small" fill="outline" (click)="editar(c)">Editar</ion-button>
              <ion-button size="small" fill="outline" color="danger" (click)="eliminar(c.id!)">Eliminar</ion-button>
            </div>
          </ion-card-content>
        </ion-card>
      }
    </ion-content>`,
})
export class ClientesPage {
  @ViewChild(IonContent) content?: IonContent;
  private data = inject(DataService);
  clientes$ = this.data.clientes$();
  paises = PAISES_PREFIJOS;

  editandoId: string | null = null;
  paisSeleccionado = 'Colombia';
  form = { nombre: '', ruc: '', contacto: '', telefono: '+57 ', email: '', ciudadPais: '', notas: '' };

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  onCambioPais(nombrePais: string) {
    const item = this.paises.find(p => p.pais === nombrePais);
    if (!item) return;

    const telActual = (this.form.telefono ?? '').trim();
    const prefijoAnterior = this.paises.find(p => telActual.startsWith(p.codigo) && p.codigo !== '+')?.codigo;

    if (!telActual || telActual === '+') {
      this.form.telefono = `${item.codigo} `;
    } else if (prefijoAnterior) {
      const resto = telActual.slice(prefijoAnterior.length).trim();
      this.form.telefono = `${item.codigo} ${resto}`;
    } else if (!telActual.startsWith('+')) {
      this.form.telefono = `${item.codigo} ${telActual}`;
    }

    if (!this.form.ciudadPais.trim()) {
      this.form.ciudadPais = nombrePais !== 'Otro país' ? nombrePais : '';
    }
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  editar(c: Cliente) {
    if (!c.id) return;
    this.editandoId = c.id;
    const tel = (c.telefono ?? '').trim();
    const detectado = this.paises.find(p => p.codigo !== '+' && tel.startsWith(p.codigo));
    this.paisSeleccionado = detectado?.pais ?? 'Colombia';

    this.form = {
      nombre: c.nombre,
      ruc: c.ruc ?? '',
      contacto: c.contacto ?? '',
      telefono: c.telefono ?? '+57 ',
      email: c.email ?? '',
      ciudadPais: c.ciudadPais ?? '',
      notas: c.notas ?? '',
    };
    this.content?.scrollToTop(300);
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  limpiar() {
    this.editandoId = null;
    this.paisSeleccionado = 'Colombia';
    this.form = { nombre: '', ruc: '', contacto: '', telefono: '+57 ', email: '', ciudadPais: '', notas: '' };
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  guardar() {
    if (!this.form.nombre.trim()) return;
    const telLimpio = this.form.telefono.trim();
    const esSoloPrefijo = this.paises.some(p => p.codigo === telLimpio);

    const payload = {
      nombre: this.form.nombre.trim(),
      ruc: this.form.ruc.trim(),
      contacto: this.form.contacto.trim(),
      telefono: esSoloPrefijo ? '' : telLimpio,
      email: this.form.email.trim(),
      ciudadPais: this.form.ciudadPais.trim(),
      notas: this.form.notas.trim(),
    };
    if (this.editandoId) {
      this.data.actualizarCliente(this.editandoId, payload);
    } else {
      this.data.crearCliente({ ...payload, creado: Date.now() });
    }
    this.limpiar();
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  eliminar(id: string) {
    this.data.eliminarCliente(id);
  }
}
