import { AsyncPipe, DecimalPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonMenuButton, IonCard, IonCardHeader, IonCardTitle,
  IonCardSubtitle, IonCardContent, IonItem, IonInput, IonButton, IonSelect, IonSelectOption,
} from '@ionic/angular/standalone';
import { BehaviorSubject, combineLatest, map } from 'rxjs';

import { DataService } from '../services/data.service';

const CATEGORIAS_GASTO = [
  'Arriendo / Local',
  'Servicios Básicos (Luz / Agua / Internet)',
  'Mantenimiento y Máquinas',
  'Compra de Materiales / Insumos',
  'Transporte y Envíos',
  'Nómina / Pagos Taller',
  'Otros Gastos',
];

@Component({
  selector: 'app-gastos',
  standalone: true,
  imports: [AsyncPipe, DecimalPipe, FormsModule, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonMenuButton, IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle, IonCardContent, IonItem, IonInput, IonButton, IonSelect, IonSelectOption],
  template: `
    <ion-header><ion-toolbar>
      <ion-buttons slot="start"><ion-menu-button /></ion-buttons>
      <ion-title>Gastos y Flujo de Caja</ion-title>
    </ion-toolbar></ion-header>
    <ion-content class="ion-padding">
      <!-- FORMULARIO NUEVO GASTO -->
      <ion-card><ion-card-content>
        <strong>Registrar gasto operativo</strong>
        <ion-item><ion-select label="Categoría *" labelPlacement="floating" [(ngModel)]="form.categoria">
          @for (cat of categorias; track cat) {
            <ion-select-option [value]="cat">{{ cat }}</ion-select-option>
          }
        </ion-select></ion-item>
        <ion-item><ion-input label="Descripción / Detalle *" labelPlacement="floating" [(ngModel)]="form.descripcion" /></ion-item>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
          <ion-item><ion-input label="Monto *" labelPlacement="floating" type="number" [(ngModel)]="form.monto" /></ion-item>
          <ion-item><ion-input label="Fecha" labelPlacement="stacked" type="date" [(ngModel)]="form.fecha" /></ion-item>
        </div>
        <ion-button style="margin-top:12px" (click)="guardar()">Guardar gasto</ion-button>
      </ion-card-content></ion-card>

      @if (vm$ | async; as vm) {
        <!-- BALANCE DE FLUJO DE CAJA -->
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:12px; margin:14px 0;">
          <ion-card style="margin:0;">
            <ion-card-content>
              <div style="font-size:12px; opacity:0.75;">INGRESOS COBRADOS (TOTAL)</div>
              <div style="font-size:21px; font-weight:800; color:#1e8449; margin-top:4px;">{{ vm.totalCobrado | number:'1.0-2' }}</div>
              <div style="font-size:11px; opacity:0.7;">Abonos recibidos de clientes</div>
            </ion-card-content>
          </ion-card>

          <ion-card style="margin:0;">
            <ion-card-content>
              <div style="font-size:12px; opacity:0.75;">GASTOS REGISTRADOS</div>
              <div style="font-size:21px; font-weight:800; color:#c0392b; margin-top:4px;">{{ vm.totalGastos | number:'1.0-2' }}</div>
              <div style="font-size:11px; opacity:0.7;">{{ vm.gastos.length }} movimiento(s)</div>
            </ion-card-content>
          </ion-card>

          <ion-card style="margin:0;">
            <ion-card-content>
              <div style="font-size:12px; opacity:0.75;">BALANCE EN CAJA (LÍQUIDO)</div>
              <div style="font-size:21px; font-weight:800; margin-top:4px;" [style.color]="vm.balance >= 0 ? '#1e8449' : '#c0392b'">
                {{ vm.balance | number:'1.0-2' }}
              </div>
              <div style="font-size:11px; opacity:0.7;">Cobrado menos gastos</div>
            </ion-card-content>
          </ion-card>
        </div>

        <!-- FILTRO POR CATEGORÍA -->
        <ion-item style="margin-bottom:10px; border-radius:8px;">
          <ion-select label="Filtrar historial por categoría" labelPlacement="floating" [ngModel]="categoriaFiltro" (ngModelChange)="cambiarFiltro($event)">
            <ion-select-option value="">Todas las categorías</ion-select-option>
            @for (cat of categorias; track cat) {
              <ion-select-option [value]="cat">{{ cat }}</ion-select-option>
            }
          </ion-select>
        </ion-item>

        <!-- LISTADO DE GASTOS -->
        @for (g of vm.gastos; track g.id) {
          <ion-card>
            <ion-card-header>
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                <div>
                  <ion-card-title style="font-size:16px;">{{ g.descripcion }}</ion-card-title>
                  <ion-card-subtitle>{{ g.categoria }} · {{ g.fecha }}</ion-card-subtitle>
                </div>
                <strong style="font-size:17px; color:#c0392b;">-{{ g.monto | number:'1.0-2' }}</strong>
              </div>
            </ion-card-header>
            <ion-card-content style="padding-top:0;">
              <ion-button size="small" fill="clear" color="danger" (click)="eliminar(g.id!)">Eliminar</ion-button>
            </ion-card-content>
          </ion-card>
        }
      }
    </ion-content>`,
})
export class GastosPage {
  private data = inject(DataService);
  categorias = CATEGORIAS_GASTO;
  categoriaFiltro = '';
  private filtro$ = new BehaviorSubject<string>('');

  form = {
    categoria: CATEGORIAS_GASTO[0],
    descripcion: '',
    monto: 0,
    fecha: new Date().toISOString().slice(0, 10),
  };

  vm$ = combineLatest([this.data.gastos$(), this.data.pedidos$(), this.filtro$]).pipe(
    map(([gastos, pedidos, cat]) => {
      const filtrados = cat ? gastos.filter(g => g.categoria === cat) : gastos;
      const totalGastos = filtrados.reduce((acc, g) => acc + (Number(g.monto) || 0), 0);
      const totalCobrado = pedidos
        .filter(p => p.estado !== 'cancelado')
        .reduce((acc, p) => acc + (Number(p.montoPagado) || 0), 0);

      return {
        gastos: filtrados,
        totalGastos,
        totalCobrado,
        balance: Math.round((totalCobrado - totalGastos) * 100) / 100,
      };
    }),
  );

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  cambiarFiltro(cat: string) {
    this.categoriaFiltro = cat;
    this.filtro$.next(cat);
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  guardar() {
    if (!this.form.descripcion.trim() || !(Number(this.form.monto) > 0)) return;
    this.data.crearGasto({
      categoria: this.form.categoria,
      descripcion: this.form.descripcion.trim(),
      monto: Number(this.form.monto),
      fecha: this.form.fecha || new Date().toISOString().slice(0, 10),
      creado: Date.now(),
    });
    this.form.descripcion = '';
    this.form.monto = 0;
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  eliminar(id: string) {
    this.data.eliminarGasto(id);
  }
}
