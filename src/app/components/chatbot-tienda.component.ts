import type { ElementRef} from '@angular/core';
import { Component, ViewChild, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { IonButton, IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { chatbubbleEllipsesOutline, closeOutline, sendOutline, sparklesOutline, logoWhatsapp } from 'ionicons/icons';

import type { Referencia } from '../models';
import { DataService } from '../services/data.service';

const WHATSAPP_VENTAS = '573168762181';

interface MensajeTienda {
  autor: 'bot' | 'user';
  texto: string;
  mostrarWhatsApp?: boolean;
  hora: string;
}

@Component({
  selector: 'app-chatbot-tienda',
  standalone: true,
  imports: [FormsModule, IonButton, IonIcon],
  template: `
    <!-- BOTÓN FLOTANTE EXCLUSIVO DE TIENDA -->
    @if (!abierto()) {
      <button
        type="button"
        (click)="toggleChat()"
        title="Asesor Virtual Sacha Shoes Colombia"
        style="position:fixed; right:18px; bottom:18px; z-index:9999; background:#b03a5b; color:#fff; border:none; border-radius:999px; padding:12px 18px; display:flex; align-items:center; gap:8px; box-shadow:0 6px 20px rgba(176,58,91,0.38); cursor:pointer; font-weight:700; font-size:14px;"
      >
        <ion-icon name="chatbubble-ellipses-outline" style="font-size:20px;" />
        <span>¿Necesitas ayuda?</span>
      </button>
    }

    <!-- VENTANA DE CHAT PARA CLIENTES -->
    @if (abierto()) {
      <div style="position:fixed; right:16px; bottom:16px; z-index:9999; width:min(370px, calc(100vw - 32px)); height:min(520px, calc(100vh - 90px)); background:#fff; border:1px solid #e2e8f0; border-radius:16px; box-shadow:0 12px 32px rgba(15,23,42,0.18); display:flex; flex-direction:column; overflow:hidden;">
        <!-- CABECERA -->
        <div style="background:linear-gradient(135deg, #b03a5b 0%, #882642 100%); color:#fff; padding:12px 14px; display:flex; justify-content:space-between; align-items:center;">
          <div style="display:flex; align-items:center; gap:8px;">
            <ion-icon name="sparkles-outline" style="font-size:19px;" />
            <div>
              <div style="font-weight:700; font-size:14px; line-height:1.2;">Asesor Sacha Shoes Colombia</div>
              <div style="font-size:11px; opacity:0.9;">En línea · Atención al cliente</div>
            </div>
          </div>
          <button type="button" (click)="toggleChat()" style="background:none; border:none; color:#fff; cursor:pointer; padding:4px; display:flex;">
            <ion-icon name="close-outline" style="font-size:22px;" />
          </button>
        </div>

        <!-- MENSAJES -->
        <div #scrollBox style="flex:1; overflow-y:auto; padding:12px; background:#f8fafc; display:flex; flex-direction:column; gap:10px;">
          @for (m of mensajes(); track $index) {
            <div [style.align-self]="m.autor === 'user' ? 'flex-end' : 'flex-start'" style="max-width:86%;">
              <div
                [style.background]="m.autor === 'user' ? '#b03a5b' : '#ffffff'"
                [style.color]="m.autor === 'user' ? '#ffffff' : '#1e293b'"
                [style.border]="m.autor === 'user' ? 'none' : '1px solid #e2e8f0'"
                style="padding:9px 12px; border-radius:12px; font-size:13px; line-height:1.45; white-space:pre-line; box-shadow:0 1px 2px rgba(0,0,0,0.04);"
              >
                {{ m.texto }}
                @if (m.mostrarWhatsApp) {
                  <div style="margin-top:8px;">
                    <ion-button size="small" color="success" (click)="abrirWhatsApp()">
                      <ion-icon slot="start" name="logo-whatsapp" />
                      Hablar con un asesor
                    </ion-button>
                  </div>
                }
              </div>
              <div [style.text-align]="m.autor === 'user' ? 'right' : 'left'" style="font-size:10px; color:#94a3b8; margin-top:2px;">
                {{ m.hora }}
              </div>
            </div>
          }
        </div>

        <!-- PREGUNTAS FRECUENTES -->
        <div style="padding:6px 10px; background:#fff; border-top:1px solid #f1f5f9; display:flex; gap:6px; overflow-x:auto;">
          @for (sug of sugerencias; track sug) {
            <button
              type="button"
              (click)="enviarPregunta(sug)"
              style="white-space:nowrap; background:#fdf2f5; color:#b03a5b; border:1px solid #f5d0dc; border-radius:999px; padding:4px 10px; font-size:11px; font-weight:600; cursor:pointer;"
            >
              {{ sug }}
            </button>
          }
        </div>

        <!-- INPUT DE TEXTO -->
        <div style="padding:8px 10px; background:#fff; border-top:1px solid #e2e8f0; display:flex; gap:6px; align-items:center;">
          <input
            type="text"
            [(ngModel)]="textoInput"
            (keyup.enter)="enviar()"
            placeholder="Consulta tallas, modelos, envíos..."
            style="flex:1; border:1px solid #cbd5e1; border-radius:10px; padding:8px 10px; font-size:13px; outline:none;"
          />
          <button
            type="button"
            (click)="enviar()"
            style="background:#b03a5b; color:#fff; border:none; border-radius:10px; width:36px; height:36px; display:flex; justify-content:center; align-items:center; cursor:pointer;"
          >
            <ion-icon name="send-outline" style="font-size:16px;" />
          </button>
        </div>
      </div>
    }
  `,
})
export class ChatbotTiendaComponent {
  @ViewChild('scrollBox') scrollBox?: ElementRef<HTMLDivElement>;
  private data = inject(DataService);
  private referencias = toSignal(this.data.referencias$(), { initialValue: [] });

  abierto = signal(false);
  textoInput = '';
  sugerencias = [
    'Modelos disponibles',
    'Guía de tallas',
    'Envíos y pagos',
    'Ubicación y contacto',
  ];

  mensajes = signal<MensajeTienda[]>([
    {
      autor: 'bot',
      texto: '¡Hola! Bienvenido a Sacha Shoes Colombia. Estoy aquí para ayudarte con modelos, colores, guía de tallas, envíos nacionales o compras al por mayor.',
      hora: this.horaActual(),
    },
  ]);

  constructor() {
    addIcons({ chatbubbleEllipsesOutline, closeOutline, sendOutline, sparklesOutline, logoWhatsapp });
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  toggleChat() {
    this.abierto.update(v => !v);
    if (this.abierto()) this.bajarScroll();
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  abrirWhatsApp() {
    const msg = 'Hola Sacha Shoes Colombia, vengo desde la Tienda Online y me gustaría recibir asesoría.';
    window.open('https://wa.me' + WHATSAPP_VENTAS + '?text=' + encodeURIComponent(msg), '_blank');
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  enviarPregunta(q: string) {
    this.textoInput = q;
    this.enviar();
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  enviar() {
    const pregunta = this.textoInput.trim();
    if (!pregunta) return;
    this.textoInput = '';

    this.mensajes.update(lista => [
      ...lista,
      { autor: 'user', texto: pregunta, hora: this.horaActual() },
    ]);

    const resp = this.responderCliente(pregunta);
    this.mensajes.update(lista => [
      ...lista,
      {
        autor: 'bot',
        texto: resp.texto,
        mostrarWhatsApp: resp.mostrarWhatsApp,
        hora: this.horaActual(),
      },
    ]);
    this.bajarScroll();
  }

  private precioPublico(r: Referencia): number {
    if (Number(r.precioDetal) > 0) return Number(r.precioDetal);
    const costo = (r.costosProduccion ?? []).reduce((a, b) => a + (Number(b.valor) || 0), 0)
      + (r.manoObra ?? []).reduce((a, b) => a + (Number(b.valor) || 0), 0);
    const mayorista = costo + (costo * (Number(r.porcentajeGanancia) || 30)) / 100;
    return Math.round(mayorista * 1.25);
  }

  private responderCliente(preguntaOriginal: string): { texto: string; mostrarWhatsApp?: boolean } {
    const q = preguntaOriginal.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const catalogo = this.referencias().filter(r => r.enTienda !== false && this.precioPublico(r) > 0);

    // 1. GUÍA DE TALLAS
    if (q.includes('talla') || q.includes('medida') || q.includes('horma') || q.includes('numero')) {
      return {
        texto: 'Manejamos numeración nacional estándar del 34 al 41:\n• Talla 34: 22.0 cm\n• Talla 35: 22.5 cm\n• Talla 36: 23.0 cm\n• Talla 37: 23.5 cm\n• Talla 38: 24.5 cm\n• Talla 39: 25.0 cm\n• Talla 40: 25.5 cm\n• Talla 41: 26.0 cm\n\nSi estás entre dos tallas, te sugerimos elegir la talla habitual que usas en calzado cerrado.',
      };
    }

    // 2. UBICACIÓN Y CONTACTO OFICIAL
    if (q.includes('ubicacion') || q.includes('direccion') || q.includes('contacto') || q.includes('bucaramanga') || q.includes('telefono')) {
      return {
        texto: 'Nuestra sede principal y fábrica está ubicada en:\n• Dirección: Cra. 27 #20-24, Bucaramanga, Santander, Colombia\n• Teléfono / WhatsApp: (+57) 316 876 2181\n• Correo: info@sachashoes.com.co',
        mostrarWhatsApp: true,
      };
    }

    // 3. ENVÍOS, PAGOS Y GARANTÍAS
    if (q.includes('envio') || q.includes('pago') || q.includes('entrega') || q.includes('garantia') || q.includes('cambio')) {
      return {
        texto: '• Envíos: Despachamos a toda Colombia desde Bucaramanga (2 a 4 días hábiles según destino).\n• Pagos: Transferencia Bancolombia, Nequi, Daviplata o pago contraentrega según ciudad.\n• Garantía y cambios: Calzado 100% colombiano con garantía de fábrica y cambio por talla sin uso.',
        mostrarWhatsApp: true,
      };
    }

    // 4. VENTAS AL POR MAYOR / FERIAS / DISTRIBUIDORES
    if (q.includes('mayor') || q.includes('docena') || q.includes('distribuidor') || q.includes('negocio') || q.includes('feria')) {
      return {
        texto: '¡Somos fabricantes directos en Bucaramanga! Para pedidos al por mayor (a partir de 6 o 12 pares surtidos) manejamos precios especiales de fábrica y envíos nacionales e internacionales.',
        mostrarWhatsApp: true,
      };
    }

    // 5. LISTADO DE MODELOS DISPONIBLES
    if (q.includes('modelo') || q.includes('catalogo') || q.includes('disponible') || q.includes('precio') || q.includes('zapato')) {
      if (!catalogo.length) {
        return {
          texto: 'Estamos actualizando nuestra colección en vitrina. Escríbenos por WhatsApp al (+57) 316 876 2181 para enviarte los últimos diseños disponibles.',
          mostrarWhatsApp: true,
        };
      }
      const lista = catalogo
        .slice(0, 6)
        .map(r => `• ${r.modelo}: $${this.precioPublico(r).toLocaleString('es-CO')} COP (${(r.colores ?? []).join(', ') || 'Varios colores'})`)
        .join('\n');
      return {
        texto: `Estos son nuestros modelos disponibles actualmente:\n\n${lista}\n\nPuedes seleccionarlos directamente arriba y agregarlos a tu carrito.`,
      };
    }

    // 6. BÚSQUEDA POR NOMBRE DE MODELO O COLOR ESPECÍFICO
    const palabras = q.split(/\s+/).filter(w => w.length >= 3);
    const coincidencias = catalogo.filter(r =>
      palabras.some(w =>
        r.modelo.toLowerCase().includes(w)
        || (r.colores ?? []).some(c => c.toLowerCase().includes(w)),
      ),
    );

    if (coincidencias.length) {
      const detalle = coincidencias
        .slice(0, 4)
        .map(r => `• ${r.modelo} — $${this.precioPublico(r).toLocaleString('es-CO')} COP\n  Colores: ${(r.colores ?? []).join(', ') || 'Estándar'} | Tallas: 34 al 41`)
        .join('\n\n');
      return {
        texto: `Encontré estas opciones para ti:\n\n${detalle}\n\n¡Elige tu talla en la tarjeta del producto y agrégalo al carrito!`,
      };
    }

    // RESPUESTA POR DEFECTO
    return {
      texto: 'Puedo ayudarte con:\n• Ver los modelos y precios disponibles\n• Consultar nuestra guía de tallas (34 al 41)\n• Información sobre envíos, pagos y garantías\n• Ubicación en Bucaramanga y ventas al por mayor\n\n¿Qué te gustaría consultar?',
      mostrarWhatsApp: true,
    };
  }

  private horaActual(): string {
    return new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
  }

  private bajarScroll() {
    setTimeout(() => {
      const el = this.scrollBox?.nativeElement;
      if (el) el.scrollTop = el.scrollHeight;
    }, 60);
  }
}
