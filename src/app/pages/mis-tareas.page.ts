import { AsyncPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonMenuButton, IonCard, IonCardHeader, IonCardTitle,
  IonCardSubtitle, IonCardContent, IonItem, IonInput, IonButton, IonSegment, IonSegmentButton, IonLabel,
} from '@ionic/angular/standalone';
import { filter, map, switchMap } from 'rxjs';

import { ETAPAS, etapaDe, slug } from '../config/etapas';
import type { Tarea, Usuario } from '../models';
import { AuthService } from '../services/auth.service';
import { DataService } from '../services/data.service';

@Component({
  selector: 'app-mis-tareas',
  standalone: true,
  imports: [AsyncPipe, DatePipe, DecimalPipe, FormsModule, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonMenuButton, IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle, IonCardContent, IonItem, IonInput, IonButton, IonSegment, IonSegmentButton, IonLabel],
  template: `
    <ion-header><ion-toolbar>
      <ion-buttons slot="start"><ion-menu-button /></ion-buttons>
      <ion-title>Mis tareas</ion-title>
    </ion-toolbar></ion-header>
    <ion-content class="ion-padding">
      @if (vm$ | async; as vm) {
        <!-- BILLETERA / RESUMEN DE GANANCIAS DEL OPERARIO -->
        <ion-card style="margin:0 0 14px 0; border-left:4px solid #1e8449;">
          <ion-card-content>
            <div style="font-size:12px; font-weight:700; text-transform:uppercase; color:#1e8449; margin-bottom:8px;">
              Mi Billetera de Producción (Destajo)
            </div>
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(140px, 1fr)); gap:10px;">
              <div style="background:#f4fbf7; border-radius:8px; padding:10px;">
                <div style="font-size:11px; opacity:0.75;">ÚLTIMOS 7 DÍAS</div>
                <div style="font-size:19px; font-weight:800; color:#1e8449; margin-top:2px;">\${{ vm.ganadoSemana | number:'1.0-2' }}</div>
                <div style="font-size:11px; opacity:0.8;">{{ vm.paresSemana }} pares terminados</div>
              </div>
              <div style="background:#f8f9fa; border-radius:8px; padding:10px;">
                <div style="font-size:11px; opacity:0.75;">ÚLTIMOS 30 DÍAS</div>
                <div style="font-size:19px; font-weight:800; color:#b03a5b; margin-top:2px;">\${{ vm.ganadoMes | number:'1.0-2' }}</div>
                <div style="font-size:11px; opacity:0.8;">{{ vm.paresMes }} pares terminados</div>
              </div>
            </div>
          </ion-card-content>
        </ion-card>

        <ion-segment [(ngModel)]="filtroEstado" style="margin-bottom:14px;">
          <ion-segment-button value="activas"><ion-label>Pendientes / En proceso ({{ vm.activas.length }})</ion-label></ion-segment-button>
          <ion-segment-button value="terminadas"><ion-label>Terminadas / Entregadas ({{ vm.terminadas.length }})</ion-label></ion-segment-button>
        </ion-segment>

        @if (filtroEstado === 'activas') {
          @if (!vm.activas.length) { <p>No tienes tareas pendientes ni en proceso.</p> }
          @for (t of vm.activas; track t.id) {
            <ion-card>
              @if (fotoDeTarea(t); as foto) {
                <div style="width:100%; background:#fafafa; border-bottom:1px solid #eee; display:flex; justify-content:center; align-items:center; padding:8px;">
                  <img [src]="foto" [alt]="t.ordenLabel" style="width:100%; max-height:190px; object-fit:contain; border-radius:8px;" />
                </div>
              }
              <ion-card-header>
                <ion-card-title>{{ tituloTarea(t) }}</ion-card-title>
                <ion-card-subtitle>{{ nombreEtapa(t.etapa) }} · Avance: <strong>{{ +(t.cantidadHecha || 0) }} / {{ t.cantidadAsignada }} pares</strong></ion-card-subtitle>
              </ion-card-header>
              <ion-card-content>
                <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
                  <span class="tag" [class.low]="t.estado==='pendiente'" [class.ok]="t.estado==='en_proceso'">
                    {{ t.estado === 'pendiente' ? 'Pendiente' : 'En proceso' }}
                  </span>
                  @if (colorDeTarea(t); as col) {
                    <span class="tag">Color: {{ col }}</span>
                  }
                  @if (tarifaDeTarea(t) > 0) {
                    <span class="tag ok">Tarifa: \${{ tarifaDeTarea(t) | number:'1.0-2' }} / par</span>
                  }
                  @if (!esEtapaActual(t)) {
                    <span class="tag">En cola · Orden va en: {{ etapaActualOrden(t) }}</span>
                  } @else {
                    <span class="tag ok">Turno actual</span>
                  }
                </div>

                @if (t.estado === 'en_proceso') {
                  <div style="margin-top:10px; font-size:13px;">
                    Faltan por entregar: <strong>{{ pendientesDeTarea(t) }} pares</strong>
                  </div>
                  <ion-item>
                    <ion-input
                      label="Pares terminados hoy (a sumar)"
                      labelPlacement="floating"
                      type="number"
                      [ngModel]="avanceHoy[t.id!] ?? pendientesDeTarea(t)"
                      (ngModelChange)="avanceHoy[t.id!] = $event"
                    />
                  </ion-item>
                  <div style="margin-top:10px; display:flex; gap:8px; flex-wrap:wrap;">
                    <ion-button (click)="registrarAvance(t)">Guardar avance</ion-button>
                  </div>
                } @else {
                  <ion-button style="margin-top:8px" (click)="iniciar(t)">Iniciar</ion-button>
                }
              </ion-card-content>
            </ion-card>
          }
        } @else {
          @if (!vm.terminadas.length) { <p>Aún no tienes tareas terminadas registradas.</p> }
          @for (t of vm.terminadas; track t.id) {
            <ion-card>
              @if (fotoDeTarea(t); as foto) {
                <div style="width:100%; background:#fafafa; border-bottom:1px solid #eee; display:flex; justify-content:center; align-items:center; padding:8px;">
                  <img [src]="foto" [alt]="t.ordenLabel" style="width:100%; max-height:160px; object-fit:contain; border-radius:8px;" />
                </div>
              }
              <ion-card-header>
                <ion-card-title>{{ tituloTarea(t) }}</ion-card-title>
                <ion-card-subtitle>{{ nombreEtapa(t.etapa) }} · Entregados: <strong>{{ +(t.cantidadHecha || t.cantidadAsignada) }} / {{ t.cantidadAsignada }} pares</strong></ion-card-subtitle>
              </ion-card-header>
              <ion-card-content>
                <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
                  <span class="tag ok">Terminada / Entregada</span>
                  @if (pagoDeTarea(t) > 0) {
                    <span class="tag ok">Ganado: \${{ pagoDeTarea(t) | number:'1.0-2' }}</span>
                  }
                  @if (colorDeTarea(t); as col) {
                    <span class="tag">Color: {{ col }}</span>
                  }
                  @if (t.fechaFin) {
                    <span class="tag">Fecha: {{ t.fechaFin | date:'dd/MM/yyyy HH:mm' }}</span>
                  }
                </div>
              </ion-card-content>
            </ion-card>
          }
        }
      }
    </ion-content>`,
})
export class MisTareasPage {
  private auth = inject(AuthService);
  private data = inject(DataService);
  filtroEstado: 'activas' | 'terminadas' = 'activas';
  avanceHoy: Record<string, number> = {};

  private ordenes = toSignal(this.data.ordenes$(), { initialValue: [] });
  private todasTareas = toSignal(this.data.tareas$(), { initialValue: [] });
  private referencias = toSignal(this.data.referencias$(), { initialValue: [] });

  vm$ = toObservable(this.auth.user).pipe(
    filter((u): u is Usuario => !!u),
    switchMap(u => this.data.tareasDe$(u.uid)),
    map(ts => {
      const activas = ts.filter(t => t.estado !== 'terminada');
      const terminadas = ts
        .filter(t => t.estado === 'terminada')
        .sort((a, b) => (b.fechaFin || 0) - (a.fechaFin || 0));

      const ahora = Date.now();
      const hace7Dias = ahora - 7 * 24 * 60 * 60 * 1000;
      const hace30Dias = ahora - 30 * 24 * 60 * 60 * 1000;

      let paresSemana = 0;
      let ganadoSemana = 0;
      let paresMes = 0;
      let ganadoMes = 0;

      for (const t of terminadas) {
        const fin = t.fechaFin || t.fechaAsignacion || 0;
        const pares = Number(t.cantidadHecha) || Number(t.cantidadAsignada) || 0;
        const pago = this.pagoDeTarea(t);

        if (fin >= hace30Dias) {
          paresMes += pares;
          ganadoMes += pago;
        }
        if (fin >= hace7Dias) {
          paresSemana += pares;
          ganadoSemana += pago;
        }
      }

      return {
        activas,
        terminadas,
        paresSemana,
        ganadoSemana: Math.round(ganadoSemana * 100) / 100,
        paresMes,
        ganadoMes: Math.round(ganadoMes * 100) / 100,
      };
    }),
  );

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  nombreEtapa = (id: string) => etapaDe(id)?.nombre ?? id;

  private ordenDe(t: Tarea) {
    return this.ordenes().find(x => x.id === t.ordenId);
  }

  tarifaDeTarea(t: Tarea): number {
    const o = this.ordenDe(t);
    if (!o) return 0;
    const clave = slug(o.modeloId || o.modelo);
    const ref = this.referencias().find(r => r.modeloId === clave || slug(r.modelo) === clave);
    if (!ref?.manoObra?.length) return 0;

    const palabrasClave: Record<string, string[]> = {
      corte: ['corte', 'cortar'],
      guarnicion: ['guarnic', 'armado', 'costura', 'aparado'],
      emplantillado: ['emplantill'],
      montado: ['monta'],
      soladura: ['solad', 'pegado', 'pega', 'suela'],
      acabado: ['acaba', 'forrado', 'termina', 'empaque'],
    };

    const claves = palabrasClave[t.etapa] ?? [t.etapa];
    const rubro = ref.manoObra.find(m => claves.some(c => m.detalle.toLowerCase().includes(c)));
    return rubro ? Number(rubro.valor) || 0 : 0;
  }

  pagoDeTarea(t: Tarea): number {
    const pares = Number(t.cantidadHecha) || Number(t.cantidadAsignada) || 0;
    return Math.round(pares * this.tarifaDeTarea(t) * 100) / 100;
  }

  pendientesDeTarea(t: Tarea): number {
    const asignados = Number(t.cantidadAsignada) || 0;
    const hechos = Number(t.cantidadHecha) || 0;
    return Math.max(0, asignados - hechos);
  }

  fotoDeTarea(t: Tarea): string {
    const o = this.ordenDe(t);
    if (!o) return '';
    const clave = slug(o.modeloId || o.modelo);
    const ref = this.referencias().find(r => r.modeloId === clave || slug(r.modelo) === clave);
    return ref?.foto ?? '';
  }

  colorDeTarea(t: Tarea): string {
    return this.ordenDe(t)?.color ?? '';
  }

  tituloTarea(t: Tarea): string {
    const o = this.ordenDe(t);
    if (!o) return t.ordenLabel;
    return `${o.modelo}${o.color ? ' · ' + o.color : ''} · ${o.talla}`;
  }

  esEtapaActual(t: Tarea): boolean {
    const o = this.ordenDe(t);
    return !o || o.etapa === t.etapa;
  }

  etapaActualOrden(t: Tarea): string {
    const o = this.ordenDe(t);
    return o ? this.nombreEtapa(o.etapa) : '';
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  iniciar(t: Tarea) {
    this.data.actualizarTarea(t.id!, { estado: 'en_proceso', fechaInicio: Date.now() });
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  registrarAvance(t: Tarea) {
    if (!t.id) return;
    const asignados = Number(t.cantidadAsignada) || 0;
    const hechosPrevios = Number(t.cantidadHecha) || 0;
    const pendientes = Math.max(0, asignados - hechosPrevios);
    const sumaHoy = Number(this.avanceHoy[t.id] ?? pendientes);
    if (!sumaHoy || sumaHoy <= 0) return;

    const nuevoTotalHecho = Math.min(asignados, hechosPrevios + sumaHoy);
    const seTermino = nuevoTotalHecho >= asignados;

    this.data.actualizarTarea(t.id, {
      cantidadHecha: nuevoTotalHecho,
      ...(seTermino ? { estado: 'terminada', fechaFin: Date.now() } : {}),
    });

    delete this.avanceHoy[t.id];

    if (seTermino) {
      this.verificarAvanceOrden(t, nuevoTotalHecho);
    }
  }

  private verificarAvanceOrden(t: Tarea, cantidadFinalTarea: number) {
    const orden = this.ordenDe(t);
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
}
