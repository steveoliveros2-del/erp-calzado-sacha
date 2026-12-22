import { AsyncPipe, DatePipe, DecimalPipe } from '@angular/common';
import type { ElementRef} from '@angular/core';
import { Component, ViewChild, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonMenuButton, IonCard, IonCardHeader, IonCardTitle,
  IonCardSubtitle, IonCardContent, IonItem, IonInput, IonButton, IonSelect, IonSelectOption, IonCheckbox, AlertController,
} from '@ionic/angular/standalone';
import { BehaviorSubject, combineLatest, map } from 'rxjs';

import { ETAPAS, etapaDe, slug } from '../config/etapas';
import type { Orden, Referencia, Tarea } from '../models';
import { DataService } from '../services/data.service';
import { PdfService } from '../services/pdf.service';

interface FilaLiquidacion {
  tarea: Tarea;
  modelo: string;
  etapaNombre: string;
  pares: number;
  tarifaUnitaria: number;
  subtotal: number;
  fechaFin: number;
}

@Component({
  selector: 'app-nomina',
  standalone: true,
  imports: [AsyncPipe, DatePipe, DecimalPipe, FormsModule, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonMenuButton, IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle, IonCardContent, IonItem, IonInput, IonButton, IonSelect, IonSelectOption, IonCheckbox],
  template: `
    <ion-header><ion-toolbar>
      <ion-buttons slot="start"><ion-menu-button /></ion-buttons>
      <ion-title>Recepción de Vales y Nómina</ion-title>
    </ion-toolbar></ion-header>
    <ion-content class="ion-padding">
      <!-- LECTOR DE VALES POR CÓDIGO DE BARRAS -->
      <ion-card style="border-left: 4px solid #b03a5b; margin-bottom: 16px;">
        <ion-card-content>
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
            <strong style="font-size:15px;">Recepción de Vales Físicos (Pistola Escáner / Código)</strong>
            <div style="display:flex; align-items:center; gap:6px; font-size:13px;">
              <ion-checkbox [(ngModel)]="recibirLoteCompleto" />
              <span>Recibir lote completo</span>
            </div>
          </div>

          <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
            <input
              #inputScanner
              type="text"
              [(ngModel)]="codigoEscaneado"
              (keyup.enter)="procesarVale()"
              placeholder="Haz clic aquí y escanea el código de barras del vale..."
              style="flex:1; min-width:240px; padding:10px 12px; font-size:15px; font-weight:600; border:2px solid #b03a5b; border-radius:8px; background:#fff;"
            />
            <ion-button (click)="procesarVale()">Validar Vale</ion-button>
          </div>

          @if (avisoScanner) {
            <div
              style="margin-top:10px; padding:10px 12px; border-radius:8px; font-size:13px; font-weight:600;"
              [style.background]="avisoScanner.tipo === 'ok' ? '#eafaf1' : '#fdedec'"
              [style.color]="avisoScanner.tipo === 'ok' ? '#1e8449' : '#c0392b'"
              [style.border]="avisoScanner.tipo === 'ok' ? '1px solid #a9dfbf' : '1px solid #f5b7b1'"
            >
              {{ avisoScanner.mensaje }}
            </div>
          }
        </ion-card-content>
      </ion-card>

      @if (vm$ | async; as vm) {
        <!-- FILTRO DE LIQUIDACIÓN -->
        <ion-card><ion-card-content>
          <strong>Filtro de Liquidación de Taller</strong>
          <ion-item><ion-select label="Operario" labelPlacement="floating" [ngModel]="operarioSel" (ngModelChange)="cambiarOperario($event)">
            <ion-select-option value="">Todos los operarios</ion-select-option>
            @for (u of vm.operarios; track u.uid) {
              <ion-select-option [value]="u.uid">{{ u.nombre || 'Sin nombre' }} ({{ u.rol }})</ion-select-option>
            }
          </ion-select></ion-item>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <ion-item><ion-input label="Desde" labelPlacement="stacked" type="date" [ngModel]="fechaDesde" (ngModelChange)="cambiarDesde($event)" /></ion-item>
            <ion-item><ion-input label="Hasta" labelPlacement="stacked" type="date" [ngModel]="fechaHasta" (ngModelChange)="cambiarHasta($event)" /></ion-item>
          </div>
        </ion-card-content></ion-card>

        <!-- LISTADO DE LIQUIDACIÓN -->
        <ion-card>
          <ion-card-header>
            <ion-card-title>Total a Pagar: \${{ totalLiquidacion(vm.filas) | number:'1.0-2' }}</ion-card-title>
            <ion-card-subtitle>{{ vm.totalPares }} pares terminados en {{ vm.filas.length }} vale(s) aprobado(s)</ion-card-subtitle>
          </ion-card-header>
          <ion-card-content>
            @if (!vm.filas.length) {
              <p style="font-size:13px; opacity:0.75;">No hay vales terminados en este rango de fechas para el filtro seleccionado.</p>
            }

            @for (f of vm.filas; track f.tarea.id) {
              <div style="padding:10px 0; border-bottom:1px solid #eee; display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
                <div style="flex:1; min-width:200px;">
                  <strong>{{ f.tarea.asignadoNombre }}</strong> · <span class="tag">{{ f.etapaNombre }}</span>
                  <div style="font-size:13px; margin-top:4px;">{{ f.tarea.ordenLabel }} · <strong>{{ f.pares }} pares</strong></div>
                  <div style="font-size:11px; opacity:0.7;">Recibido: {{ f.fechaFin | date:'dd/MM/yyyy HH:mm' }}</div>
                </div>

                <div style="display:flex; align-items:center; gap:8px;">
                  <div style="width:105px;">
                    <div style="font-size:11px; opacity:0.7;">Tarifa / par</div>
                    <input
                      type="number"
                      min="0"
                      [ngModel]="tarifasManuales[f.tarea.id!] ?? f.tarifaUnitaria"
                      (ngModelChange)="tarifasManuales[f.tarea.id!] = +$event"
                      style="width:100%; border:1px solid #ccc; border-radius:6px; padding:4px 6px; font-weight:600; text-align:right;"
                    />
                  </div>
                  <div style="text-align:right; min-width:85px;">
                    <div style="font-size:11px; opacity:0.7;">Subtotal</div>
                    <strong style="font-size:15px; color:#1e8449;">\${{ subtotalFila(f) | number:'1.0-2' }}</strong>
                  </div>
                </div>
              </div>
            }

            @if (vm.filas.length) {
              <div style="margin-top:14px;">
                <ion-button size="small" fill="outline" (click)="imprimirComprobante(vm.filas, vm.nombreOperarioSel)">
                  Imprimir Comprobante de Pago (PDF)
                </ion-button>
              </div>
            }
          </ion-card-content>
        </ion-card>
      }
    </ion-content>`,
})
export class NominaPage {
  @ViewChild('inputScanner') inputScanner?: ElementRef<HTMLInputElement>;
  private data = inject(DataService);
  private pdf = inject(PdfService);
  private alert = inject(AlertController);

  private todasTareas = toSignal(this.data.tareas$(), { initialValue: [] });
  private todasOrdenes = toSignal(this.data.ordenes$(), { initialValue: [] });
  private todasReferencias = toSignal(this.data.referencias$(), { initialValue: [] });

  codigoEscaneado = '';
  recibirLoteCompleto = true;
  avisoScanner: { tipo: 'ok' | 'error'; mensaje: string } | null = null;

  operarioSel = '';
  fechaDesde = this.inicioSemanaISO();
  fechaHasta = this.hoyISO();
  tarifasManuales: Record<string, number> = {};

  private filtro$ = new BehaviorSubject({
    uid: this.operarioSel,
    desde: this.fechaDesde,
    hasta: this.fechaHasta,
  });

  vm$ = combineLatest([
    this.data.tareas$(),
    this.data.ordenes$(),
    this.data.referencias$(),
    this.data.usuarios$(),
    this.filtro$,
  ]).pipe(
    map(([tareas, ordenes, referencias, usuarios, filtro]) => {
      const operarios = usuarios.filter(u => !['dueno', 'supervisor', 'ventas', 'almacen', 'visor'].includes(u.rol));
      const msDesde = filtro.desde ? new Date(filtro.desde + 'T00:00:00').getTime() : 0;
      const msHasta = filtro.hasta ? new Date(filtro.hasta + 'T23:59:59').getTime() : Number.MAX_SAFE_INTEGER;

      const filas: FilaLiquidacion[] = tareas
        .filter(t => t.estado === 'terminada')
        .filter(t => !filtro.uid || t.asignadoA === filtro.uid)
        .filter(t => {
          const fin = t.fechaFin || t.fechaAsignacion || 0;
          return fin >= msDesde && fin <= msHasta;
        })
        .sort((a, b) => (b.fechaFin || 0) - (a.fechaFin || 0))
        .map(t => {
          const orden = ordenes.find(o => o.id === t.ordenId);
          const tarifa = this.buscarTarifaMO(t.etapa, orden, referencias);
          const pares = Number(t.cantidadHecha) || Number(t.cantidadAsignada) || 0;
          return {
            tarea: t,
            modelo: orden?.modelo ?? t.ordenLabel,
            etapaNombre: etapaDe(t.etapa)?.nombre ?? t.etapa,
            pares,
            tarifaUnitaria: tarifa,
            subtotal: Math.round(pares * tarifa * 100) / 100,
            fechaFin: t.fechaFin || t.fechaAsignacion || Date.now(),
          };
        });

      const totalPares = filas.reduce((acc, f) => acc + f.pares, 0);
      const nombreOperarioSel = filtro.uid
        ? (usuarios.find(u => u.uid === filtro.uid)?.nombre ?? 'Operario')
        : 'Todos los operarios';

      return { operarios, filas, totalPares, nombreOperarioSel };
    }),
  );

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  async procesarVale() {
    const raw = this.codigoEscaneado.trim().toUpperCase();
    this.codigoEscaneado = '';
    if (!raw) return;

    const tarea = this.todasTareas().find(t =>
      (t.id ?? '').toUpperCase() === raw || (t.id ?? '').toUpperCase().startsWith(raw),
    );

    if (!tarea || !tarea.id) {
      this.avisoScanner = {
        tipo: 'error',
        mensaje: `⚠️ Código "${raw}" no encontrado. Verifica que la etapa esté asignada a un operario en Órdenes de producción.`,
      };
      this.enfocarScanner();
      return;
    }

    if (tarea.estado === 'terminada') {
      const fechaCobro = tarea.fechaFin ? new Date(tarea.fechaFin).toLocaleString('es-CO') : 'anteriormente';
      this.avisoScanner = {
        tipo: 'error',
        mensaje: `⛔ VALE DUPLICADO: Este vale de ${tarea.asignadoNombre} (${etapaDe(tarea.etapa)?.nombre ?? tarea.etapa}) ya fue recibido el ${fechaCobro}.`,
      };
      this.enfocarScanner();
      return;
    }

    const asignados = Number(tarea.cantidadAsignada) || 0;
    const hechosPrevios = Number(tarea.cantidadHecha) || 0;
    const pendientes = Math.max(0, asignados - hechosPrevios);

    if (this.recibirLoteCompleto) {
      this.confirmarRecepcionTarea(tarea, asignados);
    } else {
      const prompt = await this.alert.create({
        header: `Entrega parcial · ${tarea.asignadoNombre}`,
        subHeader: `${etapaDe(tarea.etapa)?.nombre ?? tarea.etapa} · Pendientes: ${pendientes} pares`,
        inputs: [
          { name: 'pares', type: 'number', value: pendientes, placeholder: 'Pares recibidos ahora' },
        ],
        buttons: [
          { text: 'Cancelar', role: 'cancel', handler: () => this.enfocarScanner() },
          {
            text: 'Registrar pares',
            handler: (d: { pares: string }) => {
              const cant = Number(d.pares);
              if (!cant || cant <= 0) return false;
              const nuevoTotal = Math.min(asignados, hechosPrevios + cant);
              this.confirmarRecepcionTarea(tarea, nuevoTotal);
              return true;
            },
          },
        ],
      });
      await prompt.present();
    }
  }

  private confirmarRecepcionTarea(tarea: Tarea, nuevoTotalHecho: number) {
    const asignados = Number(tarea.cantidadAsignada) || 0;
    const seTermino = nuevoTotalHecho >= asignados;
    const etapaNombre = etapaDe(tarea.etapa)?.nombre ?? tarea.etapa;

    this.data.actualizarTarea(tarea.id!, {
      cantidadHecha: nuevoTotalHecho,
      ...(seTermino ? { estado: 'terminada', fechaFin: Date.now() } : { estado: 'en_proceso' }),
    });

    if (seTermino) {
      this.verificarAvanceOrden(tarea, nuevoTotalHecho);
      const orden = this.todasOrdenes().find(o => o.id === tarea.ordenId);
      const tarifa = this.buscarTarifaMO(tarea.etapa, orden, this.todasReferencias());
      const monto = Math.round(nuevoTotalHecho * tarifa * 100) / 100;

      this.avisoScanner = {
        tipo: 'ok',
        mensaje: `✓ Vale aprobado: ${tarea.asignadoNombre} · ${etapaNombre} (${nuevoTotalHecho}/${asignados} pares)${monto > 0 ? ' → +$' + monto.toLocaleString('es-CO') : ''}`,
      };
    } else {
      this.avisoScanner = {
        tipo: 'ok',
        mensaje: `✓ Avance parcial registrado: ${tarea.asignadoNombre} · ${etapaNombre} (${nuevoTotalHecho}/${asignados} pares). Faltan ${asignados - nuevoTotalHecho} pares.`,
      };
    }

    this.enfocarScanner();
  }

  private verificarAvanceOrden(t: Tarea, cantidadFinalTarea: number) {
    const orden = this.todasOrdenes().find(x => x.id === t.ordenId);
    if (!orden || !orden.id || orden.estado !== 'activa' || orden.etapa !== t.etapa) return;

    const hechasOtrasTareas = this.todasTareas()
      .filter(x => x.ordenId === orden.id && x.etapa === t.etapa && x.id !== t.id && x.estado === 'terminada')
      .reduce((acc, x) => acc + (Number(x.cantidadHecha) || 0), 0);

    if (hechasOtrasTareas + cantidadFinalTarea >= orden.cantidad) {
      const idxActual = ETAPAS.findIndex(e => e.id === orden.etapa);
      const siguienteEtapa = idxActual >= 0 ? ETAPAS[idxActual + 1] : undefined;

      if (siguienteEtapa) {
        this.data.actualizarOrden(orden.id, { etapa: siguienteEtapa.id });
      } else {
        this.data.actualizarOrden(orden.id, { estado: 'terminada' });
        if (orden.pedidoId) {
          this.data.estadoPedido(orden.pedidoId, 'listo_entrega');
        }
      }
    }
  }

  private enfocarScanner() {
    setTimeout(() => this.inputScanner?.nativeElement.focus(), 100);
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  cambiarOperario(uid: string) {
    this.operarioSel = uid;
    this.emitirFiltro();
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  cambiarDesde(desde: string) {
    this.fechaDesde = desde;
    this.emitirFiltro();
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  cambiarHasta(hasta: string) {
    this.fechaHasta = hasta;
    this.emitirFiltro();
  }

  private emitirFiltro() {
    this.filtro$.next({ uid: this.operarioSel, desde: this.fechaDesde, hasta: this.fechaHasta });
  }

  subtotalFila(f: FilaLiquidacion): number {
    const tarifa = this.tarifasManuales[f.tarea.id!] ?? f.tarifaUnitaria;
    return Math.round(f.pares * (Number(tarifa) || 0) * 100) / 100;
  }

  totalLiquidacion(filas: FilaLiquidacion[]): number {
    return Math.round(filas.reduce((acc, f) => acc + this.subtotalFila(f), 0) * 100) / 100;
  }

  private buscarTarifaMO(etapaId: string, orden: Orden | undefined, referencias: Referencia[]): number {
    if (!orden) return 0;
    const clave = slug(orden.modeloId || orden.modelo);
    const ref = referencias.find(r => r.modeloId === clave || slug(r.modelo) === clave);
    if (!ref?.manoObra?.length) return 0;

    const palabrasClave: Record<string, string[]> = {
      corte: ['corte', 'cortar'],
      guarnicion: ['guarnic', 'armado', 'costura', 'aparado'],
      emplantillado: ['emplantill'],
      montado: ['monta'],
      soladura: ['solad', 'pegado', 'pega', 'suela'],
      acabado: ['acaba', 'forrado', 'termina', 'empaque'],
    };

    const claves = palabrasClave[etapaId] ?? [etapaId];
    const rubro = ref.manoObra.find(m => claves.some(c => m.detalle.toLowerCase().includes(c)));
    return rubro ? Number(rubro.valor) || 0 : 0;
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  imprimirComprobante(filas: FilaLiquidacion[], nombreOperario: string) {
    const datos = filas.map(f => ({
      fechaFin: f.fechaFin,
      operario: f.tarea.asignadoNombre,
      etapaNombre: f.etapaNombre,
      ordenLabel: f.tarea.ordenLabel,
      pares: f.pares,
      tarifa: Number(this.tarifasManuales[f.tarea.id!] ?? f.tarifaUnitaria) || 0,
      subtotal: this.subtotalFila(f),
    }));
    this.pdf.imprimirComprobanteNomina(datos, nombreOperario, this.fechaDesde, this.fechaHasta);
  }

  private hoyISO(): string {
    return new Date().toISOString().slice(0, 10);
  }

  private inicioSemanaISO(): string {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().slice(0, 10);
  }
}
