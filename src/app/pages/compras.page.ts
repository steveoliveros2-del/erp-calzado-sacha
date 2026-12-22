import { AsyncPipe, DecimalPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonMenuButton, IonCard, IonCardHeader, IonCardTitle,
  IonCardSubtitle, IonCardContent, IonButton, IonSegment, IonSegmentButton, IonLabel,
} from '@ionic/angular/standalone';
import { BehaviorSubject, combineLatest, map } from 'rxjs';

import { slug } from '../config/etapas';
import type { Material, Pedido, Proveedor, Referencia } from '../models';
import { DataService } from '../services/data.service';

interface LineaExplosion {
  materialId: string;
  materialNombre: string;
  unidad: string;
  requeridoPedidos: number;
  stockActual: number;
  stockMinimo: number;
  faltanteReal: number;
  sugeridoComprar: number;
  proveedorNombre: string;
  proveedorTelefono: string;
}

@Component({
  selector: 'app-compras',
  standalone: true,
  imports: [AsyncPipe, DecimalPipe, FormsModule, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonMenuButton, IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle, IonCardContent, IonButton, IonSegment, IonSegmentButton, IonLabel],
  template: `
    <ion-header><ion-toolbar>
      <ion-buttons slot="start"><ion-menu-button /></ion-buttons>
      <ion-title>Explosión de materiales</ion-title>
    </ion-toolbar></ion-header>
    <ion-content class="ion-padding">
      @if (vm$ | async; as vm) {
        <!-- RESUMEN SUPERIOR -->
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(190px, 1fr)); gap:12px; margin-bottom:14px;">
          <ion-card style="margin:0;">
            <ion-card-content>
              <div style="font-size:12px; opacity:0.75;">PEDIDOS POR PRODUCIR</div>
              <div style="font-size:21px; font-weight:800; margin-top:4px;">{{ vm.pedidosPendientesCount }} pedido(s)</div>
              <div style="font-size:12px; opacity:0.8;">{{ vm.totalParesPendientes }} pares por fabricar</div>
            </ion-card-content>
          </ion-card>

          <ion-card style="margin:0;">
            <ion-card-content>
              <div style="font-size:12px; opacity:0.75;">MATERIALES POR COMPRAR</div>
              <div style="font-size:21px; font-weight:800; margin-top:4px;" [style.color]="vm.itemsAComprarCount > 0 ? '#c0392b' : '#1e8449'">
                {{ vm.itemsAComprarCount }} insumo(s)
              </div>
              <div style="font-size:12px; opacity:0.8;">Con faltante o bajo mínimo</div>
            </ion-card-content>
          </ion-card>
        </div>

        <ion-segment [ngModel]="filtro" (ngModelChange)="cambiarFiltro($event)" style="margin-bottom:14px;">
          <ion-segment-button value="comprar"><ion-label>Solo por comprar ({{ vm.itemsAComprarCount }})</ion-label></ion-segment-button>
          <ion-segment-button value="todos"><ion-label>Todos los requeridos ({{ vm.todosCount }})</ion-label></ion-segment-button>
        </ion-segment>

        @if (!vm.lineas.length) {
          <ion-card><ion-card-content>
            <p style="margin:0; font-size:14px;">
              {{ filtro === 'comprar'
                ? '¡Todo cubierto! Tienes stock suficiente en almacén para los pedidos actuales.'
                : 'No hay pedidos pendientes de envío a producción con receta asignada.' }}
            </p>
          </ion-card-content></ion-card>
        }

        @for (item of vm.lineas; track item.materialId) {
          <ion-card>
            <ion-card-header>
              <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; flex-wrap:wrap;">
                <div>
                  <ion-card-title style="font-size:17px;">{{ item.materialNombre }}</ion-card-title>
                  <ion-card-subtitle>
                    Proveedor: <strong>{{ item.proveedorNombre || 'Sin proveedor asignado' }}</strong>
                  </ion-card-subtitle>
                </div>
                @if (item.sugeridoComprar > 0) {
                  <span class="tag crit" style="font-size:13px;">
                    Comprar: {{ item.sugeridoComprar | number:'1.0-2' }} {{ item.unidad }}
                  </span>
                } @else {
                  <span class="tag ok">Stock suficiente</span>
                }
              </div>
            </ion-card-header>
            <ion-card-content>
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(120px, 1fr)); gap:8px; font-size:13px; background:#fafafa; padding:8px 10px; border-radius:8px;">
                <div>Requerido pedidos:<br><strong>{{ item.requeridoPedidos | number:'1.0-2' }} {{ item.unidad }}</strong></div>
                <div>En almacén:<br><strong>{{ item.stockActual | number:'1.0-2' }} {{ item.unidad }}</strong></div>
                <div>Stock mínimo:<br><strong>{{ item.stockMinimo | number:'1.0-2' }} {{ item.unidad }}</strong></div>
                <div>Faltante neto:<br><strong [style.color]="item.faltanteReal > 0 ? '#c0392b' : '#1e8449'">{{ item.faltanteReal | number:'1.0-2' }} {{ item.unidad }}</strong></div>
              </div>

              @if (item.sugeridoComprar > 0 && item.proveedorTelefono) {
                <div style="margin-top:10px;">
                  <ion-button size="small" fill="outline" color="success" (click)="pedirPorWhatsApp(item)">
                    Pedir por WhatsApp ({{ item.proveedorNombre }})
                  </ion-button>
                </div>
              }
            </ion-card-content>
          </ion-card>
        }
      }
    </ion-content>`,
})
export class ComprasPage {
  private data = inject(DataService);
  filtro: 'comprar' | 'todos' = 'comprar';
  private filtro$ = new BehaviorSubject<'comprar' | 'todos'>('comprar');

  vm$ = combineLatest([
    this.data.pedidos$(),
    this.data.referencias$(),
    this.data.materiales$(),
    this.data.proveedores$(),
    this.filtro$,
  ]).pipe(
    map(([pedidos, referencias, materiales, proveedores, filtroActual]) => {
      const pendientes = pedidos.filter(p =>
        ['nuevo', 'por_confirmar', 'confirmado'].includes(p.estado),
      );

      const mapa = new Map<string, LineaExplosion>();

      for (const m of materiales) {
        if (!m.id) continue;
        const prov = this.buscarProveedor(m, proveedores);
        mapa.set(m.id, {
          materialId: m.id,
          materialNombre: m.nombre,
          unidad: m.unidad,
          requeridoPedidos: 0,
          stockActual: Number(m.stockActual) || 0,
          stockMinimo: Number(m.stockMinimo) || 0,
          faltanteReal: 0,
          sugeridoComprar: 0,
          proveedorNombre: prov?.nombre ?? '',
          proveedorTelefono: prov?.telefono ?? '',
        });
      }

         for (const p of pendientes) {
     const subItems = p.items?.length
       ? p.items
       : [{ modelo: p.modelo, modeloId: p.modeloId, color: p.color ?? '', talla: p.talla, cantidad: p.cantidad, precioUnitario: 0, subtotal: 0 }];

     for (const sub of subItems) {
       const clave = slug(sub.modeloId || sub.modelo);
       const ref = referencias.find(r => r.modeloId === clave || slug(r.modelo) === clave);
       if (!ref?.insumos?.length) continue;

       for (const ins of ref.insumos) {
         const mat = materiales.find(x => x.id === ins.materialId)
           ?? materiales.find(x => x.nombre.trim().toLowerCase() === ins.materialNombre.trim().toLowerCase());
         const claveMat = mat?.id ?? `sin-inv-${slug(ins.materialNombre)}`;

         if (!mapa.has(claveMat)) {
           mapa.set(claveMat, {
             materialId: claveMat,
             materialNombre: ins.materialNombre,
             unidad: ins.unidad,
             requeridoPedidos: 0,
             stockActual: 0,
             stockMinimo: 0,
             faltanteReal: 0,
             sugeridoComprar: 0,
             proveedorNombre: '',
             proveedorTelefono: '',
           });
         }

         const fila = mapa.get(claveMat)!;
         fila.requeridoPedidos = Math.round((fila.requeridoPedidos + (Number(ins.cantidadPorPar) || 0) * (Number(sub.cantidad) || 0)) * 100) / 100;
       }
     }
   }


      const todasLineas: LineaExplosion[] = [];
      for (const fila of mapa.values()) {
        const faltantePedidos = Math.max(0, fila.requeridoPedidos - fila.stockActual);
        const stockRestanteTrasPedidos = Math.max(0, fila.stockActual - fila.requeridoPedidos);
        const reposicionMinimo = Math.max(0, fila.stockMinimo - stockRestanteTrasPedidos);

        fila.faltanteReal = Math.round(faltantePedidos * 100) / 100;
        fila.sugeridoComprar = Math.round((faltantePedidos + reposicionMinimo) * 100) / 100;

        if (fila.requeridoPedidos > 0 || fila.sugeridoComprar > 0) {
          todasLineas.push(fila);
        }
      }

      todasLineas.sort((a, b) => b.sugeridoComprar - a.sugeridoComprar);

      const soloComprar = todasLineas.filter(x => x.sugeridoComprar > 0);
      const totalParesPendientes = pendientes.reduce((acc, p) => acc + (Number(p.cantidad) || 0), 0);

      return {
        pedidosPendientesCount: pendientes.length,
        totalParesPendientes,
        itemsAComprarCount: soloComprar.length,
        todosCount: todasLineas.length,
        lineas: filtroActual === 'comprar' ? soloComprar : todasLineas,
      };
    }),
  );

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  cambiarFiltro(f: 'comprar' | 'todos') {
    this.filtro = f;
    this.filtro$.next(f);
  }

  private buscarReferencia(p: Pedido, referencias: Referencia[]): Referencia | undefined {
    const clave = slug(p.modeloId || p.modelo);
    return referencias.find(r => r.modeloId === clave || slug(r.modelo) === clave);
  }

  private buscarProveedor(m: Material, proveedores: Proveedor[]): Proveedor | undefined {
    const raw = m as Material & { proveedorId?: string; proveedor?: string };
    if (raw.proveedorId) return proveedores.find(p => p.id === raw.proveedorId);
    if (raw.proveedor) return proveedores.find(p => p.nombre.trim().toLowerCase() === raw.proveedor!.trim().toLowerCase());
    return undefined;
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  pedirPorWhatsApp(item: LineaExplosion) {
    const tel = item.proveedorTelefono.replace(/\D/g, '');
    if (!tel) return;
    const msg = [
      `Hola *${item.proveedorNombre}*, te saludamos de *Calzado Sacha*.`,
      `Necesitamos cotizar / solicitar reposición de:`,
      `• *Material:* ${item.materialNombre}`,
      `• *Cantidad requerida:* ${item.sugeridoComprar} ${item.unidad}`,
      `Quedamos atentos a disponibilidad y tiempo de entrega.`,
    ].join('\n');

    window.open(`https://wa.me{tel}?text=${encodeURIComponent(msg)}`, '_blank');
  }
}
