import { AsyncPipe, DecimalPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonMenuButton, IonCard, IonCardHeader, IonCardTitle,
  IonCardSubtitle, IonCardContent, IonButton,
} from '@ionic/angular/standalone';
import { combineLatest, map } from 'rxjs';

import { ETAPAS, etapaDe, slug } from '../config/etapas';
import {DataService} from '../services/data.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [AsyncPipe, DecimalPipe, RouterLink, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonMenuButton, IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle, IonCardContent, IonButton],
  template: `
    <ion-header><ion-toolbar>
      <ion-buttons slot="start"><ion-menu-button /></ion-buttons>
      <ion-title>Panel de Control · Calzado Sacha</ion-title>
    </ion-toolbar></ion-header>
    <ion-content class="ion-padding">
      @if (vm$ | async; as vm) {
        <!-- 1. INDICADORES FINANCIEROS -->
        <div style="font-size:15px; font-weight:700; margin-bottom:8px;">Resumen Financiero</div>
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:12px; margin-bottom:18px;">
          <ion-card style="margin:0;">
            <ion-card-content>
              <div style="font-size:12px; opacity:0.75;">TOTAL VENDIDO (ACTIVOS / ENTREGADOS)</div>
              <div style="font-size:22px; font-weight:800; margin-top:4px;">\${{ vm.totalVendido | number:'1.0-2' }}</div>
              <div style="font-size:12px; margin-top:4px; opacity:0.8;">{{ vm.totalParesPedidos }} pares en {{ vm.cantidadPedidos }} pedidos</div>
            </ion-card-content>
          </ion-card>

          <ion-card style="margin:0;">
            <ion-card-content>
              <div style="font-size:12px; opacity:0.75;">COBRADO EN ABONOS</div>
              <div style="font-size:22px; font-weight:800; color:#1e8449; margin-top:4px;">\${{ vm.totalCobrado | number:'1.0-2' }}</div>
              <div style="font-size:12px; margin-top:4px; opacity:0.8;">Ingresos recibidos</div>
            </ion-card-content>
          </ion-card>

          <ion-card style="margin:0;">
            <ion-card-content>
              <div style="font-size:12px; opacity:0.75;">CUENTAS POR COBRAR (SALDOS)</div>
              <div style="font-size:22px; font-weight:800; margin-top:4px;" [style.color]="vm.porCobrar > 0 ? '#c0392b' : '#1e8449'">
                \${{ vm.porCobrar | number:'1.0-2' }}
              </div>
              <div style="font-size:12px; margin-top:4px; opacity:0.8;">Pendiente de clientes</div>
            </ion-card-content>
          </ion-card>

          <ion-card style="margin:0;">
            <ion-card-content>
              <div style="font-size:12px; opacity:0.75;">UTILIDAD BRUTA PROYECTADA</div>
              <div style="font-size:22px; font-weight:800; color:#b03a5b; margin-top:4px;">\${{ vm.utilidadEstimada | number:'1.0-2' }}</div>
              <div style="font-size:12px; margin-top:4px; opacity:0.8;">Ventas menos costo de ficha</div>
            </ion-card-content>
          </ion-card>
        </div>

        <!-- 2. ESTADO DE FÁBRICA POR ETAPA -->
        <ion-card style="margin:0 0 18px 0;">
          <ion-card-header>
            <ion-card-title>Producción Activa en Taller ({{ vm.paresEnTaller }} pares)</ion-card-title>
            <ion-card-subtitle>{{ vm.ordenesActivasCount }} órdenes en curso distribuidas por estación</ion-card-subtitle>
          </ion-card-header>
          <ion-card-content>
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(135px, 1fr)); gap:10px;">
              @for (et of vm.etapasResumen; track et.id) {
                <div style="border:1px solid #eee; border-radius:10px; padding:10px; text-align:center; background:#fafafa;">
                  <div style="font-size:12px; font-weight:600; opacity:0.8;">{{ et.nombre }}</div>
                  <div style="font-size:20px; font-weight:800; margin-top:4px; color:#b03a5b;">{{ et.pares }}</div>
                  <div style="font-size:11px; opacity:0.7;">{{ et.ordenes }} orden(es)</div>
                </div>
              }
            </div>
            <div style="margin-top:12px;">
              <ion-button size="small" fill="outline" routerLink="/ordenes">Ir a Órdenes de producción</ion-button>
            </div>
          </ion-card-content>
        </ion-card>

        <!-- 3. TOP MODELOS MÁS VENDIDOS Y PRODUCTIVIDAD POR OPERARIO -->
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(290px, 1fr)); gap:14px; margin-bottom:18px;">
          <ion-card style="margin:0;">
            <ion-card-header>
              <ion-card-title>Top Modelos Más Vendidos</ion-card-title>
              <ion-card-subtitle>Ranking por cantidad de pares pedidos</ion-card-subtitle>
            </ion-card-header>
            <ion-card-content>
              @if (!vm.topModelos.length) {
                <p style="font-size:13px; opacity:0.75;">Aún no hay pedidos registrados para calcular el ranking.</p>
              }
              @for (m of vm.topModelos; track m.modelo; let i = $index) {
                <div style="margin-bottom:10px;">
                  <div style="display:flex; justify-content:space-between; font-size:13px; margin-bottom:3px;">
                    <span><strong>#{{ i + 1 }} {{ m.modelo }}</strong></span>
                    <span><strong>{{ m.pares }} pares</strong> (\${{ m.ingresos | number:'1.0-0' }})</span>
                  </div>
                  <div style="width:100%; height:8px; background:#f0f0f0; border-radius:6px; overflow:hidden;">
                    <div [style.width.%]="m.porcentaje" style="height:100%; background:#b03a5b; border-radius:6px;"></div>
                  </div>
                </div>
              }
            </ion-card-content>
          </ion-card>

          <ion-card style="margin:0;">
            <ion-card-header>
              <ion-card-title>Productividad por Operario</ion-card-title>
              <ion-card-subtitle>Pares terminados y aprobados en taller (últimos 30 días)</ion-card-subtitle>
            </ion-card-header>
            <ion-card-content>
              @if (!vm.rankingOperarios.length) {
                <p style="font-size:13px; opacity:0.75;">Aún no hay vales/tareas terminadas en los últimos 30 días.</p>
              }
              @for (op of vm.rankingOperarios; track op.uid; let i = $index) {
                <div style="margin-bottom:10px;">
                  <div style="display:flex; justify-content:space-between; font-size:13px; margin-bottom:3px;">
                    <span><strong>#{{ i + 1 }} {{ op.nombre }}</strong> <span style="opacity:0.75;">({{ op.etapaPrincipal }})</span></span>
                    <span><strong style="color:#1e8449;">{{ op.pares }} pares</strong> · {{ op.tareas }} tarea(s)</span>
                  </div>
                  <div style="width:100%; height:8px; background:#f0f0f0; border-radius:6px; overflow:hidden;">
                    <div [style.width.%]="op.porcentaje" style="height:100%; background:#1e8449; border-radius:6px;"></div>
                  </div>
                </div>
              }
              <div style="margin-top:10px;">
                <ion-button size="small" fill="outline" routerLink="/nomina">Ver liquidación de nómina</ion-button>
              </div>
            </ion-card-content>
          </ion-card>
        </div>

        <!-- 4. ENTREGAS PRÓXIMAS Y ALERTAS DE ALMACÉN -->
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(280px, 1fr)); gap:14px;">
          <ion-card style="margin:0;">
            <ion-card-header>
              <ion-card-title>Entregas Próximas o Vencidas ({{ vm.entregasUrgentes.length }})</ion-card-title>
              <ion-card-subtitle>Pedidos sin entregar con fecha en los próximos 7 días</ion-card-subtitle>
            </ion-card-header>
            <ion-card-content>
              @if (!vm.entregasUrgentes.length) {
                <p style="font-size:13px; opacity:0.75;">No hay entregas urgentes pendientes esta semana.</p>
              }
              @for (p of vm.entregasUrgentes; track p.id) {
                <div style="padding:6px 0; border-bottom:1px solid #eee; display:flex; justify-content:space-between; align-items:center; gap:8px; font-size:13px;">
                  <div>
                    <strong>{{ p.modelo }}{{ p.color ? ' · ' + p.color : '' }}</strong> ({{ p.cantidad }} pares)<br>
                    <span style="opacity:0.8;">{{ p.cliente }}</span>
                  </div>
                  <span class="tag" [class.crit]="p.vencido" [class.low]="!p.vencido">{{ p.fechaEntrega }}</span>
                </div>
              }
              <div style="margin-top:10px;">
                <ion-button size="small" fill="outline" routerLink="/pedidos">Ver todos los pedidos</ion-button>
              </div>
            </ion-card-content>
          </ion-card>

          <ion-card style="margin:0;">
            <ion-card-header>
              <ion-card-title>Alertas de Almacén ({{ vm.materialesBajos.length }})</ion-card-title>
              <ion-card-subtitle>Materiales en stock mínimo o agotados</ion-card-subtitle>
            </ion-card-header>
            <ion-card-content>
              @if (!vm.materialesBajos.length) {
                <p style="font-size:13px; opacity:0.75;">Todo el inventario está por encima del stock mínimo.</p>
              }
              @for (m of vm.materialesBajos; track m.id) {
                <div style="padding:6px 0; border-bottom:1px solid #eee; display:flex; justify-content:space-between; align-items:center; gap:8px; font-size:13px;">
                  <span><strong>{{ m.nombre }}</strong> (Mín: {{ m.stockMinimo }})</span>
                  <span class="tag" [class.crit]="+m.stockActual <= 0" [class.low]="+m.stockActual > 0">
                    {{ m.stockActual }} {{ m.unidad }}
                  </span>
                </div>
              }
              <div style="margin-top:10px;">
                <ion-button size="small" fill="outline" routerLink="/materiales">Ir a Almacén</ion-button>
              </div>
            </ion-card-content>
          </ion-card>
        </div>
      }
    </ion-content>`,
})
export class DashboardPage {
  private data = inject(DataService);

  vm$ = combineLatest([
    this.data.pedidos$(),
    this.data.ordenes$(),
    this.data.materiales$(),
    this.data.referencias$(),
    this.data.tareas$(),
  ]).pipe(
    map(([pedidos, ordenes, materiales, referencias, tareas]) => {
      const pedidosValidos = pedidos.filter(p => p.estado !== 'cancelado');

      let totalVendido = 0;
      let totalCobrado = 0;
      let costoTotalEstimado = 0;
      let totalParesPedidos = 0;

      const mapaModelos = new Map<string, { modelo: string; pares: number; ingresos: number }>();

      for (const p of pedidosValidos) {
        const cant = Number(p.cantidad) || 0;
        const venta = Number(p.totalPedido) || (Number(p.precioUnitario) || 0) * cant;
        const pagado = Number(p.montoPagado) || 0;

        totalParesPedidos += cant;
        totalVendido += venta;
        totalCobrado += pagado;

        const subItems = p.items?.length
          ? p.items
          : [{ modelo: p.modelo, modeloId: p.modeloId, color: p.color ?? '', talla: p.talla, cantidad: cant, precioUnitario: Number(p.precioUnitario) || 0, subtotal: venta }];

        for (const sub of subItems) {
          const subCant = Number(sub.cantidad) || 0;
          const subVenta = Number(sub.subtotal) || (Number(sub.precioUnitario) || 0) * subCant;
          const claveMod = slug(sub.modeloId || sub.modelo);
          const refMod = referencias.find(r => r.modeloId === claveMod || slug(r.modelo) === claveMod);
          const costoPar = refMod
            ? (refMod.costosProduccion ?? []).reduce((a, b) => a + (Number(b.valor) || 0), 0)
              + (refMod.manoObra ?? []).reduce((a, b) => a + (Number(b.valor) || 0), 0)
            : 0;

          costoTotalEstimado += costoPar * subCant;

          const actualMod = mapaModelos.get(claveMod) ?? { modelo: sub.modelo, pares: 0, ingresos: 0 };
          actualMod.pares += subCant;
          actualMod.ingresos += subVenta;
          mapaModelos.set(claveMod, actualMod);
        }
      }

      const listaModelos = [...mapaModelos.values()]
        .sort((a, b) => b.pares - a.pares)
        .slice(0, 6);
      const maxParesModelo = listaModelos[0]?.pares || 1;
      const topModelos = listaModelos.map(m => ({
        ...m,
        porcentaje: Math.max(8, Math.round((m.pares / maxParesModelo) * 100)),
      }));

      // Productividad por operario en últimos 30 días
      const hace30Dias = Date.now() - 30 * 24 * 60 * 60 * 1000;
      const mapaOperarios = new Map<string, { uid: string; nombre: string; pares: number; tareas: number; etapaPrincipal: string }>();

      for (const t of tareas) {
        if (t.estado !== 'terminada') continue;
        const fin = t.fechaFin || t.fechaAsignacion || 0;
        if (fin < hace30Dias) continue;

        const pares = Number(t.cantidadHecha) || Number(t.cantidadAsignada) || 0;
        const actualOp = mapaOperarios.get(t.asignadoA) ?? {
          uid: t.asignadoA,
          nombre: t.asignadoNombre || 'Operario',
          pares: 0,
          tareas: 0,
          etapaPrincipal: etapaDe(t.etapa)?.nombre ?? t.etapa,
        };
        actualOp.pares += pares;
        actualOp.tareas += 1;
        mapaOperarios.set(t.asignadoA, actualOp);
      }

      const listaOperarios = [...mapaOperarios.values()]
        .sort((a, b) => b.pares - a.pares)
        .slice(0, 8);
      const maxParesOp = listaOperarios[0]?.pares || 1;
      const rankingOperarios = listaOperarios.map(op => ({
        ...op,
        porcentaje: Math.max(8, Math.round((op.pares / maxParesOp) * 100)),
      }));

      const porCobrar = Math.max(0, totalVendido - totalCobrado);
      const utilidadEstimada = totalVendido - costoTotalEstimado;

      const ordenesActivas = ordenes.filter(o => o.estado === 'activa');
      const paresEnTaller = ordenesActivas.reduce((acc, o) => acc + (Number(o.cantidad) || 0), 0);

      const etapasResumen = ETAPAS.map(et => {
        const deEtapa = ordenesActivas.filter(o => o.etapa === et.id);
        return {
          id: et.id,
          nombre: et.nombre,
          ordenes: deEtapa.length,
          pares: deEtapa.reduce((acc, o) => acc + (Number(o.cantidad) || 0), 0),
        };
      });

      const hoy = new Date();
      hoy.setHours(0, 0, 0, 0);
      const limite7Dias = new Date(hoy);
      limite7Dias.setDate(hoy.getDate() + 7);

      const entregasUrgentes = pedidosValidos
        .filter(p => p.estado !== 'entregado' && p.fechaEntrega)
        .map(p => {
          const fecha = new Date(p.fechaEntrega + 'T00:00:00');
          return {
            ...p,
            fechaObj: fecha,
            vencido: !isNaN(fecha.getTime()) && fecha < hoy,
          };
        })
        .filter(p => !isNaN(p.fechaObj.getTime()) && p.fechaObj <= limite7Dias)
        .sort((a, b) => a.fechaObj.getTime() - b.fechaObj.getTime());

      const materialesBajos = materiales.filter(m => +m.stockActual <= +m.stockMinimo);

      return {
        totalVendido,
        totalCobrado,
        porCobrar,
        utilidadEstimada,
        totalParesPedidos,
        cantidadPedidos: pedidosValidos.length,
        ordenesActivasCount: ordenesActivas.length,
        paresEnTaller,
        etapasResumen,
        topModelos,
        rankingOperarios,
        entregasUrgentes,
        materialesBajos,
      };
    }),
  );
}
