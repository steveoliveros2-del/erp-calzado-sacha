import { AsyncPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonMenuButton, IonCard, IonCardHeader, IonCardTitle,
  IonCardSubtitle, IonCardContent, IonItem, IonInput, IonButton, IonSelect, IonSelectOption, IonSegment, IonSegmentButton, IonLabel,
} from '@ionic/angular/standalone';
import { BehaviorSubject, combineLatest, map } from 'rxjs';

import { ROLES_ADMIN } from '../config/etapas';
import type { Garantia } from '../models';
import { DataService } from '../services/data.service';

@Component({
  selector: 'app-garantias',
  standalone: true,
  imports: [AsyncPipe, FormsModule, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonMenuButton, IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle, IonCardContent, IonItem, IonInput, IonButton, IonSelect, IonSelectOption, IonSegment, IonSegmentButton, IonLabel],
  template: `
    <ion-header><ion-toolbar>
      <ion-buttons slot="start"><ion-menu-button /></ion-buttons>
      <ion-title>Garantías y reparaciones</ion-title>
    </ion-toolbar></ion-header>
    <ion-content class="ion-padding">
      <!-- FORMULARIO DE INGRESO DE GARANTÍA -->
      <ion-card><ion-card-content>
        <strong>Registrar ingreso por garantía o arreglo</strong>
        <ion-item><ion-select label="Cliente *" labelPlacement="floating" [(ngModel)]="form.cliente">
          @for (c of clientes(); track c.id) {
            <ion-select-option [value]="c.nombre">{{ c.nombre }}</ion-select-option>
          }
        </ion-select></ion-item>

        <ion-item><ion-select label="Modelo / Referencia *" labelPlacement="floating" [(ngModel)]="form.modelo">
          @for (r of referencias(); track r.id) {
            <ion-select-option [value]="r.modelo">{{ r.modelo }}</ion-select-option>
          }
        </ion-select></ion-item>

        <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:8px;">
          <ion-item><ion-input label="Color" labelPlacement="floating" [(ngModel)]="form.color" /></ion-item>
          <ion-item><ion-input label="Talla(s)" labelPlacement="floating" [(ngModel)]="form.talla" /></ion-item>
          <ion-item><ion-input label="Pares *" labelPlacement="floating" type="number" [(ngModel)]="form.cantidad" /></ion-item>
        </div>

        <ion-item><ion-input label="Motivo / Falla reportada *" labelPlacement="floating" [(ngModel)]="form.motivo" /></ion-item>

        <ion-item><ion-select label="Operario asignado a reparación" labelPlacement="floating" [(ngModel)]="form.responsableUid">
          <ion-select-option value="">Sin asignar aún</ion-select-option>
          @for (u of operarios(); track u.uid) {
            <ion-select-option [value]="u.uid">{{ u.nombre || 'Sin nombre' }} ({{ u.rol }})</ion-select-option>
          }
        </ion-select></ion-item>

        <ion-button style="margin-top:12px" (click)="guardar()">Registrar garantía</ion-button>
      </ion-card-content></ion-card>

      <!-- PESTAÑAS DE SEGUIMIENTO -->
      <ion-segment [ngModel]="filtro" (ngModelChange)="cambiarFiltro($event)" style="margin:14px 0;">
        <ion-segment-button value="pendientes"><ion-label>En taller</ion-label></ion-segment-button>
        <ion-segment-button value="entregadas"><ion-label>Entregadas</ion-label></ion-segment-button>
      </ion-segment>

      @if (lista$ | async; as garantias) {
        @if (!garantias.length) {
          <p style="font-size:13px; opacity:0.75;">No hay garantías en esta sección.</p>
        }

        @for (g of garantias; track g.id) {
          <ion-card>
            <ion-card-header>
              <ion-card-title>{{ g.modelo }}{{ g.color ? ' · ' + g.color : '' }} · {{ g.cantidad }} par(es)</ion-card-title>
              <ion-card-subtitle>Cliente: {{ g.cliente }} · Talla: {{ g.talla || 'N/A' }} · Ingreso: {{ g.fechaIngreso }}</ion-card-subtitle>
            </ion-card-header>
            <ion-card-content>
              <div style="font-size:13px; margin-bottom:8px;">
                <strong>Falla / Motivo:</strong> {{ g.motivo }}
              </div>
              <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
                <span class="tag" [class.crit]="g.estado==='recibida'" [class.low]="g.estado==='en_reparacion'" [class.ok]="g.estado==='lista' || g.estado==='entregada'">
                  {{ textoEstado(g.estado) }}
                </span>
                @if (g.responsableNombre) {
                  <span class="tag">Repara: {{ g.responsableNombre }}</span>
                }
              </div>

              <div style="margin-top:10px; display:flex; gap:8px; flex-wrap:wrap;">
                @if (g.estado === 'recibida') {
                  <ion-button size="small" (click)="cambiarEstado(g.id!, 'en_reparacion')">Iniciar reparación</ion-button>
                }
                @if (g.estado === 'en_reparacion') {
                  <ion-button size="small" color="success" (click)="cambiarEstado(g.id!, 'lista')">Marcar reparada / lista</ion-button>
                }
                @if (g.estado === 'lista') {
                  <ion-button size="small" color="tertiary" (click)="cambiarEstado(g.id!, 'entregada')">Entregar al cliente</ion-button>
                }
                <ion-button size="small" fill="clear" color="danger" (click)="eliminar(g.id!)">Eliminar</ion-button>
              </div>
            </ion-card-content>
          </ion-card>
        }
      }
    </ion-content>`,
})
export class GarantiasPage {
  private data = inject(DataService);
  clientes = toSignal(this.data.clientes$(), { initialValue: [] });
  referencias = toSignal(this.data.referencias$(), { initialValue: [] });
  private usuarios = toSignal(this.data.usuarios$(), { initialValue: [] });

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  operarios = () => this.usuarios().filter(u => u.activo !== false && !ROLES_ADMIN.includes(u.rol) && u.rol !== 'visor');

  filtro: 'pendientes' | 'entregadas' = 'pendientes';
  private filtro$ = new BehaviorSubject<'pendientes' | 'entregadas'>('pendientes');

  form = {
    cliente: '',
    modelo: '',
    color: '',
    talla: '',
    cantidad: 1,
    motivo: '',
    responsableUid: '',
  };

  lista$ = combineLatest([this.data.garantias$(), this.filtro$]).pipe(
    map(([items, f]) =>
      items.filter(g => (f === 'entregadas' ? g.estado === 'entregada' : g.estado !== 'entregada')),
    ),
  );

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  cambiarFiltro(val: 'pendientes' | 'entregadas') {
    this.filtro = val;
    this.filtro$.next(val);
  }

  textoEstado(est: Garantia['estado']): string {
    const mapa: Record<Garantia['estado'], string> = {
      recibida: 'Recibida en taller',
      en_reparacion: 'En reparación',
      lista: 'Lista para entrega',
      entregada: 'Entregada al cliente',
    };
    return mapa[est];
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  guardar() {
    if (!this.form.cliente.trim() || !this.form.modelo.trim() || !this.form.motivo.trim() || !(Number(this.form.cantidad) > 0)) return;
    const op = this.usuarios().find(u => u.uid === this.form.responsableUid);

    this.data.crearGarantia({
      cliente: this.form.cliente.trim(),
      modelo: this.form.modelo.trim(),
      color: this.form.color.trim(),
      talla: this.form.talla.trim(),
      cantidad: Number(this.form.cantidad) || 1,
      motivo: this.form.motivo.trim(),
      responsableUid: op?.uid ?? '',
      responsableNombre: op?.nombre ?? '',
      estado: op ? 'en_reparacion' : 'recibida',
      fechaIngreso: new Date().toISOString().slice(0, 10),
      creada: Date.now(),
    });

    this.form = { cliente: '', modelo: '', color: '', talla: '', cantidad: 1, motivo: '', responsableUid: '' };
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  cambiarEstado(id: string, estado: Garantia['estado']) {
    this.data.actualizarGarantia(id, { estado });
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  eliminar(id: string) {
    this.data.eliminarGarantia(id);
  }
}
