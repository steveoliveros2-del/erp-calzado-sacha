import { AsyncPipe, DecimalPipe } from '@angular/common';
import { Component, ViewChild, computed, inject } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonMenuButton, IonCard, IonCardHeader, IonCardTitle,
  IonCardSubtitle, IonCardContent, IonItem, IonInput, IonButton, IonSelect, IonSelectOption, AlertController,
} from '@ionic/angular/standalone';
import { filter, switchMap } from 'rxjs';

import { ETAPAS, esAdmin, slug } from '../config/etapas';
import type { ItemPedido, Material, Pedido, Usuario } from '../models';
import { AuthService } from '../services/auth.service';
import { DataService } from '../services/data.service';
import { PdfService } from '../services/pdf.service';

const TALLAS_DISPONIBLES = ['34', '35', '36', '37', '38', '39', '40', '41'] as const;

@Component({
  selector: 'app-pedidos',
  standalone: true,
  imports: [AsyncPipe, DecimalPipe, FormsModule, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonMenuButton, IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle, IonCardContent, IonItem, IonInput, IonButton, IonSelect, IonSelectOption],
  template: `
    <ion-header><ion-toolbar>
      <ion-buttons slot="start"><ion-menu-button /></ion-buttons>
      <ion-title>Pedidos y ferias</ion-title>
    </ion-toolbar></ion-header>
    <ion-content class="ion-padding">
      @if (admin()) {
        <ion-card><ion-card-content>
          <strong>Nueva feria</strong>
          <ion-item><ion-input label="Nombre" labelPlacement="floating" [(ngModel)]="feria.nombre" /></ion-item>
          <ion-item><ion-input label="País" labelPlacement="floating" [(ngModel)]="feria.pais" /></ion-item>
          <ion-item><ion-input label="Moneda (COP, USD…)" labelPlacement="floating" [(ngModel)]="feria.moneda" /></ion-item>
          <ion-item><ion-select label="Usuarios que pueden ver sus pedidos" labelPlacement="floating" [multiple]="true" [(ngModel)]="feria.usuariosAsignados">
            @for (u of usuarios(); track u.uid) { <ion-select-option [value]="u.uid">{{ u.nombre }} ({{ u.rol }})</ion-select-option> }
          </ion-select></ion-item>
          <ion-button style="margin-top:12px" (click)="crearFeria()">Crear feria</ion-button>
        </ion-card-content></ion-card>
      }

      @if (puedeCrear()) {
        <ion-card><ion-card-content>
          <strong>{{ editandoId ? 'Editar pedido' : 'Nuevo pedido (una o varias referencias)' }}</strong>
          <ion-item><ion-select label="Origen" labelPlacement="floating" [(ngModel)]="nuevo.feriaId">
            <ion-select-option value="">Venta directa</ion-select-option>
            @for (f of ferias(); track f.id) { <ion-select-option [value]="f.id">Feria: {{ f.nombre }} ({{ f.pais }})</ion-select-option> }
          </ion-select></ion-item>

          <ion-item><ion-select label="Cliente / empresa *" labelPlacement="floating" [(ngModel)]="nuevo.cliente">
            @for (c of clientes(); track c.id) {
              <ion-select-option [value]="c.nombre">{{ c.nombre }}{{ c.ciudadPais ? ' (' + c.ciudadPais + ')' : '' }}</ion-select-option>
            }
            @if (nuevo.cliente && !clienteExiste(nuevo.cliente)) {
              <ion-select-option [value]="nuevo.cliente">{{ nuevo.cliente }}</ion-select-option>
            }
          </ion-select></ion-item>

          <!-- BLOQUE PARA AGREGAR REFERENCIAS AL PEDIDO -->
          <div style="margin-top:14px; padding:12px; border:1px solid #e0e0e0; border-radius:10px; background:#fcfcfc;">
            <strong style="font-size:14px; color:#b03a5b;">Agregar referencia al pedido:</strong>

            <ion-item><ion-select label="Modelo / Referencia" labelPlacement="floating" [(ngModel)]="lineaActual.modelo" (ngModelChange)="onCambioModelo($event)">
              @for (r of referencias(); track r.id) {
                <ion-select-option [value]="r.modelo">{{ r.modelo }}</ion-select-option>
              }
              @if (lineaActual.modelo && !referenciaExiste(lineaActual.modelo)) {
                <ion-select-option [value]="lineaActual.modelo">{{ lineaActual.modelo }}</ion-select-option>
              }
            </ion-select></ion-item>

            @if (coloresDelModelo().length) {
              <ion-item><ion-select label="Color" labelPlacement="floating" [(ngModel)]="lineaActual.color">
                @for (col of coloresDelModelo(); track col) {
                  <ion-select-option [value]="col">{{ col }}</ion-select-option>
                }
                @if (lineaActual.color && !coloresDelModelo().includes(lineaActual.color)) {
                  <ion-select-option [value]="lineaActual.color">{{ lineaActual.color }}</ion-select-option>
                }
              </ion-select></ion-item>
            } @else {
              <ion-item><ion-input label="Color" labelPlacement="floating" [(ngModel)]="lineaActual.color" /></ion-item>
            }

            <div style="margin-top:12px; margin-bottom:6px; display:flex; justify-content:space-between; align-items:center;">
              <strong style="font-size:13px;">Tallaje (pares por talla)</strong>
              <span style="font-size:13px;">Pares referencia: <strong>{{ totalParesLineaActual() }}</strong></span>
            </div>

            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(70px, 1fr)); gap:6px; margin-bottom:8px;">
              @for (t of tallasLista; track t) {
                <div style="border:1px solid #ddd; border-radius:8px; padding:5px; text-align:center; background:#fff;">
                  <div style="font-size:11px; opacity:0.75; margin-bottom:2px;">/{{ t }}</div>
                  <input
                    type="number"
                    min="0"
                    placeholder="0"
                    [(ngModel)]="tallaje[t]"
                    style="width:100%; text-align:center; border:none; border-bottom:1px solid #ccc; background:transparent; font-weight:600; font-size:14px;"
                  />
                </div>
              }
            </div>

            <ion-item>
              <ion-input label="Precio por par (editable)" labelPlacement="floating" type="number" [(ngModel)]="lineaActual.precioUnitario" />
            </ion-item>

            @if (precioSugeridoModelo() > 0 && lineaActual.precioUnitario !== precioSugeridoModelo()) {
              <div style="font-size:12px; margin:4px 12px; display:flex; justify-content:space-between; align-items:center;">
                <span>Precio lista ficha: <strong>{{ precioSugeridoModelo() | number:'1.0-2' }}</strong></span>
                <ion-button size="small" fill="clear" (click)="lineaActual.precioUnitario = precioSugeridoModelo()">Usar precio lista</ion-button>
              </div>
            }

            <div style="margin-top:10px; display:flex; justify-content:flex-end;">
              <ion-button size="small" fill="outline" color="primary" (click)="agregarLineaAlPedido()">
                + Agregar referencia a la lista
              </ion-button>
            </div>
          </div>

          <!-- LISTA DE REFERENCIAS YA AGREGADAS AL PEDIDO -->
          @if (itemsCarrito.length) {
            <div style="margin-top:12px; border:1px solid #d5d8dc; border-radius:10px; padding:10px; background:#fff;">
              <strong style="font-size:13px;">Referencias en este pedido ({{ itemsCarrito.length }}):</strong>
              @for (it of itemsCarrito; track $index) {
                <div style="padding:8px 0; border-bottom:1px solid #eee; display:flex; justify-content:space-between; align-items:center; gap:8px; font-size:13px;">
                  <div>
                    <strong>{{ it.modelo }}</strong>{{ it.color ? ' · ' + it.color : '' }} · <strong>{{ it.cantidad }} pares</strong><br>
                    <span style="font-size:12px; opacity:0.8;">Tallaje: {{ it.talla }} · P. Unit: \${{ it.precioUnitario | number:'1.0-2' }}</span>
                  </div>
                  <div style="display:flex; align-items:center; gap:6px;">
                    <strong>\${{ it.subtotal | number:'1.0-2' }}</strong>
                    <ion-button size="small" fill="clear" (click)="editarLineaCarrito($index)">Editar</ion-button>
                    <ion-button size="small" fill="clear" color="danger" (click)="quitarLineaCarrito($index)">×</ion-button>
                  </div>
                </div>
              }
            </div>
          }

          <ion-item style="margin-top:8px;">
            <ion-input label="Anticipo / Abono inicial (opcional)" labelPlacement="floating" type="number" [(ngModel)]="nuevo.montoPagado" />
          </ion-item>

          @if (totalParesPedidoCompleto() > 0) {
            <div style="margin:8px 0; padding:10px; background:#f8f9fa; border-radius:8px; font-size:14px;">
              <div style="display:flex; justify-content:space-between;">
                <span>Total general ({{ totalParesPedidoCompleto() }} pares):</span>
                <strong>\${{ totalValorPedidoCompleto() | number:'1.0-2' }}</strong>
              </div>
              <div style="display:flex; justify-content:space-between; margin-top:4px; font-size:13px;">
                <span>Saldo pendiente:</span>
                <strong>\${{ Math.max(0, totalValorPedidoCompleto() - (+nuevo.montoPagado || 0)) | number:'1.0-2' }}</strong>
              </div>
            </div>
          }

          <ion-item><ion-input label="Fecha de entrega" labelPlacement="stacked" type="date" [(ngModel)]="nuevo.fechaEntrega" /></ion-item>
          <div style="margin-top:12px; display:flex; gap:8px;">
            <ion-button (click)="guardar()">{{ editandoId ? 'Guardar cambios' : 'Guardar pedido' }}</ion-button>
            @if (editandoId) {
              <ion-button fill="outline" color="medium" (click)="cancelarEdicion()">Cancelar</ion-button>
            }
          </div>
        </ion-card-content></ion-card>
      }

      @for (p of (pedidos$ | async) ?? []; track p.id) {
        <ion-card>
          <ion-card-header>
            <ion-card-title>{{ p.cliente }} · {{ p.cantidad }} pares</ion-card-title>
            <ion-card-subtitle>
              @if (p.items && p.items.length > 1) {
                {{ p.items.length }} referencias · entrega {{ p.fechaEntrega || 'Sin fecha' }}
              } @else {
                {{ p.modelo }}{{ p.color ? ' · ' + p.color : '' }} · Tallaje: {{ p.talla }} · entrega {{ p.fechaEntrega || 'Sin fecha' }}
              }
            </ion-card-subtitle>
          </ion-card-header>
          <ion-card-content>
            @if (p.items && p.items.length > 1) {
              <div style="margin-bottom:10px; padding:8px 10px; background:#fafafa; border-radius:8px; border:1px solid #eee; font-size:13px;">
                @for (it of p.items; track $index) {
                  <div style="padding:3px 0; border-bottom:1px dashed #e5e5e5;">
                    • <strong>{{ it.modelo }}</strong>{{ it.color ? ' (' + it.color + ')' : '' }} — <strong>{{ it.cantidad }} pares</strong> [{{ it.talla }}]
                  </div>
                }
              </div>
            }

            <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
              <span class="tag" [class.low]="p.estado==='por_confirmar' || p.estado==='listo_entrega'" [class.ok]="p.estado==='confirmado' || p.estado==='en_produccion' || p.estado==='entregado'">
                {{ textoEstado(p.estado) }}
              </span>
              @if (p.origen === 'feria') { <span class="tag">Feria: {{ p.feriaNombre }} · {{ p.pais }} · {{ p.moneda }}</span> }
              @if (totalDePedido(p) > 0) {
                <span class="tag">Total: \${{ totalDePedido(p) | number:'1.0-2' }}</span>
                <span class="tag ok">Abonado: \${{ +(p.montoPagado || 0) | number:'1.0-2' }}</span>
                <span class="tag" [class.ok]="saldoPendiente(p) <= 0" [class.crit]="saldoPendiente(p) > 0">
                  {{ saldoPendiente(p) <= 0 ? 'Pagado' : 'Saldo: $' + (saldoPendiente(p) | number:'1.0-2') }}
                </span>
              }
            </div>

            <div style="margin-top:10px; display:flex; gap:8px; flex-wrap:wrap;">
              @if (puedeCrear()) {
                @if (p.estado === 'por_confirmar' || p.estado === 'nuevo' || p.estado === 'confirmado') {
                  <ion-button size="small" (click)="enviarAProduccion(p)">
                    {{ p.estado === 'por_confirmar' ? 'Confirmar y enviar a producción' : 'Enviar a producción' }}
                  </ion-button>
                }
                @if (totalDePedido(p) > 0 && saldoPendiente(p) > 0) {
                  <ion-button size="small" color="success" fill="outline" (click)="registrarAbono(p)">Registrar abono</ion-button>
                }
                @if (p.estado === 'en_produccion' || p.estado === 'listo_entrega') {
                  <ion-button size="small" color="tertiary" (click)="marcarEntregado(p)">Marcar entregado</ion-button>
                }
                <ion-button size="small" fill="outline" (click)="editar(p)">Editar</ion-button>
              }
              <ion-button size="small" fill="outline" color="medium" (click)="imprimir(p)">PDF / Imprimir</ion-button>
              <ion-button size="small" fill="outline" color="success" (click)="enviarWhatsApp(p)">WhatsApp</ion-button>
            </div>
          </ion-card-content>
        </ion-card>
      }
    </ion-content>`,
})
export class PedidosPage {
  @ViewChild(IonContent) content?: IonContent;
  private auth = inject(AuthService);
  private data = inject(DataService);
  private alert = inject(AlertController);
  private pdf = inject(PdfService);

  Math = Math;
  tallasLista = TALLAS_DISPONIBLES;
  admin = computed(() => esAdmin(this.auth.user()?.rol));
  puedeCrear = computed(() => this.admin() || this.auth.user()?.rol === 'ventas');
  ferias = toSignal(this.data.ferias$(), { initialValue: [] });
  usuarios = toSignal(this.data.usuarios$(), { initialValue: [] });
  materiales = toSignal(this.data.materiales$(), { initialValue: [] });
  referencias = toSignal(this.data.referencias$(), { initialValue: [] });
  clientes = toSignal(this.data.clientes$(), { initialValue: [] });

  pedidos$ = toObservable(this.auth.user).pipe(
    filter((u): u is Usuario => !!u),
    switchMap(u => (esAdmin(u.rol) || u.rol === 'ventas' ? this.data.pedidos$() : this.data.pedidosVisor$(u.uid))));

  editandoId: string | null = null;
  feria = { nombre: '', pais: '', moneda: 'COP', usuariosAsignados: [] as string[] };
  nuevo = { feriaId: '', cliente: '', montoPagado: 0, fechaEntrega: '' };
  lineaActual = { modelo: '', color: '', precioUnitario: 0 };
  tallaje: Record<string, number | null> = this.crearTallajeVacio();
  itemsCarrito: ItemPedido[] = [];

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  clienteExiste = (nombre: string) => this.clientes().some(c => c.nombre === nombre);
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  referenciaExiste = (modelo: string) => this.referencias().some(r => r.modelo === modelo);

  textoEstado(estado: string): string {
    const mapa: Record<string, string> = {
      por_confirmar: 'Por confirmar',
      nuevo: 'Nuevo',
      confirmado: 'Confirmado',
      en_produccion: 'En producción',
      listo_entrega: 'Listo para entrega',
      entregado: 'Entregado',
    };
    return mapa[estado] ?? estado;
  }

  totalDePedido(p: Pedido): number {
    return Number(p.totalPedido) || (Number(p.precioUnitario) || 0) * (Number(p.cantidad) || 0);
  }

  saldoPendiente(p: Pedido): number {
    const total = this.totalDePedido(p);
    const pagado = Number(p.montoPagado) || 0;
    return Math.max(0, Math.round((total - pagado) * 100) / 100);
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  referenciaActual = () => {
    const m = this.lineaActual.modelo;
    if (!m) return undefined;
    return this.referencias().find(r => r.modelo === m || r.modeloId === slug(m));
  };

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  coloresDelModelo = () => this.referenciaActual()?.colores ?? [];

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  precioSugeridoModelo = () => {
    const r = this.referenciaActual();
    if (!r) return 0;
    const costo = (r.costosProduccion ?? []).reduce((a, b) => a + (Number(b.valor) || 0), 0)
      + (r.manoObra ?? []).reduce((a, b) => a + (Number(b.valor) || 0), 0);
    if (costo <= 0) return 0;
    const venta = costo + costo * ((Number(r.porcentajeGanancia) || 30) / 100);
    return Math.round(venta * 100) / 100;
  };

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  onCambioModelo(modeloNombre: string) {
    const ref = this.referencias().find(r => r.modelo === modeloNombre || r.modeloId === slug(modeloNombre));
    if (ref?.colores?.length) {
      if (!ref.colores.includes(this.lineaActual.color)) {
        this.lineaActual.color = ref.colores[0];
      }
    } else {
      this.lineaActual.color = '';
    }

    const sugerido = this.precioSugeridoModelo();
    if (sugerido > 0) {
      this.lineaActual.precioUnitario = sugerido;
    }
  }

  private crearTallajeVacio(): Record<string, number | null> {
    const obj: Record<string, number | null> = {};
    for (const t of TALLAS_DISPONIBLES) obj[t] = null;
    return obj;
  }

  totalParesLineaActual(): number {
    return TALLAS_DISPONIBLES.reduce((acc, t) => acc + (Number(this.tallaje[t]) > 0 ? Number(this.tallaje[t]) : 0), 0);
  }

  private construirItemDesdeFormulario(): ItemPedido | null {
    const pares = this.totalParesLineaActual();
    if (!this.lineaActual.modelo.trim() || pares <= 0) return null;
    const precio = Number(this.lineaActual.precioUnitario) || 0;
    return {
      modelo: this.lineaActual.modelo.trim(),
      modeloId: slug(this.lineaActual.modelo),
      color: this.lineaActual.color.trim(),
      talla: this.formatearTallaje(),
      cantidad: pares,
      precioUnitario: precio,
      subtotal: Math.round(pares * precio * 100) / 100,
    };
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  agregarLineaAlPedido() {
    const item = this.construirItemDesdeFormulario();
    if (!item) return;
    this.itemsCarrito.push(item);
    this.lineaActual = { modelo: '', color: '', precioUnitario: 0 };
    this.tallaje = this.crearTallajeVacio();
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  editarLineaCarrito(idx: number) {
    const item = this.itemsCarrito[idx];
    if (!item) return;
    this.lineaActual = {
      modelo: item.modelo,
      color: item.color,
      precioUnitario: item.precioUnitario,
    };
    this.cargarTallajeDesdeTexto(item.talla, item.cantidad);
    this.itemsCarrito.splice(idx, 1);
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  quitarLineaCarrito(idx: number) {
    this.itemsCarrito.splice(idx, 1);
  }

  totalParesPedidoCompleto(): number {
    const enCarrito = this.itemsCarrito.reduce((acc, it) => acc + it.cantidad, 0);
    return enCarrito + this.totalParesLineaActual();
  }

  totalValorPedidoCompleto(): number {
    const enCarrito = this.itemsCarrito.reduce((acc, it) => acc + it.subtotal, 0);
    const actual = Math.round(this.totalParesLineaActual() * (Number(this.lineaActual.precioUnitario) || 0) * 100) / 100;
    return Math.round((enCarrito + actual) * 100) / 100;
  }

  private formatearTallaje(): string {
    return TALLAS_DISPONIBLES
      .filter(t => Number(this.tallaje[t]) > 0)
      .map(t => `${Number(this.tallaje[t])}/${t}`)
      .join(' · ');
  }

  private cargarTallajeDesdeTexto(textoTalla: string, cantidadFallback: number) {
    const limpio = this.crearTallajeVacio();
    const coincidencias = [...(textoTalla ?? '').matchAll(/(\d+)\s*\/\s*(34|35|36|37|38|39|40|41)/g)];
    if (coincidencias.length) {
      for (const m of coincidencias) {
        limpio[m[2]] = Number(m[1]);
      }
    } else if (TALLAS_DISPONIBLES.includes(textoTalla?.trim() as (typeof TALLAS_DISPONIBLES)[number])) {
      limpio[textoTalla.trim()] = cantidadFallback;
    }
    this.tallaje = limpio;
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  crearFeria() {
    if (!this.feria.nombre.trim()) return;
    this.data.crearFeria({ ...this.feria, creada: Date.now() });
    this.feria = { nombre: '', pais: '', moneda: 'COP', usuariosAsignados: [] };
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  editar(p: Pedido) {
    if (!p.id) return;
    this.editandoId = p.id;
    this.nuevo = {
      feriaId: p.feriaId ?? '',
      cliente: p.cliente,
      montoPagado: p.montoPagado ?? 0,
      fechaEntrega: p.fechaEntrega,
    };

    if (p.items?.length) {
      this.itemsCarrito = p.items.map(it => ({ ...it }));
      this.lineaActual = { modelo: '', color: '', precioUnitario: 0 };
      this.tallaje = this.crearTallajeVacio();
    } else {
      this.itemsCarrito = [];
      this.lineaActual = {
        modelo: p.modelo,
        color: p.color ?? '',
        precioUnitario: p.precioUnitario ?? 0,
      };
      this.cargarTallajeDesdeTexto(p.talla, p.cantidad);
    }

    this.content?.scrollToTop(300);
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  cancelarEdicion() {
    this.editandoId = null;
    this.nuevo = { feriaId: '', cliente: '', montoPagado: 0, fechaEntrega: '' };
    this.lineaActual = { modelo: '', color: '', precioUnitario: 0 };
    this.tallaje = this.crearTallajeVacio();
    this.itemsCarrito = [];
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  guardar() {
    const n = this.nuevo;
    if (!n.cliente.trim()) return;

    const listaFinal: ItemPedido[] = [...this.itemsCarrito];
    const pendienteEnForm = this.construirItemDesdeFormulario();
    if (pendienteEnForm) {
      listaFinal.push(pendienteEnForm);
    }

    if (!listaFinal.length) return;

    const totalPares = listaFinal.reduce((acc, it) => acc + it.cantidad, 0);
    const totalPedido = Math.round(listaFinal.reduce((acc, it) => acc + it.subtotal, 0) * 100) / 100;
    const montoPagado = Math.min(totalPedido, Math.max(0, Number(n.montoPagado) || 0));
    const f = this.ferias().find(x => x.id === n.feriaId);

    const primero = listaFinal[0];
    const resumenModelo = listaFinal.length > 1
      ? `${primero.modelo} (+${listaFinal.length - 1} ref.)`
      : primero.modelo;
    const resumenTalla = listaFinal.length > 1
      ? `${listaFinal.length} referencias`
      : primero.talla;

    const datosComunes = {
      cliente: n.cliente,
      modelo: resumenModelo,
      modeloId: primero.modeloId,
      color: listaFinal.length > 1 ? 'Varios' : primero.color,
      talla: resumenTalla,
      cantidad: totalPares,
      items: listaFinal,
      precioUnitario: listaFinal.length === 1 ? primero.precioUnitario : 0,
      totalPedido,
      montoPagado,
      fechaEntrega: n.fechaEntrega,
      origen: f ? ('feria' as const) : ('directo' as const),
      feriaId: f?.id ?? null,
      feriaNombre: f?.nombre ?? null,
      moneda: f?.moneda ?? null,
      pais: f?.pais ?? null,
      viewers: f?.usuariosAsignados ?? [],
    };

    if (this.editandoId) {
      this.data.actualizarPedido(this.editandoId, datosComunes);
      this.cancelarEdicion();
    } else {
      this.data.crearPedido({
        ...datosComunes,
        estado: f ? 'por_confirmar' : 'nuevo',
        creadoPor: this.auth.user()!.uid,
        creado: Date.now(),
      });
      this.cancelarEdicion();
    }
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  async registrarAbono(p: Pedido) {
    if (!p.id) return;
    const saldo = this.saldoPendiente(p);
    const alerta = await this.alert.create({
      header: `Registrar abono · ${p.cliente}`,
      subHeader: `Saldo pendiente: $${saldo.toLocaleString('es-CO')}`,
      inputs: [
        {
          name: 'abono',
          type: 'number',
          value: saldo,
          placeholder: 'Monto del abono',
        },
      ],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Guardar pago',
          handler: (d: { abono: string }) => {
            const monto = Number(d.abono);
            if (!monto || monto <= 0) return false;
            const total = this.totalDePedido(p);
            const nuevoPagado = Math.min(total, Math.round(((Number(p.montoPagado) || 0) + monto) * 100) / 100);
            this.data.actualizarPedido(p.id!, { montoPagado: nuevoPagado });
            return true;
          },
        },
      ],
    });
    await alerta.present();
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  async marcarEntregado(p: Pedido) {
    if (!p.id) return;
    const saldo = this.saldoPendiente(p);
    const avisoSaldo = saldo > 0
      ? `\n\n⚠️ Atención: Este pedido aún tiene un saldo pendiente de $${saldo.toLocaleString('es-CO')}.`
      : '\n\nEl pedido se encuentra 100% pagado.';

    const alerta = await this.alert.create({
      header: 'Confirmar entrega al cliente',
      message: `¿Confirmas que el pedido de ${p.cliente} (${p.cantidad} pares) fue entregado?${avisoSaldo}`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Sí, marcar entregado',
          handler: () => {
            this.data.estadoPedido(p.id!, 'entregado');
          },
        },
      ],
    });
    await alerta.present();
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  async enviarAProduccion(p: Pedido) {
    if (!p.id) return;
    const lineas: ItemPedido[] = p.items?.length
      ? p.items
      : [{
          modelo: p.modelo,
          modeloId: slug(p.modeloId || p.modelo),
          color: p.color ?? '',
          talla: p.talla,
          cantidad: p.cantidad,
          precioUnitario: p.precioUnitario ?? 0,
          subtotal: p.totalPedido ?? 0,
        }];

    const inventario = this.materiales();
    const mapaSalidas = new Map<string, { material: Material; cantidad: number }>();

    for (const itemLinea of lineas) {
      const claveModelo = slug(itemLinea.modeloId || itemLinea.modelo);
      const refEncontrada = this.referencias().find(r => r.modeloId === claveModelo || slug(r.modelo) === claveModelo);

      for (const ins of refEncontrada?.insumos ?? []) {
        const mat = inventario.find(m => m.id === ins.materialId)
          ?? inventario.find(m => m.nombre.trim().toLowerCase() === ins.materialNombre.trim().toLowerCase());
        const cantInsumo = Math.round(ins.cantidadPorPar * itemLinea.cantidad * 100) / 100;
        if (mat && mat.id && cantInsumo > 0) {
          const prev = mapaSalidas.get(mat.id);
          mapaSalidas.set(mat.id, {
            material: mat,
            cantidad: Math.round(((prev?.cantidad ?? 0) + cantInsumo) * 100) / 100,
          });
        }
      }
    }

    const salidasCalculadas = [...mapaSalidas.values()];
    const resumenLineas = salidasCalculadas.map(s => {
      const alertaStock = Number(s.material.stockActual) < s.cantidad ? ' ⚠️ (Stock insuficiente)' : '';
      return `• ${s.material.nombre}: -${s.cantidad} ${s.material.unidad}${alertaStock}`;
    });

    const detalleOrdenes = `\nSe generarán ${lineas.length} orden(es) de producción en taller.`;
    const detalleMateriales = resumenLineas.length
      ? `\n\nSalida automática de inventario:\n${resumenLineas.join('\n')}`
      : '\n\n(Sin insumos vinculados en inventario para estas referencias).';

    const confirmacion = await this.alert.create({
      header: 'Confirmar envío a producción',
      message: `¿Estás seguro de continuar?${detalleOrdenes}${detalleMateriales}`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Sí, continuar',
          handler: () => {
            this.data.estadoPedido(p.id!, 'en_produccion');

            for (const itemLinea of lineas) {
              this.data.crearOrden({
                pedidoId: p.id,
                modelo: itemLinea.modelo,
                modeloId: slug(itemLinea.modeloId || itemLinea.modelo),
                color: itemLinea.color ?? '',
                talla: itemLinea.talla,
                cantidad: itemLinea.cantidad,
                cliente: p.cliente,
                fechaEntrega: p.fechaEntrega,
                etapa: ETAPAS[0].id,
                estado: 'activa',
              });
            }

            for (const s of salidasCalculadas) {
              this.data.salidaMaterial(
                s.material.id!,
                s.cantidad,
                s.material.unidad,
                `Pedido ${p.cliente} (${lineas.map(x => x.modelo).join(', ')})`,
              );
            }
          },
        },
      ],
    });

    await confirmacion.present();
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  imprimir(p: Pedido) {
    const cli = this.clientes().find(c => c.nombre === p.cliente);
    const clave = slug(p.modeloId || p.modelo);
    const ref = this.referencias().find(r => r.modeloId === clave || slug(r.modelo) === clave);
    this.pdf.imprimirPedido(p, cli, ref, this.referencias());
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  enviarWhatsApp(p: Pedido) {
    const cli = this.clientes().find(c => c.nombre === p.cliente);
    const telLimpio = (cli?.telefono ?? '').replace(/\D/g, '');
    if (!telLimpio) {
      alert(`El cliente "${p.cliente}" no tiene un teléfono registrado en la sección Clientes.`);
      return;
    }

    const total = this.totalDePedido(p);
    const abonado = Number(p.montoPagado) || 0;
    const saldo = this.saldoPendiente(p);
    const moneda = p.moneda || 'COP';

    const detalleModelos = p.items?.length
      ? p.items.map(it => `  - ${it.modelo}${it.color ? ' (' + it.color + ')' : ''}: ${it.cantidad} pares [${it.talla}]`).join('\n')
      : `  - ${p.modelo}${p.color ? ' (' + p.color + ')' : ''}: ${p.cantidad} pares [${p.talla}]`;

    const lineas = [
      `Hola *${p.cliente}*, te saludamos de *Calzado Sacha*.`,
      `Resumen de tu pedido (${p.cantidad} pares en total):`,
      detalleModelos,
      `• *Estado:* ${this.textoEstado(p.estado)}`,
      p.fechaEntrega ? `• *Entrega:* ${p.fechaEntrega}` : '',
      total > 0 ? `• *Total:* $${total.toLocaleString('es-CO')} ${moneda} | *Abonado:* $${abonado.toLocaleString('es-CO')} | *Saldo:* $${saldo.toLocaleString('es-CO')}` : '',
    ].filter(Boolean);

    const url = `https://wa.me{telLimpio}?text=${encodeURIComponent(lineas.join('\n'))}`;
    window.open(url, '_blank');
  }
}
