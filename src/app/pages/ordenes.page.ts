import { AsyncPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonMenuButton, IonCard, IonCardHeader, IonCardTitle,
  IonCardSubtitle, IonCardContent, IonItem, IonInput, IonButton, IonSelect, IonSelectOption, IonSegment, IonSegmentButton, IonLabel,
} from '@ionic/angular/standalone';
import { combineLatest, map } from 'rxjs';

import { ETAPAS, ROLES_ADMIN, etapaDe, slug } from '../config/etapas';
import type { Orden, Tarea, Usuario } from '../models';
import { DataService } from '../services/data.service';
import { PdfService } from '../services/pdf.service';

@Component({
  selector: 'app-ordenes',
  standalone: true,
  imports: [AsyncPipe, FormsModule, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonMenuButton, IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle, IonCardContent, IonItem, IonInput, IonButton, IonSelect, IonSelectOption, IonSegment, IonSegmentButton, IonLabel],
  template: `
    <ion-header><ion-toolbar>
      <ion-buttons slot="start"><ion-menu-button /></ion-buttons>
      <ion-title>Órdenes de producción</ion-title>
    </ion-toolbar></ion-header>
    <ion-content class="ion-padding">
      <ion-card><ion-card-content>
        <strong>Nueva orden manual</strong>
        <ion-item><ion-input label="Modelo" labelPlacement="floating" [(ngModel)]="nueva.modelo" /></ion-item>
        <ion-item><ion-input label="Color" labelPlacement="floating" [(ngModel)]="nueva.color" /></ion-item>
        <ion-item><ion-input label="Talla / Tallaje" labelPlacement="floating" [(ngModel)]="nueva.talla" /></ion-item>
        <ion-item><ion-input label="Pares" labelPlacement="floating" type="number" [(ngModel)]="nueva.cantidad" /></ion-item>
        <ion-item><ion-input label="Cliente" labelPlacement="floating" [(ngModel)]="nueva.cliente" /></ion-item>
        <ion-item><ion-input label="Fecha de entrega" labelPlacement="stacked" type="date" [(ngModel)]="nueva.fechaEntrega" /></ion-item>
        <ion-button style="margin-top:12px" (click)="crear()">Crear orden</ion-button>
      </ion-card-content></ion-card>

      <ion-segment [(ngModel)]="filtroEstado" style="margin:12px 0;">
        <ion-segment-button value="activa"><ion-label>Activas</ion-label></ion-segment-button>
        <ion-segment-button value="terminada"><ion-label>Terminadas</ion-label></ion-segment-button>
      </ion-segment>

      @if (vm$ | async; as vm) {
        @for (o of vm.ordenes; track o.id) {
          @if (o.estado === filtroEstado) {
            <ion-card>
              @if (o.foto) {
                <div style="width:100%; background:#fafafa; border-bottom:1px solid #eee; display:flex; justify-content:center; align-items:center; padding:8px;">
                  <img [src]="o.foto" [alt]="o.modelo" style="width:100%; max-height:190px; object-fit:contain; border-radius:8px;" />
                </div>
              }
              <ion-card-header>
                <ion-card-title>{{ o.modelo }}{{ o.color ? ' · ' + o.color : '' }} · {{ o.cantidad }} pares</ion-card-title>
                <ion-card-subtitle>{{ o.cliente }} · {{ o.talla }} · entrega {{ o.fechaEntrega || 'Sin fecha' }}</ion-card-subtitle>
              </ion-card-header>
              <ion-card-content>
                <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center; justify-content:space-between;">
                  <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
                    <span class="tag" [class.ok]="o.estado === 'terminada'">
                      {{ o.estado === 'activa' ? 'Etapa actual: ' + o.etapaNombre : 'Terminada' }}
                    </span>
                    @if (o.estado === 'activa' && estadoEntrega(o.fechaEntrega); as sem) {
                      <span class="tag" [class.ok]="sem.clase==='ok'" [class.low]="sem.clase==='low'" [class.crit]="sem.clase==='crit'">
                        {{ sem.texto }}
                      </span>
                    }
                    @if (o.color) {
                      <span class="tag">Color: {{ o.color }}</span>
                    }
                  </div>
                  <div style="display:flex; gap:6px; flex-wrap:wrap;">
                    <ion-button size="small" fill="outline" color="medium" (click)="imprimirOrden(o)">Hoja Taller (PDF)</ion-button>
                    @if (o.tareas.length) {
                      <ion-button size="small" fill="outline" color="primary" (click)="imprimirVales(o)">Hoja de Vales</ion-button>
                    }
                  </div>
                </div>

                @if (o.tareas.length) {
                  <div style="margin-top:10px; border-top:1px solid #eee; padding-top:8px;">
                    <strong style="font-size:13px;">Planificación y avance por etapa:</strong>
                    @for (t of o.tareas; track t.id) {
                      <div style="font-size:13px; margin-top:6px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; padding:4px 0; border-bottom:1px solid #f5f5f5;">
                        <span>{{ nombreEtapa(t.etapa) }} → <strong>{{ t.asignadoNombre }}</strong> ({{ t.cantidadHecha }}/{{ t.cantidadAsignada }})</span>
                        <div style="display:flex; align-items:center; gap:4px;">
                          <span class="tag" [class.ok]="t.estado==='terminada'" [class.low]="t.estado==='pendiente'">{{ t.estado }}</span>
                          @if (o.estado === 'activa') {
                            @if (t.estado === 'terminada') {
                              <ion-button size="small" fill="outline" color="warning" (click)="reabrirTarea(o, t)">Reabrir</ion-button>
                            } @else {
                              <ion-button size="small" fill="outline" (click)="editarTarea(o, t)">Editar</ion-button>
                            }
                            <ion-button size="small" fill="clear" color="danger" (click)="eliminarTarea(t.id!)">×</ion-button>
                          }
                        </div>
                      </div>
                    }
                  </div>
                }

                @if (o.estado === 'activa') {
                  <div style="margin-top:12px; border-top:1px solid #eee; padding-top:8px;">
                    <strong style="font-size:13px;">
                      {{ editandoTareaId[o.id!] ? 'Editando asignación:' : 'Asignar etapa (actual o adelantada):' }}
                    </strong>
                    <ion-item><ion-select label="Etapa" labelPlacement="floating" [(ngModel)]="sel[o.id!].etapa">
                      @for (e of etapasLista; track e.id) {
                        <ion-select-option [value]="e.id">{{ e.nombre }}</ion-select-option>
                      }
                    </ion-select></ion-item>
                    <ion-item><ion-select label="Operario" labelPlacement="floating" [(ngModel)]="sel[o.id!].uid">
                      @for (u of candidatos(vm.usuarios, sel[o.id!].etapa); track u.uid) {
                        <ion-select-option [value]="u.uid">{{ u.nombre || 'Sin nombre' }} ({{ u.rol }})</ion-select-option>
                      }
                    </ion-select></ion-item>
                    <ion-item><ion-input label="Pares" labelPlacement="floating" type="number" [(ngModel)]="sel[o.id!].cantidad" /></ion-item>
                    <div style="margin-top:8px; display:flex; gap:8px; flex-wrap:wrap;">
                      <ion-button size="small" (click)="guardarAsignacion(o, vm.usuarios)">
                        {{ editandoTareaId[o.id!] ? 'Guardar cambios' : 'Asignar a ' + nombreEtapa(sel[o.id!].etapa) }}
                      </ion-button>
                      @if (editandoTareaId[o.id!]) {
                        <ion-button size="small" fill="outline" color="medium" (click)="cancelarEdicionTarea(o)">Cancelar</ion-button>
                      }
                    </div>
                  </div>
                }
              </ion-card-content>
            </ion-card>
          }
        }
      }
    </ion-content>`,
})
export class OrdenesPage {
  private data = inject(DataService);
  pdf = inject(PdfService);
  private referencias = toSignal(this.data.referencias$(), { initialValue: [] });

  etapasLista = ETAPAS;
  filtroEstado: 'activa' | 'terminada' = 'activa';
  nueva = { modelo: '', color: '', talla: '', cantidad: 0, cliente: '', fechaEntrega: '' };
  sel: Record<string, { etapa: string; uid: string; cantidad: number }> = {};
  editandoTareaId: Record<string, string | null> = {};

  vm$ = combineLatest([this.data.ordenes$(), this.data.tareas$(), this.data.usuarios$(), this.data.referencias$()]).pipe(
    map(([ordenes, tareas, usuarios, referencias]) => ({
      usuarios,
      ordenes: ordenes.map(o => {
        this.sel[o.id!] ??= { etapa: o.etapa, uid: '', cantidad: o.cantidad };
        const clave = slug(o.modeloId || o.modelo);
        const ref = referencias.find(r => r.modeloId === clave || slug(r.modelo) === clave);
        const tareasOrden = tareas
          .filter(t => t.ordenId === o.id)
          .sort((a, b) => ETAPAS.findIndex(e => e.id === a.etapa) - ETAPAS.findIndex(e => e.id === b.etapa));
        return {
          ...o,
          foto: ref?.foto ?? '',
          tareas: tareasOrden,
          etapaNombre: this.nombreEtapa(o.etapa),
        };
      }),
    })));

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  nombreEtapa = (id: string) => etapaDe(id)?.nombre ?? id;

  estadoEntrega(fechaEntrega: string): { texto: string; clase: 'ok' | 'low' | 'crit' } | null {
    if (!fechaEntrega) return null;
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const entrega = new Date(fechaEntrega + 'T00:00:00');
    if (isNaN(entrega.getTime())) return null;

    const dias = Math.round((entrega.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24));
    if (dias < 0) return { texto: `Atrasada ${Math.abs(dias)} día(s)`, clase: 'crit' };
    if (dias === 0) return { texto: '¡Entrega HOY!', clase: 'crit' };
    if (dias <= 5) return { texto: `Urgente · ${dias} día(s)`, clase: 'low' };
    return { texto: `A tiempo · ${dias} días`, clase: 'ok' };
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  candidatos(usuarios: Usuario[], etapaId: string) {
    const rol = etapaDe(etapaId)?.rol;
    const activos = usuarios.filter(u => u.activo !== false);
    const delRol = activos.filter(u => u.rol === rol);
    return delRol.length ? delRol : activos.filter(u => !ROLES_ADMIN.includes(u.rol));
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  crear() {
    const n = this.nueva;
    if (!n.modelo.trim() || !(+n.cantidad > 0)) return;
    this.data.crearOrden({
      modelo: n.modelo.trim(),
      modeloId: slug(n.modelo),
      color: n.color.trim(),
      talla: n.talla,
      cantidad: +n.cantidad,
      cliente: n.cliente,
      fechaEntrega: n.fechaEntrega,
      etapa: ETAPAS[0].id,
      estado: 'activa',
    });
    this.nueva = { modelo: '', color: '', talla: '', cantidad: 0, cliente: '', fechaEntrega: '' };
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  editarTarea(o: Orden, t: Tarea) {
    if (!o.id || !t.id) return;
    this.editandoTareaId[o.id] = t.id;
    this.sel[o.id] = {
      etapa: t.etapa,
      uid: t.asignadoA,
      cantidad: t.cantidadAsignada,
    };
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  reabrirTarea(o: Orden, t: Tarea) {
    if (!o.id || !t.id) return;
    this.data.actualizarTarea(t.id, {
      estado: 'en_proceso',
      fechaFin: 0,
    });

    const idxTarea = ETAPAS.findIndex(e => e.id === t.etapa);
    const idxOrden = ETAPAS.findIndex(e => e.id === o.etapa);
    if (idxTarea >= 0 && idxOrden > idxTarea) {
      this.data.actualizarOrden(o.id, { etapa: t.etapa });
    }
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  cancelarEdicionTarea(o: Orden) {
    if (!o.id) return;
    this.editandoTareaId[o.id] = null;
    this.sel[o.id] = { etapa: o.etapa, uid: '', cantidad: o.cantidad };
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  eliminarTarea(tareaId: string) {
    this.data.eliminarTarea(tareaId);
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  guardarAsignacion(o: Orden, usuarios: Usuario[]) {
    if (!o.id) return;
    const s = this.sel[o.id];
    const u = usuarios.find(x => x.uid === s?.uid);
    if (!u || !s?.etapa) return;

    const nombreOperario = u.nombre || u.rol || 'Operario';
    const cantidad = +(s.cantidad || o.cantidad);
    const tareaIdEditando = this.editandoTareaId[o.id];

    if (tareaIdEditando) {
      this.data.actualizarTarea(tareaIdEditando, {
        etapa: s.etapa,
        asignadoA: u.uid,
        asignadoNombre: nombreOperario,
        cantidadAsignada: cantidad,
      });
      this.cancelarEdicionTarea(o);
    } else {
      this.data.asignarTarea({
        ordenId: o.id,
        ordenLabel: `${o.modelo}${o.color ? ' · ' + o.color : ''} · ${o.talla}`,
        etapa: s.etapa,
        asignadoA: u.uid,
        asignadoNombre: nombreOperario,
        cantidadAsignada: cantidad,
        cantidadHecha: 0,
        estado: 'pendiente',
        fechaAsignacion: Date.now(),
      });

      const idx = ETAPAS.findIndex(e => e.id === s.etapa);
      const siguiente = idx >= 0 ? ETAPAS[idx + 1] : undefined;
      if (siguiente) {
        s.etapa = siguiente.id;
      }
      s.uid = '';
    }
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  imprimirOrden(o: Orden & { tareas: Tarea[] }) {
    const clave = slug(o.modeloId || o.modelo);
    const ref = this.referencias().find(r => r.modeloId === clave || slug(r.modelo) === clave);
    this.pdf.imprimirOrdenProduccion(o, o.tareas, ref);
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  imprimirVales(o: Orden & { tareas: Tarea[] }) {
  const clave = slug(o.modeloId || o.modelo);
  const ref = this.referencias().find(r => r.modeloId === clave || slug(r.modelo) === clave);
  this.pdf.imprimirValesOrden(o, o.tareas, ref);
}

}
