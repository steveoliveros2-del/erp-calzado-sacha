import { DecimalPipe } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import {
  IonHeader, IonToolbar, IonContent, IonCard, IonCardContent, IonButton, IonIcon, IonInput, IonSelect, IonSelectOption, AlertController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { cartOutline, bagCheckOutline, trashOutline, logoWhatsapp, searchOutline, closeOutline, logoGoogle, logOutOutline } from 'ionicons/icons';

import { ChatbotTiendaComponent } from '../components/chatbot-tienda.component';
import { slug } from '../config/etapas';
import type { ItemPedido, Referencia } from '../models';
import { AuthService } from '../services/auth.service';
import { DataService } from '../services/data.service';


const WHATSAPP_VENTAS = '573168762181';
const TALLAS_TIENDA = ['34', '35', '36', '37', '38', '39', '40', '41'] as const;

@Component({
  selector: 'app-tienda',
  standalone: true,
imports: [
  DecimalPipe, FormsModule, IonHeader, IonToolbar, IonContent, IonCard, IonCardContent,
  IonButton, IonIcon, IonInput, IonSelect, IonSelectOption, ChatbotTiendaComponent,
],
  template: `
    <ion-header>
      <ion-toolbar style="--background: #ffffff; --border-color: #e2e8f0;">
        <div style="max-width: 1200px; margin: 0 auto; padding: 6px 14px; display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap;">
          <div style="display: flex; align-items: center; gap: 10px;">
            <img src="assets/sachalogoprinc.png" alt="Calzado Sacha" style="height: 44px; object-fit: contain;" />
            <span style="font-size: 13px; font-weight: 700; color: #b03a5b; background: #fdf2f5; padding: 4px 10px; border-radius: 999px;">
              Tienda Online
            </span>
          </div>

          <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
            @if (auth.user(); as u) {
              <span style="font-size: 13px; font-weight: 600; color: #334155;">Hola, {{ u.nombre }}</span>
              <ion-button size="small" fill="outline" color="medium" (click)="auth.logout()">
                <ion-icon slot="start" name="log-out-outline" />
                Salir
              </ion-button>
            } @else {
              <ion-button size="small" fill="outline" color="dark" (click)="iniciarConGoogle()">
                <ion-icon slot="start" name="logo-google" />
                Iniciar sesión
              </ion-button>
            }

            <ion-button (click)="carritoAbierto.set(!carritoAbierto())">
              <ion-icon slot="start" name="cart-outline" />
              <span>Carrito ({{ totalParesCarrito() }})</span>
            </ion-button>
          </div>
        </div>
      </ion-toolbar>
    </ion-header>

    <ion-content style="--background: #f8fafc;">
      <div style="max-width: 1200px; margin: 0 auto; padding: 16px;">
        <!-- BANNER BIENVENIDA Y BUSCADOR -->
        <div style="background: linear-gradient(135deg, #b03a5b 0%, #882642 100%); color: #fff; border-radius: 16px; padding: 22px 20px; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 16px;">
          <div>
            <div style="font-size: 22px; font-weight: 800; letter-spacing: -0.3px;">Colección Calzado Sacha</div>
            <div style="font-size: 14px; opacity: 0.9; margin-top: 4px;">Ventas al por menor con envío nacional · Selecciona tu modelo, color y talla.</div>
          </div>
          <div style="background: #fff; border-radius: 10px; padding: 4px 12px; display: flex; align-items: center; gap: 8px; min-width: min(300px, 100%);">
            <ion-icon name="search-outline" style="color: #64748b; font-size: 18px;" />
            <input
              type="text"
              [(ngModel)]="busqueda"
              placeholder="Buscar modelo o color..."
              style="border: none; outline: none; padding: 8px 0; font-size: 14px; color: #1e293b; width: 100%; background: transparent;"
            />
          </div>
        </div>

        <!-- PANEL DEL CARRITO DE COMPRAS -->
        @if (carritoAbierto()) {
          <ion-card style="margin: 0 0 20px 0; border: 2px solid #b03a5b;">
            <ion-card-content>
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                <strong style="font-size: 17px; color: #b03a5b;">Tu Carrito de Compra ({{ totalParesCarrito() }} pares)</strong>
                <button type="button" (click)="carritoAbierto.set(false)" style="background: none; border: none; cursor: pointer; padding: 4px;">
                  <ion-icon name="close-outline" style="font-size: 22px; color: #64748b;" />
                </button>
              </div>

              @if (!carrito().length) {
                <p style="font-size: 14px; color: #64748b;">Aún no has agregado zapatos a tu carrito. Elige un modelo abajo.</p>
              } @else {
                @for (it of carrito(); track $index) {
                  <div style="padding: 10px 0; border-bottom: 1px solid #eee; display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap;">
                    <div>
                      <strong style="font-size: 15px;">{{ it.modelo }}</strong> · <span>Color: {{ it.color }}</span><br>
                      <span style="font-size: 13px; color: #64748b;">Tallaje: <strong>{{ it.talla }}</strong> ({{ it.cantidad }} par/es) · \${{ it.precioUnitario | number:'1.0-0' }} c/u</span>
                    </div>
                    <div style="display: flex; align-items: center; gap: 10px;">
                      <strong style="font-size: 15px; color: #b03a5b;">\${{ it.subtotal | number:'1.0-0' }} COP</strong>
                      <ion-button size="small" fill="clear" color="danger" (click)="quitarDelCarrito($index)">
                        <ion-icon name="trash-outline" />
                      </ion-button>
                    </div>
                  </div>
                }

                <div style="margin-top: 14px; padding: 12px; background: #fdf2f5; border-radius: 10px; display: flex; justify-content: space-between; align-items: center;">
                  <span style="font-weight: 700; font-size: 15px;">TOTAL A PAGAR:</span>
                  <strong style="font-size: 20px; color: #b03a5b;">\${{ totalValorCarrito() | number:'1.0-0' }} COP</strong>
                </div>

                <!-- DATOS DE ENVÍO DEL CLIENTE -->
                <div style="margin-top: 16px;">
                  <strong style="font-size: 14px;">Datos para el envío de tu pedido:</strong>
                  <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 8px; margin-top: 6px;">
                    <ion-input fill="outline" label="Tu nombre completo *" labelPlacement="floating" [(ngModel)]="clienteForm.nombre" />
                    <ion-input fill="outline" label="Teléfono / WhatsApp *" labelPlacement="floating" type="tel" [(ngModel)]="clienteForm.telefono" />
                    <ion-input fill="outline" label="Ciudad y dirección de entrega *" labelPlacement="floating" [(ngModel)]="clienteForm.direccion" />
                  </div>
                </div>

                <div style="margin-top: 14px; display: flex; gap: 10px; flex-wrap: wrap;">
                  <ion-button color="success" [disabled]="enviando" (click)="finalizarPedido()">
                    <ion-icon slot="start" name="logo-whatsapp" />
                    {{ enviando ? 'Registrando pedido...' : 'Confirmar pedido por WhatsApp' }}
                  </ion-button>
                </div>
              }
            </ion-card-content>
          </ion-card>
        }

        <!-- CATÁLOGO DE PRODUCTOS -->
        @if (!productosVisibles().length) {
          <div style="text-align: center; padding: 40px 16px; color: #64748b;">
            No se encontraron modelos disponibles con ese filtro.
          </div>
        }

        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(265px, 1fr)); gap: 18px;">
          @for (r of productosVisibles(); track r.id) {
            <ion-card style="margin: 0; display: flex; flex-direction: column; justify-content: space-between;">
              <div>
                <div style="width: 100%; height: 220px; background: #fff; display: flex; justify-content: center; align-items: center; border-bottom: 1px solid #f1f5f9; overflow: hidden;">
                  @if (r.foto) {
                    <img [src]="r.foto" [alt]="r.modelo" style="width: 100%; height: 100%; object-fit: contain; padding: 10px;" />
                  } @else {
                    <span style="font-size: 13px; color: #94a3b8;">Imagen próximamente</span>
                  }
                </div>

                <ion-card-content style="padding: 14px;">
                  <div style="font-size: 18px; font-weight: 800; color: #0f172a;">{{ r.modelo }}</div>
                  <div style="font-size: 20px; font-weight: 800; color: #b03a5b; margin-top: 4px;">
                    \${{ precioProducto(r) | number:'1.0-0' }} <span style="font-size: 12px; font-weight: 600;">COP</span>
                  </div>

                  <div style="display: grid; grid-template-columns: 1.3fr 1fr; gap: 8px; margin-top: 12px;">
                    <ion-select
                      interface="popover"
                      label="Color"
                      labelPlacement="stacked"
                      [ngModel]="seleccionColor[r.id!] ?? (r.colores?.[0] || 'Estándar')"
                      (ngModelChange)="seleccionColor[r.id!] = $event"
                    >
                      @if (r.colores?.length) {
                        @for (c of r.colores; track c) {
                          <ion-select-option [value]="c">{{ c }}</ion-select-option>
                        }
                      } @else {
                        <ion-select-option value="Estándar">Estándar</ion-select-option>
                      }
                    </ion-select>

                    <ion-select
                      interface="popover"
                      label="Talla"
                      labelPlacement="stacked"
                      [ngModel]="seleccionTalla[r.id!] ?? '37'"
                      (ngModelChange)="seleccionTalla[r.id!] = $event"
                    >
                      @for (t of tallas; track t) {
                        <ion-select-option [value]="t">Talla {{ t }}</ion-select-option>
                      }
                    </ion-select>
                  </div>
                </ion-card-content>
              </div>

              <div style="padding: 0 14px 14px;">
                <ion-button expand="block" (click)="agregarAlCarrito(r)">
                  <ion-icon slot="start" name="bag-check-outline" />
                  Agregar al carrito
                </ion-button>
              </div>
            </ion-card>
          }
        </div>
           <div style="margin-top: 32px; padding: 18px 12px; border-top: 1px solid #e2e8f0; text-align: center; font-size: 12px; color: #64748b;">
            <strong>Sacha Shoes Colombia</strong> · Cra. 27 #20-24, Bucaramanga, Santander<br>
            WhatsApp Ventas: (+57) 316 876 2181 · info@sachashoes.com.co
   </div>

         </div>
 </ion-content>
 <app-chatbot-tienda />

  `,
})
export class TiendaPage {
  auth = inject(AuthService);
  private data = inject(DataService);
  private alert = inject(AlertController);
  private referencias = toSignal(this.data.referencias$(), { initialValue: [] });

  tallas = TALLAS_TIENDA;
  busqueda = '';
  carritoAbierto = signal(false);
  carrito = signal<ItemPedido[]>([]);
  enviando = false;

  seleccionColor: Record<string, string> = {};
  seleccionTalla: Record<string, string> = {};
  clienteForm = { nombre: '', telefono: '', direccion: '' };

  constructor() {
    addIcons({ cartOutline, bagCheckOutline, trashOutline, logoWhatsapp, searchOutline, closeOutline, logoGoogle, logOutOutline });
    effect(() => {
      const u = this.auth.user();
      if (u && !this.clienteForm.nombre) {
        this.clienteForm.nombre = u.nombre;
      }
    });
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  async iniciarConGoogle() {
    try {
      await this.auth.loginConGoogle();
    } catch (e: unknown) {
      const a = await this.alert.create({
        header: 'No se pudo iniciar sesión',
        message: (e as Error)?.message || 'Verifica que el inicio con Google esté habilitado en Firebase Authentication.',
        buttons: ['Cerrar'],
      });
      await a.present();
    }
  }

  productosVisibles = computed(() => {
    const q = this.busqueda.trim().toLowerCase();
    return this.referencias()
      .filter(r => r.enTienda !== false && this.precioProducto(r) > 0)
      .filter(r =>
        !q
        || r.modelo.toLowerCase().includes(q)
        || (r.colores ?? []).some(c => c.toLowerCase().includes(q)),
      );
  });

  precioProducto(r: Referencia): number {
    if (Number(r.precioDetal) > 0) return Number(r.precioDetal);
    const costo = (r.costosProduccion ?? []).reduce((a, b) => a + (Number(b.valor) || 0), 0)
      + (r.manoObra ?? []).reduce((a, b) => a + (Number(b.valor) || 0), 0);
    const mayorista = costo + (costo * (Number(r.porcentajeGanancia) || 30)) / 100;
    return Math.round(mayorista * 1.25);
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  agregarAlCarrito(r: Referencia) {
    const id = r.id ?? r.modelo;
    const color = this.seleccionColor[id] ?? r.colores?.[0] ?? 'Estándar';
    const talla = this.seleccionTalla[id] ?? '37';
    const precio = this.precioProducto(r);

    this.carrito.update(lista => {
      const idx = lista.findIndex(x => x.modeloId === slug(r.modelo) && x.color === color && x.talla.endsWith(`/${talla}`));
      if (idx >= 0) {
        const copia = [...lista];
        const nuevoCant = copia[idx].cantidad + 1;
        copia[idx] = {
          ...copia[idx],
          cantidad: nuevoCant,
          talla: `${nuevoCant}/${talla}`,
          subtotal: nuevoCant * precio,
        };
        return copia;
      }
      return [
        ...lista,
        {
          modelo: r.modelo,
          modeloId: slug(r.modelo),
          color,
          talla: `1/${talla}`,
          cantidad: 1,
          precioUnitario: precio,
          subtotal: precio,
        },
      ];
    });

    this.carritoAbierto.set(true);
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  quitarDelCarrito(idx: number) {
    this.carrito.update(lista => lista.filter((_, i) => i !== idx));
  }

  totalParesCarrito = computed(() => this.carrito().reduce((a, b) => a + b.cantidad, 0));
  totalValorCarrito = computed(() => this.carrito().reduce((a, b) => a + b.subtotal, 0));

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  async finalizarPedido() {
    const nombre = this.clienteForm.nombre.trim();
    const telefono = this.clienteForm.telefono.trim();
    const direccion = this.clienteForm.direccion.trim();

    if (!nombre || !telefono || !direccion) {
      const a = await this.alert.create({
        header: 'Datos incompletos',
        message: 'Por favor completa tu nombre, teléfono y ciudad/dirección de entrega.',
        buttons: ['Entendido'],
      });
      await a.present();
      return;
    }

    const items = this.carrito();
    if (!items.length) return;

    this.enviando = true;
    try {
      const totalPares = this.totalParesCarrito();
      const totalValor = this.totalValorCarrito();
      const primero = items[0];

      await this.data.crearPedido({
        cliente: `${nombre} (Tienda Online)`,
        telefonoCliente: telefono,
        direccionEntrega: direccion,
        modelo: items.length > 1 ? `${primero.modelo} (+${items.length - 1} ref.)` : primero.modelo,
        modeloId: primero.modeloId,
        color: items.length > 1 ? 'Varios' : primero.color,
        talla: items.length > 1 ? `${items.length} referencias` : primero.talla,
        cantidad: totalPares,
        items,
        precioUnitario: items.length === 1 ? primero.precioUnitario : 0,
        totalPedido: totalValor,
        montoPagado: 0,
        fechaEntrega: '',
        origen: 'tienda',
        feriaId: null,
        feriaNombre: 'Tienda Virtual',
        moneda: 'COP',
        pais: 'Colombia',
        estado: 'por_confirmar',
        viewers: [],
        creadoPor: this.auth.user()?.uid || 'cliente_web',
        creado: Date.now(),
      });

      const detalle = items
        .map(it => `• ${it.modelo} (${it.color}) - Talla ${it.talla}: $${it.subtotal.toLocaleString('es-CO')} COP`)
        .join('\n');

      const mensajeWa = [
        `Hola *Calzado Sacha*, acabo de realizar un pedido desde la *Tienda Online*:`,
        `*Cliente:* ${nombre}`,
        `*Teléfono:* ${telefono}`,
        `*Envío a:* ${direccion}`,
        `\n*Detalle del pedido:*`,
        detalle,
        `\n*Total:* $${totalValor.toLocaleString('es-CO')} COP (${totalPares} pares)`,
      ].join('\n');

      this.carrito.set([]);
      this.carritoAbierto.set(false);

      window.open('https://wa.me' + '/' + WHATSAPP_VENTAS + '?text=' + encodeURIComponent(mensajeWa), '_blank');
    } finally {
      this.enviando = false;
    }
  }
}
