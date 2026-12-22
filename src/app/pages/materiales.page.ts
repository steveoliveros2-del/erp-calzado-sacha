import { AsyncPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonMenuButton, IonCard, IonCardHeader, IonCardTitle,
  IonCardSubtitle, IonCardContent, IonItem, IonInput, IonButton, IonSelect, IonSelectOption, IonSegment,
  IonSegmentButton, IonLabel, AlertController,
} from '@ionic/angular/standalone';

import type { Material, MovimientoInventario, Proveedor } from '../models';
import { DataService } from '../services/data.service';

@Component({
  selector: 'app-materiales',
  standalone: true,
  imports: [AsyncPipe, DatePipe, DecimalPipe, FormsModule, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonMenuButton, IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle, IonCardContent, IonItem, IonInput, IonButton, IonSelect, IonSelectOption, IonSegment, IonSegmentButton, IonLabel],
  template: `
    <ion-header><ion-toolbar>
      <ion-buttons slot="start"><ion-menu-button /></ion-buttons>
      <ion-title>Almacén e inventario</ion-title>
    </ion-toolbar></ion-header>
    <ion-content class="ion-padding">
      <ion-segment [(ngModel)]="tab" style="margin-bottom:14px;">
        <ion-segment-button value="stock"><ion-label>Materiales</ion-label></ion-segment-button>
        <ion-segment-button value="proveedores"><ion-label>Locales / Tiendas</ion-label></ion-segment-button>
        <ion-segment-button value="historial"><ion-label>Movimientos</ion-label></ion-segment-button>
      </ion-segment>

      <!-- PESTAÑA 1: CATÁLOGO VISUAL DE MATERIALES -->
      @if (tab === 'stock') {
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
          <div style="font-size:20px; font-weight:700;">Sacha Inventarios - Materiales</div>
          <ion-button (click)="abrirFormularioNuevo()">
            {{ mostrarFormMat ? 'Cerrar formulario' : '+ Nuevo Material' }}
          </ion-button>
        </div>

        @if (mostrarFormMat) {
          <ion-card style="margin-bottom:16px;"><ion-card-content>
            <strong>{{ editandoMatId ? 'Editar material' : 'Nuevo material' }}</strong>
            <ion-item><ion-input label="Nombre *" labelPlacement="floating" [(ngModel)]="nuevoMat.nombre" /></ion-item>

            <div style="margin-top:12px;">
              <strong style="font-size:13px;">Foto del material (opcional):</strong>
              <div style="margin-top:6px; display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                <input #fileInput type="file" accept="image/*" style="display:none" (change)="onSeleccionarFoto($event)" />
                <ion-button size="small" fill="outline" (click)="fileInput.click()">
                  {{ nuevoMat.foto ? 'Cambiar foto' : 'Subir foto' }}
                </ion-button>
                @if (nuevoMat.foto) {
                  <ion-button size="small" fill="clear" color="danger" (click)="nuevoMat.foto = ''">Quitar foto</ion-button>
                }
              </div>
              @if (nuevoMat.foto) {
                <div style="margin-top:8px; background:#fafafa; border:1px solid #ddd; border-radius:10px; padding:8px; text-align:center;">
                  <img [src]="nuevoMat.foto" alt="Vista previa" style="max-width:100%; max-height:180px; object-fit:contain;" />
                </div>
              }
            </div>

            <ion-item><ion-select label="Unidad de medida" labelPlacement="floating" [(ngModel)]="nuevoMat.unidad">
              <ion-select-option value="pares">pares</ion-select-option>
              <ion-select-option value="metros">metros</ion-select-option>
              <ion-select-option value="unidades">unidades</ion-select-option>
              <ion-select-option value="m²">m²</ion-select-option>
              <ion-select-option value="conos">conos</ion-select-option>
              <ion-select-option value="láminas">láminas</ion-select-option>
            </ion-select></ion-item>
            <ion-item><ion-input label="Stock actual" labelPlacement="floating" type="number" [(ngModel)]="nuevoMat.stockActual" /></ion-item>
            <ion-item><ion-input label="Stock mínimo (alerta)" labelPlacement="floating" type="number" [(ngModel)]="nuevoMat.stockMinimo" /></ion-item>
            <ion-item><ion-input label="Precio referencia compra (opcional)" labelPlacement="floating" type="number" [(ngModel)]="nuevoMat.precioReferencia" /></ion-item>
            <ion-item><ion-select label="Locales / tiendas que lo venden" labelPlacement="floating" [multiple]="true" [(ngModel)]="nuevoMat.proveedoresIds">
              @for (pr of proveedores(); track pr.id) {
                <ion-select-option [value]="pr.id">{{ pr.nombre }}{{ pr.direccion ? ' (' + pr.direccion + ')' : '' }}</ion-select-option>
              }
            </ion-select></ion-item>

            <div style="margin-top:12px; display:flex; gap:8px;">
              <ion-button (click)="guardarMaterial()">{{ editandoMatId ? 'Guardar cambios' : 'Guardar material' }}</ion-button>
              <ion-button fill="outline" color="medium" (click)="limpiarMaterial()">Cancelar</ion-button>
            </div>
          </ion-card-content></ion-card>
        }

        <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center; margin-bottom:14px;">
          <ion-input
            placeholder="Buscar material o referencia..."
            [(ngModel)]="busqueda"
            style="flex:1; min-width:200px; border:1px solid #ddd; border-radius:8px; --padding-start:12px; background:#fff;"
          />
          <ion-button size="small" [fill]="soloFaltantes ? 'outline' : 'solid'" (click)="soloFaltantes = false">Todos</ion-button>
          <ion-button size="small" color="warning" [fill]="soloFaltantes ? 'solid' : 'outline'" (click)="soloFaltantes = true">Por comprar</ion-button>
        </div>

        <!-- CUADRÍCULA DE TARJETAS TIPO CATÁLOGO -->
        <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(250px, 1fr)); gap:16px;">
          @for (m of materialesFiltrados(); track m.id) {
            <ion-card style="margin:0; border-radius:14px; overflow:hidden; display:flex; flex-direction:column; justify-content:space-between; box-shadow:0 2px 10px rgba(0,0,0,0.06);">
              <div>
                <div style="width:100%; height:190px; background:#f4f5f7; display:flex; justify-content:center; align-items:center; overflow:hidden; border-bottom:1px solid #eee;">
                  @if (m.foto) {
                    <img [src]="m.foto" [alt]="m.nombre" style="width:100%; height:100%; object-fit:contain; padding:6px;" />
                  } @else {
                    <span style="font-size:13px; opacity:0.5;">Sin foto</span>
                  }
                </div>

                <ion-card-content style="text-align:center; padding:14px 12px 8px;">
                  <div style="font-size:15px; font-weight:600; min-height:38px; display:flex; align-items:center; justify-content:center;">
                    {{ m.nombre }}
                  </div>

                  <div
                    style="font-size:21px; font-weight:800; margin-top:6px;"
                    [style.color]="estado(m) === 'Agotado' ? '#c0392b' : (estado(m) === 'Bajo' ? '#d68910' : '#27ae60')"
                  >
                    {{ m.stockActual | number:'1.1-1' }} {{ m.unidad }}
                  </div>

                  <div style="font-size:12px; opacity:0.75; margin-top:4px;">
                    Mínimo: <strong>{{ m.stockMinimo }} {{ m.unidad }}</strong>
                    @if (m.precioReferencia) {
                      <span> · Ref: {{ m.precioReferencia | number:'1.0-2' }}</span>
                    }
                  </div>

                  @if (proveedoresDeMaterial(m).length) {
                    <div style="margin-top:8px; padding-top:6px; border-top:1px solid #eee; font-size:12px; text-align:left;">
                      <strong>Dónde comprar:</strong>
                      @for (prov of proveedoresDeMaterial(m); track prov.id) {
                        <div>• {{ prov.nombre }}{{ prov.telefono ? ' (' + prov.telefono + ')' : '' }}</div>
                      }
                    </div>
                  }
                </ion-card-content>
              </div>

              <div style="padding:8px 12px 12px; display:flex; flex-direction:column; gap:6px;">
                <div style="display:flex; gap:6px; justify-content:center;">
                  <ion-button size="small" style="flex:1;" (click)="entrada(m)">+ Entrada</ion-button>
                  <ion-button size="small" color="warning" style="flex:1;" [disabled]="+m.stockActual <= 0" (click)="salida(m)">- Salida</ion-button>
                </div>
                <div style="display:flex; gap:6px; justify-content:center;">
                  <ion-button size="small" fill="outline" style="flex:1;" (click)="editarMaterial(m)">Editar</ion-button>
                  <ion-button size="small" fill="outline" color="danger" (click)="eliminarMaterial(m.id!)">Eliminar</ion-button>
                </div>
              </div>
            </ion-card>
          }
        </div>
      }

      <!-- PESTAÑA 2: LOCALES / TIENDAS / PROVEEDORES -->
      @if (tab === 'proveedores') {
        <ion-card><ion-card-content>
          <strong>{{ editandoProvId ? 'Editar local / proveedor' : 'Nuevo local o tienda de insumos' }}</strong>
          <ion-item><ion-input label="Nombre del local o almacén *" labelPlacement="floating" [(ngModel)]="nuevoProv.nombre" /></ion-item>
          <ion-item><ion-input label="Persona de contacto" labelPlacement="floating" [(ngModel)]="nuevoProv.contacto" /></ion-item>
                    <ion-item><ion-input label="Teléfono / WhatsApp" labelPlacement="floating" [(ngModel)]="nuevoProv.telefono" /></ion-item>
          <ion-item><ion-input label="Dirección / Ciudad / Sector" labelPlacement="floating" [(ngModel)]="nuevoProv.direccion" /></ion-item>
          <ion-item><ion-input label="Notas (horarios, qué insumos vende)" labelPlacement="floating" [(ngModel)]="nuevoProv.notas" /></ion-item>

          <div style="margin-top:12px; display:flex; gap:8px;">
            <ion-button (click)="guardarProveedor()">{{ editandoProvId ? 'Guardar cambios' : 'Guardar local' }}</ion-button>
            @if (editandoProvId) {
              <ion-button fill="outline" color="medium" (click)="limpiarProveedor()">Cancelar</ion-button>
            }
          </div>
        </ion-card-content></ion-card>

        @for (pr of proveedores(); track pr.id) {
          <ion-card>
            <ion-card-header>
              <ion-card-title>{{ pr.nombre }}</ion-card-title>
              <ion-card-subtitle>{{ pr.direccion || 'Sin dirección' }}</ion-card-subtitle>
            </ion-card-header>
            <ion-card-content>
              @if (pr.contacto) { <div>Contacto: <strong>{{ pr.contacto }}</strong></div> }
              @if (pr.telefono) { <div>Teléfono: <strong>{{ pr.telefono }}</strong></div> }
              @if (pr.notas) { <div style="font-size:13px; margin-top:4px; opacity:0.85;">{{ pr.notas }}</div> }

              @if (materialesDeProveedor(pr.id!).length) {
                <div style="margin-top:8px; font-size:13px;">
                  <strong>Insumos vinculados:</strong> {{ materialesDeProveedor(pr.id!).join(', ') }}
                </div>
              }

              <div style="margin-top:10px; display:flex; gap:8px;">
                <ion-button size="small" fill="outline" (click)="editarProveedor(pr)">Editar</ion-button>
                <ion-button size="small" fill="outline" color="danger" (click)="eliminarProveedor(pr.id!)">Eliminar</ion-button>
              </div>
            </ion-card-content>
          </ion-card>
        }
      }

      <!-- PESTAÑA 3: HISTORIAL DE MOVIMIENTOS -->
      @if (tab === 'historial') {
        @for (mov of (movimientos$ | async) ?? []; track mov.id) {
          <ion-card><ion-card-content style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
            <div>
              <strong>{{ nombreMaterial(mov) }}</strong>
              <span class="tag" style="margin-left:6px;" [class.ok]="mov.tipo==='entrada'" [class.low]="mov.tipo==='salida'">
                {{ mov.tipo === 'entrada' ? '+' : '-' }}{{ mov.cantidad }} {{ mov.unidad }}
              </span>
              <div style="font-size:13px; margin-top:4px;">{{ mov.referencia }}</div>
              @if (fechaMillis(mov.fecha); as ms) {
                <div style="font-size:11px; opacity:0.7;">{{ ms | date:'dd/MM/yyyy HH:mm' }}</div>
              }
            </div>
          </ion-card-content></ion-card>
        }
      }
    </ion-content>`,
})
export class MaterialesPage {
  private data = inject(DataService);
  private alert = inject(AlertController);

  materiales = toSignal(this.data.materiales$(), { initialValue: [] });
  proveedores = toSignal(this.data.proveedores$(), { initialValue: [] });
  movimientos$ = this.data.movimientos$();

  tab: 'stock' | 'proveedores' | 'historial' = 'stock';
  mostrarFormMat = false;
  soloFaltantes = false;
  busqueda = '';

  editandoMatId: string | null = null;
  nuevoMat = { nombre: '', unidad: 'pares', stockActual: 0, stockMinimo: 0, foto: '', precioReferencia: 0, proveedoresIds: [] as string[] };

  editandoProvId: string | null = null;
  nuevoProv = { nombre: '', contacto: '', telefono: '', direccion: '', notas: '' };

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  estado = (m: Material) => (+m.stockActual <= 0 ? 'Agotado' : +m.stockActual <= +m.stockMinimo ? 'Bajo' : 'OK');

  materialesFiltrados(): Material[] {
    const q = this.busqueda.trim().toLowerCase();
    return this.materiales().filter(m => {
      if (this.soloFaltantes && this.estado(m) === 'OK') return false;
      if (q && !m.nombre.toLowerCase().includes(q)) return false;
      return true;
    });
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  abrirFormularioNuevo() {
    if (this.mostrarFormMat && !this.editandoMatId) {
      this.mostrarFormMat = false;
    } else {
      this.limpiarMaterial();
      this.mostrarFormMat = true;
    }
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
        this.nuevoMat.foto = canvas.toDataURL('image/jpeg', 0.75);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(archivo);
    input.value = '';
  }

  proveedoresDeMaterial(m: Material): Proveedor[] {
    const ids = m.proveedoresIds ?? [];
    return this.proveedores().filter(p => p.id && ids.includes(p.id));
  }

  materialesDeProveedor(provId: string): string[] {
    return this.materiales()
      .filter(m => (m.proveedoresIds ?? []).includes(provId))
      .map(m => m.nombre);
  }

  nombreMaterial(mov: MovimientoInventario): string {
    if (mov.materialNombre) return mov.materialNombre;
    return this.materiales().find(m => m.id === mov.materialId)?.nombre ?? 'Material';
  }

  fechaMillis(fecha: unknown): number | null {
    if (!fecha) return null;
    if (typeof fecha === 'number') return fecha;
    const ts = fecha as { toMillis?: () => number; seconds?: number };
    if (typeof ts.toMillis === 'function') return ts.toMillis();
    if (typeof ts.seconds === 'number') return ts.seconds * 1000;
    return null;
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  editarMaterial(m: Material) {
    if (!m.id) return;
    this.editandoMatId = m.id;
    this.mostrarFormMat = true;
    this.nuevoMat = {
      nombre: m.nombre,
      unidad: m.unidad,
      stockActual: Number(m.stockActual) || 0,
      stockMinimo: Number(m.stockMinimo) || 0,
      foto: m.foto ?? '',
      precioReferencia: Number(m.precioReferencia) || 0,
      proveedoresIds: [...(m.proveedoresIds ?? [])],
    };
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  limpiarMaterial() {
    this.editandoMatId = null;
    this.mostrarFormMat = false;
    this.nuevoMat = { nombre: '', unidad: 'pares', stockActual: 0, stockMinimo: 0, foto: '', precioReferencia: 0, proveedoresIds: [] };
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  guardarMaterial() {
    if (!this.nuevoMat.nombre.trim() || !this.nuevoMat.unidad.trim()) return;
    const payload: Material = {
      nombre: this.nuevoMat.nombre.trim(),
      unidad: this.nuevoMat.unidad.trim(),
      stockActual: +this.nuevoMat.stockActual,
      stockMinimo: +this.nuevoMat.stockMinimo,
      foto: this.nuevoMat.foto || '',
      precioReferencia: +this.nuevoMat.precioReferencia || 0,
      proveedoresIds: this.nuevoMat.proveedoresIds,
    };

    if (this.editandoMatId) {
      this.data.actualizarMaterial(this.editandoMatId, payload);
    } else {
      this.data.crearMaterial(payload);
    }
    this.limpiarMaterial();
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  eliminarMaterial(id: string) {
    this.data.eliminarMaterial(id);
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  editarProveedor(pr: Proveedor) {
    if (!pr.id) return;
    this.editandoProvId = pr.id;
    this.nuevoProv = {
      nombre: pr.nombre,
      contacto: pr.contacto ?? '',
      telefono: pr.telefono ?? '',
      direccion: pr.direccion ?? '',
      notas: pr.notas ?? '',
    };
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  limpiarProveedor() {
    this.editandoProvId = null;
    this.nuevoProv = { nombre: '', contacto: '', telefono: '', direccion: '', notas: '' };
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  guardarProveedor() {
    if (!this.nuevoProv.nombre.trim()) return;
    const payload = {
      nombre: this.nuevoProv.nombre.trim(),
      contacto: this.nuevoProv.contacto.trim(),
      telefono: this.nuevoProv.telefono.trim(),
      direccion: this.nuevoProv.direccion.trim(),
      notas: this.nuevoProv.notas.trim(),
    };

    if (this.editandoProvId) {
      this.data.actualizarProveedor(this.editandoProvId, payload);
    } else {
      this.data.crearProveedor({ ...payload, creado: Date.now() });
    }
    this.limpiarProveedor();
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  eliminarProveedor(id: string) {
    this.data.eliminarProveedor(id);
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  async entrada(m: Material) {
    const a = await this.alert.create({
      header: `Entrada: ${m.nombre}`,
      inputs: [{ name: 'c', type: 'number', placeholder: `Cantidad (${m.unidad})` }],
      buttons: [
        'Cancelar',
        {
          text: 'Guardar',
          handler: (d: { c: string }) => {
            const c = Number(d.c);
            if (!c || c <= 0) return false;
            this.data.entradaMaterial(m.id!, c, m.unidad);
            return true;
          },
        },
      ],
    });
    await a.present();
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  async salida(m: Material) {
    const stockDisponible = Number(m.stockActual) || 0;
    const a = await this.alert.create({
      header: `Salida: ${m.nombre}`,
      subHeader: `Disponible: ${stockDisponible} ${m.unidad}`,
      inputs: [
        { name: 'c', type: 'number', placeholder: `Cantidad a usar (${m.unidad})` },
        { name: 'ref', type: 'text', placeholder: 'Motivo / Orden (opcional)' },
      ],
      buttons: [
        'Cancelar',
        {
          text: 'Descontar',
          handler: (d: { c: string; ref: string }) => {
            const c = Number(d.c);
                        if (!c || c <= 0) return false;
            if (c > stockDisponible) {
              this.avisarStockInsuficiente(m, stockDisponible);
              return false;
            }
            this.data.salidaMaterial(m.id!, c, m.unidad, d.ref?.trim() || 'Salida manual');
            return true;
          },
        },
      ],
    });
    await a.present();
  }

  private async avisarStockInsuficiente(m: Material, disponible: number) {
    const aviso = await this.alert.create({
      header: 'Stock insuficiente',
      message: `Solo tienes ${disponible} ${m.unidad} disponibles de ${m.nombre}.`,
      buttons: ['Entendido'],
    });
    await aviso.present();
  }
}
