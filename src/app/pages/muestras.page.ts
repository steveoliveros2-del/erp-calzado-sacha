import { AsyncPipe } from '@angular/common';
import { Component, ViewChild, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonMenuButton, IonCard,
  IonCardContent, IonItem, IonInput, IonButton, IonSelect, IonSelectOption, IonSegment, IonSegmentButton, IonLabel, AlertController,
} from '@ionic/angular/standalone';
import { BehaviorSubject, combineLatest, map } from 'rxjs';

import { slug } from '../config/etapas';
import type { Muestra } from '../models';
import { DataService } from '../services/data.service';

@Component({
  selector: 'app-muestras',
  standalone: true,
  imports: [AsyncPipe, FormsModule, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonMenuButton, IonCard, IonCardContent, IonItem, IonInput, IonButton, IonSelect, IonSelectOption, IonSegment, IonSegmentButton, IonLabel],
  template: `
    <ion-header><ion-toolbar>
      <ion-buttons slot="start"><ion-menu-button /></ion-buttons>
      <ion-title>Muestras y Desarrollo</ion-title>
    </ion-toolbar></ion-header>
    <ion-content class="ion-padding">
      <!-- ENCABEZADO Y BOTÓN NUEVA MUESTRA -->
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
        <div style="font-size:20px; font-weight:700;">Prototipos y Colecciones · Calzado Sacha</div>
        <ion-button (click)="abrirFormularioNuevo()">
          {{ mostrarForm ? 'Cerrar formulario' : '+ Nueva Muestra' }}
        </ion-button>
      </div>

      <!-- FORMULARIO DE PROTOTIPO -->
      @if (mostrarForm) {
        <ion-card style="margin-bottom:16px;"><ion-card-content>
          <strong>{{ editandoId ? 'Editar muestra / prototipo' : 'Registrar nueva muestra' }}</strong>
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:8px;">
            <ion-item><ion-input label="Nombre / Código prototipo *" labelPlacement="floating" [(ngModel)]="form.nombre" /></ion-item>
            <ion-item><ion-input label="Colección / Feria (ej. IFLS 2027)" labelPlacement="floating" [(ngModel)]="form.coleccion" /></ion-item>
          </div>

          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:8px;">
            <ion-item><ion-input label="Horma" labelPlacement="floating" [(ngModel)]="form.horma" /></ion-item>
            <ion-item><ion-input label="Suela / Tacón" labelPlacement="floating" [(ngModel)]="form.suela" /></ion-item>
            <ion-item><ion-select label="Etapa de desarrollo" labelPlacement="floating" [(ngModel)]="form.estado">
              <ion-select-option value="diseno">Diseño / Boceto</ion-select-option>
              <ion-select-option value="prototipo">Prototipo en taller</ion-select-option>
              <ion-select-option value="correccion">En corrección / Ajuste</ion-select-option>
              <ion-select-option value="aprobada">Aprobada</ion-select-option>
            </ion-select></ion-item>
          </div>

          <div style="margin-top:12px;">
            <strong style="font-size:13px;">Foto del prototipo:</strong>
            <div style="margin-top:6px; display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
              <input #fileInput type="file" accept="image/*" style="display:none" (change)="onSeleccionarFoto($event)" />
              <ion-button size="small" fill="outline" (click)="fileInput.click()">
                {{ form.foto ? 'Cambiar foto' : 'Subir foto' }}
              </ion-button>
              @if (form.foto) {
                <ion-button size="small" fill="clear" color="danger" (click)="form.foto = ''">Quitar foto</ion-button>
              }
            </div>
            @if (form.foto) {
              <div style="margin-top:8px; background:#fafafa; border:1px solid #ddd; border-radius:10px; padding:8px; text-align:center;">
                <img [src]="form.foto" alt="Vista previa" style="max-width:100%; max-height:200px; object-fit:contain;" />
              </div>
            }
          </div>

          <div style="margin-top:12px;">
            <strong style="font-size:13px;">Colores de prueba:</strong>
            <div style="display:flex; gap:8px; align-items:center;">
              <ion-item style="flex:1"><ion-input label="Ej. Miel, Vino, Hueso" labelPlacement="floating" [(ngModel)]="nuevoColor" (keyup.enter)="agregarColor()" /></ion-item>
              <ion-button size="small" (click)="agregarColor()">Agregar</ion-button>
            </div>
            @if (form.colores.length) {
              <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:6px;">
                @for (c of form.colores; track $index) {
                  <span class="tag">{{ c }} <button type="button" style="background:none; border:none; font-weight:bold; cursor:pointer; padding:0 0 0 4px;" (click)="quitarColor($index)">×</button></span>
                }
              </div>
            }
          </div>

          <ion-item style="margin-top:8px;">
            <ion-input label="Notas técnicas / Correcciones pendientes" labelPlacement="floating" [(ngModel)]="form.notasDesarrollo" />
          </ion-item>

          <div style="margin-top:14px; display:flex; gap:8px;">
            <ion-button (click)="guardar()">{{ editandoId ? 'Guardar cambios' : 'Guardar muestra' }}</ion-button>
            <ion-button fill="outline" color="medium" (click)="limpiar()">Cancelar</ion-button>
          </div>
        </ion-card-content></ion-card>
      }

      <!-- FILTRO PESTAÑAS -->
      <ion-segment [ngModel]="filtroTab" (ngModelChange)="cambiarTab($event)" style="margin-bottom:14px;">
        <ion-segment-button value="desarrollo"><ion-label>En desarrollo</ion-label></ion-segment-button>
        <ion-segment-button value="aprobadas"><ion-label>Aprobadas para catálogo</ion-label></ion-segment-button>
      </ion-segment>

      <!-- CUADRÍCULA DE MUESTRAS -->
      @if (muestras$ | async; as lista) {
        @if (!lista.length) {
          <p style="font-size:13px; opacity:0.75;">No hay muestras registradas en esta sección.</p>
        }

        <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(270px, 1fr)); gap:16px;">
          @for (m of lista; track m.id) {
            <ion-card style="margin:0; border-radius:14px; overflow:hidden; display:flex; flex-direction:column; justify-content:space-between;">
              <div>
                <div style="width:100%; height:195px; background:#f4f5f7; display:flex; justify-content:center; align-items:center; overflow:hidden; border-bottom:1px solid #eee;">
                  @if (m.foto) {
                    <img [src]="m.foto" [alt]="m.nombre" style="width:100%; height:100%; object-fit:contain; padding:6px;" />
                  } @else {
                    <span style="font-size:13px; opacity:0.5;">Sin foto de prototipo</span>
                  }
                </div>

                <ion-card-content style="padding:14px;">
                  <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:6px;">
                    <div style="font-size:17px; font-weight:700;">{{ m.nombre }}</div>
                    <span class="tag" [class.ok]="m.estado==='aprobada'" [class.low]="m.estado==='correccion'">
                      {{ textoEstado(m.estado) }}
                    </span>
                  </div>

                  @if (m.coleccion) {
                    <div style="font-size:12px; color:#b03a5b; font-weight:600; margin-top:2px;">Colección: {{ m.coleccion }}</div>
                  }

                  <div style="font-size:12px; margin-top:8px; opacity:0.85;">
                    @if (m.horma) { <div><strong>Horma:</strong> {{ m.horma }}</div> }
                    @if (m.suela) { <div><strong>Suela:</strong> {{ m.suela }}</div> }
                  </div>

                  @if (m.colores?.length) {
                    <div style="display:flex; gap:4px; flex-wrap:wrap; margin-top:8px;">
                      @for (col of m.colores; track col) {
                        <span class="tag">{{ col }}</span>
                      }
                    </div>
                  }

                  @if (m.notasDesarrollo) {
                    <div style="margin-top:8px; padding:8px; background:#fafafa; border-radius:6px; font-size:12px; border-left:3px solid #b03a5b;">
                      {{ m.notasDesarrollo }}
                    </div>
                  }
                </ion-card-content>
              </div>

              <div style="padding:8px 12px 12px; display:flex; gap:6px; flex-wrap:wrap;">
                @if (m.estado !== 'aprobada') {
                  <ion-button size="small" color="success" style="flex:1;" (click)="aprobarYPasarACatalogo(m)">
                    Aprobar → Catálogo
                  </ion-button>
                }
                <ion-button size="small" fill="outline" (click)="editar(m)">Editar</ion-button>
                <ion-button size="small" fill="clear" color="danger" (click)="eliminar(m.id!)">×</ion-button>
              </div>
            </ion-card>
          }
        </div>
      }
    </ion-content>`,
})
export class MuestrasPage {
  @ViewChild(IonContent) content?: IonContent;
  private data = inject(DataService);
  private alert = inject(AlertController);

  mostrarForm = false;
  editandoId: string | null = null;
  nuevoColor = '';
  filtroTab: 'desarrollo' | 'aprobadas' = 'desarrollo';
  private tab$ = new BehaviorSubject<'desarrollo' | 'aprobadas'>('desarrollo');

  form = {
    nombre: '',
    coleccion: '',
    foto: '',
    colores: [] as string[],
    horma: '',
    suela: '',
    notasDesarrollo: '',
    estado: 'diseno' as Muestra['estado'],
  };

  muestras$ = combineLatest([this.data.muestras$(), this.tab$]).pipe(
    map(([items, tab]) =>
      items.filter(m => (tab === 'aprobadas' ? m.estado === 'aprobada' : m.estado !== 'aprobada')),
    ),
  );

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  cambiarTab(t: 'desarrollo' | 'aprobadas') {
    this.filtroTab = t;
    this.tab$.next(t);
  }

  textoEstado(est: Muestra['estado']): string {
    const mapa: Record<Muestra['estado'], string> = {
      diseno: 'Diseño',
      prototipo: 'Prototipo',
      correccion: 'En corrección',
      aprobada: 'Aprobada',
    };
    return mapa[est];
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
        this.form.foto = canvas.toDataURL('image/jpeg', 0.75);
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
    if (!this.form.colores.some(x => x.toLowerCase() === c.toLowerCase())) {
      this.form.colores.push(c);
    }
    this.nuevoColor = '';
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  quitarColor(idx: number) {
    this.form.colores.splice(idx, 1);
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  editar(m: Muestra) {
    this.editandoId = m.id ?? null;
    this.mostrarForm = true;
    this.form = {
      nombre: m.nombre,
      coleccion: m.coleccion ?? '',
      foto: m.foto ?? '',
      colores: [...(m.colores ?? [])],
      horma: m.horma ?? '',
      suela: m.suela ?? '',
      notasDesarrollo: m.notasDesarrollo ?? '',
      estado: m.estado,
    };
    this.content?.scrollToTop(300);
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  limpiar() {
    this.editandoId = null;
    this.mostrarForm = false;
    this.nuevoColor = '';
    this.form = {
      nombre: '',
      coleccion: '',
      foto: '',
      colores: [],
      horma: '',
      suela: '',
      notasDesarrollo: '',
      estado: 'diseno',
    };
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  guardar() {
    if (!this.form.nombre.trim()) return;
    const payload = {
      nombre: this.form.nombre.trim(),
      coleccion: this.form.coleccion.trim(),
      foto: this.form.foto,
      colores: this.form.colores,
      horma: this.form.horma.trim(),
      suela: this.form.suela.trim(),
      notasDesarrollo: this.form.notasDesarrollo.trim(),
      estado: this.form.estado,
    };

    if (this.editandoId) {
      this.data.actualizarMuestra(this.editandoId, payload);
    } else {
      this.data.crearMuestra({ ...payload, creada: Date.now() });
    }
    this.limpiar();
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  async aprobarYPasarACatalogo(m: Muestra) {
    if (!m.id) return;
    const alerta = await this.alert.create({
      header: 'Aprobar muestra',
      message: `¿Confirmas aprobar "${m.nombre}" y crear automáticamente su ficha en el Catálogo de Referencias?`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Sí, aprobar y crear',
          handler: () => {
            this.data.actualizarMuestra(m.id!, { estado: 'aprobada' });
            this.data.crearReferencia({
              modelo: m.nombre,
              modeloId: slug(m.nombre),
              foto: m.foto ?? '',
              colores: m.colores ?? [],
              insumos: [],
              costosProduccion: [],
              manoObra: [],
              porcentajeGanancia: 30,
              creada: Date.now(),
            });
          },
        },
      ],
    });
    await alerta.present();
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  eliminar(id: string) {
    this.data.eliminarMuestra(id);
  }
}
