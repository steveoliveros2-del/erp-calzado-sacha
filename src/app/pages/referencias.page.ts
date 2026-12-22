import { DecimalPipe } from '@angular/common';
import { Component, ViewChild, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonMenuButton, IonCard,
  IonCardContent, IonItem, IonInput, IonButton, IonSelect, IonSelectOption, IonToggle, AlertController,
} from '@ionic/angular/standalone';

import { slug } from '../config/etapas';
import type { Referencia } from '../models';
import { DataService } from '../services/data.service';
import { PdfService } from '../services/pdf.service';

type InsumoReceta = Referencia['insumos'][number];
type CostoItem = NonNullable<Referencia['costosProduccion']>[number];

@Component({
  selector: 'app-referencias',
  standalone: true,
  imports: [DecimalPipe, FormsModule, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonMenuButton, IonCard, IonCardContent, IonItem, IonInput, IonButton, IonSelect, IonSelectOption, IonToggle],
  template: `
    <ion-header><ion-toolbar>
      <ion-buttons slot="start"><ion-menu-button /></ion-buttons>
      <ion-title>Catálogo de referencias</ion-title>
    </ion-toolbar></ion-header>
    <ion-content class="ion-padding">
      <!-- ENCABEZADO Y BOTONES -->
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
        <div style="font-size:20px; font-weight:700;">Catálogo de Modelos · Calzado Sacha</div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <ion-button fill="outline" color="medium" (click)="exportarCatalogoComercial()">Catálogo PDF</ion-button>
          <ion-button (click)="abrirFormularioNuevo()">
            {{ mostrarForm ? 'Cerrar formulario' : '+ Nueva Referencia' }}
          </ion-button>
        </div>
      </div>

      <!-- FORMULARIO DESPLEGABLE DE CREACIÓN / EDICIÓN -->
      @if (mostrarForm) {
        <ion-card style="margin-bottom:16px;"><ion-card-content>
          <strong>{{ editandoId ? 'Editar referencia' : 'Nueva referencia de calzado' }}</strong>
          <ion-item><ion-input label="Modelo *" labelPlacement="floating" [(ngModel)]="modelo" /></ion-item>

          <div style="margin-top:12px;">
            <strong style="font-size:13px;">Foto del calzado:</strong>
            <div style="margin-top:6px; display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
              <input #fileInput type="file" accept="image/*" style="display:none" (change)="onSeleccionarFoto($event)" />
              <ion-button size="small" fill="outline" (click)="fileInput.click()">
                {{ foto ? 'Cambiar foto' : 'Subir foto' }}
              </ion-button>
              @if (foto) {
                <ion-button size="small" fill="clear" color="danger" (click)="foto = ''">Quitar foto</ion-button>
              }
            </div>
            @if (foto) {
              <div style="margin-top:8px; background:#fafafa; border:1px solid #ddd; border-radius:10px; padding:8px; text-align:center;">
                <img [src]="foto" alt="Vista previa" style="max-width:100%; max-height:200px; object-fit:contain;" />
              </div>
            }
          </div>

          <div style="margin-top:12px;">
            <strong style="font-size:13px;">Colores disponibles:</strong>
            <div style="display:flex; gap:8px; align-items:center;">
              <ion-item style="flex:1"><ion-input label="Ej. Negro, Blanco, Dorado" labelPlacement="floating" [(ngModel)]="nuevoColor" (keyup.enter)="agregarColor()" /></ion-item>
              <ion-button size="small" (click)="agregarColor()">Agregar</ion-button>
            </div>
            @if (colores.length) {
              <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:6px;">
                @for (c of colores; track $index) {
                  <span class="tag">{{ c }} <button type="button" style="background:none; border:none; font-weight:bold; cursor:pointer; padding:0 0 0 4px;" (click)="quitarColor($index)">×</button></span>
                }
              </div>
            }
          </div>

          <div style="margin-top:14px;">
            <strong style="font-size:13px;">Insumos por par (inventario):</strong>
            <ion-item><ion-select label="Material" labelPlacement="floating" [(ngModel)]="selMatId">
              @for (m of materiales(); track m.id) { <ion-select-option [value]="m.id">{{ m.nombre }} ({{ m.unidad }})</ion-select-option> }
            </ion-select></ion-item>
            <ion-item><ion-input label="Cantidad por par" labelPlacement="floating" type="number" [(ngModel)]="cant" /></ion-item>
            <ion-button size="small" fill="outline" style="margin-top:8px" (click)="agregarInsumo()">+ Insumo</ion-button>
            @for (i of insumos; track $index) {
              <div style="margin-top:6px; display:flex; justify-content:space-between; align-items:center;">
                <span>{{ i.materialNombre }}: <strong>{{ i.cantidadPorPar }} {{ i.unidad }}</strong></span>
                <ion-button size="small" fill="clear" color="danger" (click)="quitarInsumo($index)">Quitar</ion-button>
              </div>
            }
          </div>

          <div style="margin-top:14px; border-top:1px solid #eee; padding-top:10px;">
            <strong style="font-size:13px;">Costos de producción por par (COP):</strong>
            <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
              <ion-item style="flex:2; min-width:160px"><ion-input label="Concepto (Capellada, Suela…)" labelPlacement="floating" [(ngModel)]="prodDetalle" /></ion-item>
              <ion-item style="flex:1; min-width:100px"><ion-input label="Valor COP" labelPlacement="floating" type="number" [(ngModel)]="prodValor" /></ion-item>
              <ion-button size="small" fill="outline" (click)="agregarProd()">+ Costo</ion-button>
            </div>
            @for (c of costosProduccion; track $index) {
              <div style="margin-top:4px; display:flex; justify-content:space-between; align-items:center; font-size:13px;">
                <span>{{ c.detalle }}: <strong>\${{ c.valor | number:'1.0-0' }} COP</strong></span>
                <ion-button size="small" fill="clear" color="danger" (click)="quitarProd($index)">×</ion-button>
              </div>
            }
          </div>

          <div style="margin-top:14px; border-top:1px solid #eee; padding-top:10px;">
            <strong style="font-size:13px;">Mano de obra / procesos por par (COP):</strong>
            <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
              <ion-item style="flex:2; min-width:160px"><ion-input label="Proceso (Corte, Montaje…)" labelPlacement="floating" [(ngModel)]="moDetalle" /></ion-item>
              <ion-item style="flex:1; min-width:100px"><ion-input label="Valor COP" labelPlacement="floating" type="number" [(ngModel)]="moValor" /></ion-item>
              <ion-button size="small" fill="outline" (click)="agregarMo()">+ Mano obra</ion-button>
            </div>
            @for (m of manoObra; track $index) {
              <div style="margin-top:4px; display:flex; justify-content:space-between; align-items:center; font-size:13px;">
                <span>{{ m.detalle }}: <strong>\${{ m.valor | number:'1.0-0' }} COP</strong></span>
                <ion-button size="small" fill="clear" color="danger" (click)="quitarMo($index)">×</ion-button>
              </div>
            }
          </div>

          <div style="margin-top:14px; border-top:1px solid #eee; padding-top:10px;">
            <ion-item><ion-input label="Porcentaje de ganancia mayorista (%)" labelPlacement="floating" type="number" [(ngModel)]="porcentajeGanancia" /></ion-item>
            <ion-item><ion-input label="Precio de venta al Detal / Por menor (COP)" labelPlacement="floating" type="number" [(ngModel)]="precioDetal" /></ion-item>
            <ion-item lines="none" style="margin-top:4px;">
              <ion-toggle [(ngModel)]="enTienda">Mostrar en Tienda Virtual (/tienda)</ion-toggle>
            </ion-item>

            <div style="margin-top:10px; padding:10px; background:#f8f9fa; border-radius:8px; font-size:13px;">
              <div>Costo producción: <strong>\${{ totalProduccion() | number:'1.0-0' }}</strong> · Mano de obra: <strong>\${{ totalManoObra() | number:'1.0-0' }}</strong></div>
              <div style="margin-top:4px;">
                Costo total por par: <strong>\${{ costoTotal() | number:'1.0-0' }} COP</strong>
                <span style="opacity:0.75;"> (\${{ aUsd(costoTotal()) | number:'1.2-2' }} USD)</span>
              </div>
              <div style="margin-top:4px; font-size:15px;">
                PVP Mayorista (+{{ porcentajeGanancia || 0 }}%):
                <strong style="color:#b03a5b;">\${{ precioVentaSugerido() | number:'1.0-0' }} COP</strong>
                · <strong style="color:#1e8449;">\${{ aUsd(precioVentaSugerido()) | number:'1.2-2' }} USD</strong>
              </div>
            </div>
          </div>

          <div style="margin-top:14px; display:flex; gap:8px;">
            <ion-button (click)="guardar()">{{ editandoId ? 'Guardar cambios' : 'Guardar referencia' }}</ion-button>
            <ion-button fill="outline" color="medium" (click)="limpiar()">Cancelar</ion-button>
          </div>
        </ion-card-content></ion-card>
      }

      <!-- BUSCADOR Y TASA DE CAMBIO TRM (COP -> USD) -->
      <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center; margin-bottom:14px;">
        <ion-input
          placeholder="Buscar modelo o color en el catálogo..."
          [(ngModel)]="busqueda"
          style="flex:2; min-width:220px; border:1px solid #ddd; border-radius:8px; --padding-start:12px; background:#fff;"
        />
        <div style="display:flex; align-items:center; gap:6px; background:#fff; border:1px solid #ddd; border-radius:8px; padding:4px 10px;">
          <span style="font-size:12px; font-weight:600; white-space:nowrap;">TRM 1 USD =</span>
          <input
            type="number"
            min="1"
            [ngModel]="tasaCop"
            (ngModelChange)="cambiarTasa($event)"
            style="width:82px; border:none; border-bottom:1px solid #bbb; font-weight:700; text-align:right; font-size:14px; background:transparent;"
          />
          <span style="font-size:12px; font-weight:600;">COP</span>
        </div>
      </div>

      <!-- CUADRÍCULA DE TARJETAS TIPO CATÁLOGO -->
      <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(260px, 1fr)); gap:16px;">
        @for (r of referenciasFiltradas(); track r.id) {
          <ion-card style="margin:0; border-radius:14px; overflow:hidden; display:flex; flex-direction:column; justify-content:space-between; box-shadow:0 2px 10px rgba(0,0,0,0.06);">
            <div>
              <div style="width:100%; height:200px; background:#f4f5f7; display:flex; justify-content:center; align-items:center; overflow:hidden; border-bottom:1px solid #eee;">
                @if (r.foto) {
                  <img [src]="r.foto" [alt]="r.modelo" style="width:100%; height:100%; object-fit:contain; padding:6px;" />
                } @else {
                  <span style="font-size:13px; opacity:0.5;">Sin foto</span>
                }
              </div>

              <ion-card-content style="text-align:center; padding:14px 12px 8px;">
                <div style="font-size:17px; font-weight:700;">{{ r.modelo }}</div>

                <div style="display:flex; gap:4px; justify-content:center; flex-wrap:wrap; margin-top:6px;">
                  @if (r.enTienda !== false) {
                    <span class="tag ok" style="font-size:11px;">En Tienda Virtual</span>
                  }
                  @for (col of r.colores ?? []; track col) {
                    <span class="tag">{{ col }}</span>
                  }
                </div>

                @if (costoDeRef(r) > 0 || (r.precioDetal ?? 0) > 0) {
                  <div style="margin-top:10px; padding-top:8px; border-top:1px solid #eee;">
                    @if (costoDeRef(r) > 0) {
                      <div style="font-size:12px; opacity:0.75;">
                        Costo: <strong>\${{ costoDeRef(r) | number:'1.0-0' }} COP</strong> · \${{ aUsd(costoDeRef(r)) | number:'1.2-2' }} USD
                      </div>
                      <div style="font-size:18px; font-weight:800; color:#b03a5b; margin-top:4px;">
                        Mayorista: \${{ ventaDeRef(r) | number:'1.0-0' }} COP
                      </div>
                      <div style="font-size:13px; font-weight:700; color:#1e8449; margin-top:2px;">
                        \${{ aUsd(ventaDeRef(r)) | number:'1.2-2' }} USD
                      </div>
                    }
                    @if ((r.precioDetal ?? 0) > 0) {
                      <div style="font-size:13px; font-weight:700; color:#0f172a; margin-top:4px;">
                        Detal (Tienda): \${{ r.precioDetal | number:'1.0-0' }} COP
                      </div>
                    }
                  </div>
                }

                @if (r.insumos.length) {
                  <div style="margin-top:8px; font-size:11px; opacity:0.75; text-align:left;">
                    <strong>Materiales:</strong> {{ resumenInsumos(r) }}
                  </div>
                }
              </ion-card-content>
            </div>

            <div style="padding:8px 12px 12px; display:flex; gap:6px; justify-content:center;">
              <ion-button size="small" fill="outline" style="flex:1;" (click)="editar(r)">Editar ficha</ion-button>
            </div>
          </ion-card>
        }
      </div>
    </ion-content>`,
})
export class ReferenciasPage {
  @ViewChild(IonContent) content?: IonContent;
  private data = inject(DataService);
  private pdf = inject(PdfService);
  private alert = inject(AlertController);

  materiales = toSignal(this.data.materiales$(), { initialValue: [] });
  referencias = toSignal(this.data.referencias$(), { initialValue: [] });

  mostrarForm = false;
  busqueda = '';
  tasaCop = Number(localStorage.getItem('tasa_usd_cop')) || 4200;

  editandoId: string | null = null;
  modelo = '';
  foto = '';
  nuevoColor = '';
  colores: string[] = [];

  selMatId = '';
  cant = 0;
  insumos: InsumoReceta[] = [];

  prodDetalle = '';
  prodValor = 0;
  costosProduccion: CostoItem[] = [];

  moDetalle = '';
  moValor = 0;
  manoObra: CostoItem[] = [];

  porcentajeGanancia = 30;
  precioDetal = 0;
  enTienda = true;

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  cambiarTasa(valor: number) {
    const num = Number(valor);
    if (num > 0) {
      this.tasaCop = num;
      localStorage.setItem('tasa_usd_cop', String(num));
    }
  }

  aUsd(cop: number): number {
    if (!this.tasaCop || this.tasaCop <= 0) return 0;
    return Math.round(((Number(cop) || 0) / this.tasaCop) * 100) / 100;
  }

  referenciasFiltradas(): Referencia[] {
    const q = this.busqueda.trim().toLowerCase();
    if (!q) return this.referencias();
    return this.referencias().filter(r =>
      r.modelo.toLowerCase().includes(q)
      || (r.colores ?? []).some(c => c.toLowerCase().includes(q)),
    );
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  async exportarCatalogoComercial() {
    const lista = this.referenciasFiltradas();
    if (!lista.length) return;

    const selector = await this.alert.create({
      header: 'Catálogo Comercial (PDF)',
      subHeader: `Se incluirán ${lista.length} modelo(s) sin costos internos`,
      inputs: [
        { type: 'radio', label: 'Solo Pesos Colombianos (COP)', value: 'COP', checked: true },
        { type: 'radio', label: 'Solo Dólares (USD)', value: 'USD' },
        { type: 'radio', label: 'Ambas monedas (COP y USD)', value: 'AMBAS' },
      ],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Generar PDF',
          handler: (moneda: 'COP' | 'USD' | 'AMBAS') => {
            this.pdf.imprimirCatalogoComercial(lista, this.tasaCop, moneda || 'COP');
          },
        },
      ],
    });
    await selector.present();
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  abrirFormularioNuevo() {
    if (this.mostrarForm && !this.editandoId) {
      this.mostrarForm = false;
    } else {
      this.limpiar();
      this.mostrarForm = true;
    }
  }

  resumenInsumos(r: Referencia): string {
    return r.insumos.map(i => `${i.materialNombre} (${i.cantidadPorPar} ${i.unidad})`).join(', ');
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  onSeleccionarFoto(event: Event) {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0];
    if (!archivo) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 600;
        let width = img.width;
        let height = img.height;

        if (width > height && width > maxSide) {
          height = Math.round((height * maxSide) / width);
          width = maxSide;
        } else if (height >= width && height > maxSide) {
          width = Math.round((width * maxSide) / height);
          height = maxSide;
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        this.foto = canvas.toDataURL('image/jpeg', 0.75);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(archivo);
    input.value = '';
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  agregarColor() {
    const c = this.nuevoColor.trim();
    if (!c) return;
    if (!this.colores.some(x => x.toLowerCase() === c.toLowerCase())) {
      this.colores.push(c);
    }
    this.nuevoColor = '';
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  quitarColor(idx: number) {
    this.colores.splice(idx, 1);
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  agregarInsumo() {
    const m = this.materiales().find(x => x.id === this.selMatId);
    if (!m || !(+this.cant > 0)) return;
    this.insumos.push({ materialId: m.id!, materialNombre: m.nombre, unidad: m.unidad, cantidadPorPar: +this.cant });
    this.selMatId = '';
    this.cant = 0;
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  quitarInsumo(idx: number) {
    this.insumos.splice(idx, 1);
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  agregarProd() {
    if (!this.prodDetalle.trim() || !(+this.prodValor > 0)) return;
    this.costosProduccion.push({ detalle: this.prodDetalle.trim(), valor: +this.prodValor });
    this.prodDetalle = '';
    this.prodValor = 0;
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  quitarProd(idx: number) {
    this.costosProduccion.splice(idx, 1);
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  agregarMo() {
    if (!this.moDetalle.trim() || !(+this.moValor > 0)) return;
    this.manoObra.push({ detalle: this.moDetalle.trim(), valor: +this.moValor });
    this.moDetalle = '';
    this.moValor = 0;
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  quitarMo(idx: number) {
    this.manoObra.splice(idx, 1);
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  totalProduccion = () => this.costosProduccion.reduce((acc, x) => acc + (Number(x.valor) || 0), 0);
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  totalManoObra = () => this.manoObra.reduce((acc, x) => acc + (Number(x.valor) || 0), 0);
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  costoTotal = () => this.totalProduccion() + this.totalManoObra();
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  precioVentaSugerido = () => {
    const costo = this.costoTotal();
    const pct = Number(this.porcentajeGanancia) || 0;
    return Math.round(costo + (costo * pct) / 100);
  };

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  costoDeRef = (r: Referencia) =>
    (r.costosProduccion ?? []).reduce((a, b) => a + (Number(b.valor) || 0), 0)
    + (r.manoObra ?? []).reduce((a, b) => a + (Number(b.valor) || 0), 0);

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  ventaDeRef = (r: Referencia) => {
    const costo = this.costoDeRef(r);
    return Math.round(costo + (costo * (Number(r.porcentajeGanancia) || 0)) / 100);
  };

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  editar(r: Referencia) {
    this.editandoId = r.id ?? null;
    this.mostrarForm = true;
    this.modelo = r.modelo;
    this.foto = r.foto ?? '';
    this.colores = [...(r.colores ?? [])];
    this.insumos = r.insumos.map(x => ({ ...x }));
    this.costosProduccion = (r.costosProduccion ?? []).map(x => ({ ...x }));
    this.manoObra = (r.manoObra ?? []).map(x => ({ ...x }));
    this.porcentajeGanancia = r.porcentajeGanancia ?? 30;
    this.precioDetal = r.precioDetal ?? 0;
    this.enTienda = r.enTienda !== false;
    this.content?.scrollToTop(300);
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  limpiar() {
    this.editandoId = null;
    this.mostrarForm = false;
    this.modelo = '';
    this.foto = '';
    this.nuevoColor = '';
    this.colores = [];
    this.insumos = [];
    this.costosProduccion = [];
    this.manoObra = [];
    this.porcentajeGanancia = 30;
    this.precioDetal = 0;
    this.enTienda = true;
    this.selMatId = '';
    this.cant = 0;
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  guardar() {
    if (!this.modelo.trim()) return;
    const payload = {
      modelo: this.modelo.trim(),
      modeloId: slug(this.modelo),
      foto: this.foto,
      colores: this.colores,
      insumos: this.insumos,
      costosProduccion: this.costosProduccion,
      manoObra: this.manoObra,
      porcentajeGanancia: Number(this.porcentajeGanancia) || 0,
      precioDetal: Number(this.precioDetal) || 0,
      enTienda: this.enTienda,
    };
    if (this.editandoId) {
      this.data.actualizarReferencia(this.editandoId, payload);
    } else {
      this.data.crearReferencia({ ...payload, creada: Date.now() });
    }
    this.limpiar();
  }
}
