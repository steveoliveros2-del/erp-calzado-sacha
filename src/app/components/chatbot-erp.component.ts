import type { ElementRef} from '@angular/core';
import { Component, ViewChild, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonButton, IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { chatbubbleEllipsesOutline, closeOutline, sendOutline, sparklesOutline, arrowForwardOutline } from 'ionicons/icons';

import { ETAPAS, etapaDe, slug } from '../config/etapas';
import { AuthService } from '../services/auth.service';
import { DataService } from '../services/data.service';

interface MensajeChat {
  autor: 'bot' | 'user';
  texto: string;
  accionTexto?: string;
  accionRuta?: string;
  hora: string;
}

@Component({
  selector: 'app-chatbot-erp',
  standalone: true,
  imports: [FormsModule, IonButton, IonIcon],
  template: `
@if (auth.user() && $any(auth.user())?.rol !== 'cliente') {
      <!-- BOTÓN FLOTANTE -->
      @if (!abierto()) {
        <button
          type="button"
          (click)="toggleChat()"
          title="Asistente Inteligente Sacha"
          style="position:fixed; right:18px; bottom:18px; z-index:9999; background:#b03a5b; color:#fff; border:none; border-radius:999px; padding:12px 18px; display:flex; align-items:center; gap:8px; box-shadow:0 6px 20px rgba(176,58,91,0.38); cursor:pointer; font-weight:700; font-size:14px;"
        >
          <ion-icon name="chatbubble-ellipses-outline" style="font-size:20px;" />
          <span>Asistente Sacha</span>
        </button>
      }

      <!-- VENTANA DE CHAT -->
      @if (abierto()) {
        <div style="position:fixed; right:16px; bottom:16px; z-index:9999; width:min(380px, calc(100vw - 32px)); height:min(540px, calc(100vh - 90px)); background:#fff; border:1px solid #e2e8f0; border-radius:16px; box-shadow:0 12px 32px rgba(15,23,42,0.18); display:flex; flex-direction:column; overflow:hidden;">
          <!-- CABECERA -->
          <div style="background:#b03a5b; color:#fff; padding:12px 14px; display:flex; justify-content:space-between; align-items:center;">
            <div style="display:flex; align-items:center; gap:8px;">
              <ion-icon name="sparkles-outline" style="font-size:19px;" />
              <div>
                <div style="font-weight:700; font-size:14px; line-height:1.2;">Asistente Sacha · En vivo</div>
                <div style="font-size:11px; opacity:0.85;">Conectado a los datos del taller</div>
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
                  @if (m.accionRuta && m.accionTexto) {
                    <div style="margin-top:8px;">
                      <ion-button size="small" fill="outline" color="primary" (click)="irA(m.accionRuta!)">
                        {{ m.accionTexto }}
                        <ion-icon slot="end" name="arrow-forward-outline" />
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

          <!-- SUGERENCIAS RÁPIDAS -->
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
              placeholder="Pregunta sobre pedidos, stock, taller..."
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
    }
  `,
})
export class ChatbotErpComponent {
  @ViewChild('scrollBox') scrollBox?: ElementRef<HTMLDivElement>;
  auth = inject(AuthService);
  private data = inject(DataService);
  private router = inject(Router);

  private pedidos = toSignal(this.data.pedidos$(), { initialValue: [] });
  private ordenes = toSignal(this.data.ordenes$(), { initialValue: [] });
  private materiales = toSignal(this.data.materiales$(), { initialValue: [] });
  private tareas = toSignal(this.data.tareas$(), { initialValue: [] });
  private gastos = toSignal(this.data.gastos$(), { initialValue: [] });
  private garantias = toSignal(this.data.garantias$(), { initialValue: [] });
  private referencias = toSignal(this.data.referencias$(), { initialValue: [] });

  abierto = signal(false);
  textoInput = '';
  sugerencias = [
    '¿Qué debo priorizar hoy?',
    'Faltantes de material',
    'Estado del taller',
    'Resumen financiero',
  ];

  mensajes = signal<MensajeChat[]>([
    {
      autor: 'bot',
      texto: '¡Hola! Soy tu asistente de Calzado Sacha. Pregúntame qué debes priorizar hoy, cómo va el pedido de un cliente, qué materiales faltan o el resumen de caja.',
      hora: this.horaActual(),
    },
  ]);

  constructor() {
    addIcons({ chatbubbleEllipsesOutline, closeOutline, sendOutline, sparklesOutline, arrowForwardOutline });
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  toggleChat() {
    this.abierto.update(v => !v);
    if (this.abierto()) this.bajarScroll();
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  irA(ruta: string) {
    this.router.navigateByUrl(ruta);
    if (window.innerWidth < 768) {
      this.abierto.set(false);
    }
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

    const respuesta = this.analizarYResponder(pregunta);
    this.mensajes.update(lista => [
      ...lista,
      {
        autor: 'bot',
        texto: respuesta.texto,
        accionTexto: respuesta.accionTexto,
        accionRuta: respuesta.accionRuta,
        hora: this.horaActual(),
      },
    ]);
    this.bajarScroll();
  }

  private analizarYResponder(preguntaOriginal: string): { texto: string; accionTexto?: string; accionRuta?: string } {
    const q = preguntaOriginal.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

    // 1. PRIORIDADES DEL DÍA / RECOMENDACIONES
    if (q.includes('priorizar') || q.includes('hacer hoy') || q.includes('pendiente') || q.includes('recomienda') || q.includes('alerta')) {
      const hoy = new Date();
      hoy.setHours(0, 0, 0, 0);
      const en5Dias = new Date(hoy);
      en5Dias.setDate(hoy.getDate() + 5);

      const ordenesUrgentes = this.ordenes().filter(o => {
        if (o.estado !== 'activa' || !o.fechaEntrega) return false;
        const f = new Date(o.fechaEntrega + 'T00:00:00');
        return !isNaN(f.getTime()) && f <= en5Dias;
      });

      const pedidosSinEnviar = this.pedidos().filter(p => ['nuevo', 'por_confirmar', 'confirmado'].includes(p.estado));
      const matCriticos = this.materiales().filter(m => Number(m.stockActual) <= Number(m.stockMinimo));
      const garantiasActivas = this.garantias().filter(g => g.estado !== 'entregada');

      const puntos: string[] = [];
      if (ordenesUrgentes.length) {
        puntos.push(`• Urgente en taller: Tienes ${ordenesUrgentes.length} orden(es) que vencen en menos de 5 días o están atrasadas (${ordenesUrgentes.map(o => o.modelo).slice(0, 3).join(', ')}).`);
      }
      if (pedidosSinEnviar.length) {
        puntos.push(`• Ventas por iniciar: Hay ${pedidosSinEnviar.length} pedido(s) esperando envío a producción.`);
      }
      if (matCriticos.length) {
        puntos.push(`• Almacén: ${matCriticos.length} material(es) en stock mínimo o agotado (${matCriticos.map(m => m.nombre).slice(0, 3).join(', ')}).`);
      }
      if (garantiasActivas.length) {
        puntos.push(`• Postventa: ${garantiasActivas.length} garantía(s) pendiente(s) de reparación o entrega.`);
      }

      if (!puntos.length) {
        return {
          texto: '¡Todo está bajo control hoy! No tienes órdenes atrasadas, ni pedidos represados, ni materiales agotados.',
          accionTexto: 'Ver Panel de Control',
          accionRuta: '/dashboard',
        };
      }

      return {
        texto: `Esto es lo más importante que te recomiendo atender ahora:\n\n${puntos.join('\n')}`,
        accionTexto: ordenesUrgentes.length ? 'Ir a Órdenes urgentes' : 'Ir a Pedidos',
        accionRuta: ordenesUrgentes.length ? '/ordenes' : '/pedidos',
      };
    }

    // 2. MATERIALES / COMPRAS / STOCK
    if (q.includes('material') || q.includes('comprar') || q.includes('stock') || q.includes('almacen') || q.includes('faltante') || q.includes('insumo')) {
      const bajos = this.materiales().filter(m => Number(m.stockActual) <= Number(m.stockMinimo));
      const agotados = bajos.filter(m => Number(m.stockActual) <= 0);

      if (!bajos.length) {
        return {
          texto: `Tienes ${this.materiales().length} materiales registrados y todos están por encima de su stock mínimo.`,
          accionTexto: 'Revisar Explosión MRP',
          accionRuta: '/compras',
        };
      }

      const lista = bajos.slice(0, 5).map(m => `• ${m.nombre}: ${m.stockActual} ${m.unidad} (Mín: ${m.stockMinimo})`).join('\n');
      return {
        texto: `Hay ${bajos.length} material(es) con alerta de stock (${agotados.length} agotado(s)):\n\n${lista}\n\nTe sugiero revisar la Explosión de Materiales para calcular lo necesario según los pedidos pendientes.`,
        accionTexto: 'Ir a Lista de Compras',
        accionRuta: '/compras',
      };
    }

    // 3. FINANZAS / VENTAS / CAJA / COBROS / GASTOS
    if (q.includes('venta') || q.includes('caja') || q.includes('dinero') || q.includes('finanza') || q.includes('cobrar') || q.includes('saldo') || q.includes('gasto')) {
      const validos = this.pedidos().filter(p => p.estado !== 'cancelado');
      const vendido = validos.reduce((a, p) => a + (Number(p.totalPedido) || (Number(p.precioUnitario) || 0) * (Number(p.cantidad) || 0)), 0);
      const cobrado = validos.reduce((a, p) => a + (Number(p.montoPagado) || 0), 0);
      const porCobrar = Math.max(0, vendido - cobrado);
      const totalGastos = this.gastos().reduce((a, g) => a + (Number(g.monto) || 0), 0);
      const liquido = cobrado - totalGastos;

      return {
        texto: `Resumen financiero actual:\n• Total vendido: $${vendido.toLocaleString('es-CO')}\n• Cobrado en abonos: $${cobrado.toLocaleString('es-CO')}\n• Saldos por cobrar: $${porCobrar.toLocaleString('es-CO')}\n• Gastos registrados: $${totalGastos.toLocaleString('es-CO')}\n• Balance líquido en caja: $${liquido.toLocaleString('es-CO')}`,
        accionTexto: 'Ver Gastos y Flujo de Caja',
        accionRuta: '/gastos',
      };
    }

    // 4. TALLER / PRODUCCIÓN / ETAPAS / OPERARIOS
    if (q.includes('taller') || q.includes('produccion') || q.includes('etapa') || q.includes('operario') || q.includes('orden')) {
      const activas = this.ordenes().filter(o => o.estado === 'activa');
      const totalPares = activas.reduce((a, o) => a + (Number(o.cantidad) || 0), 0);

      if (!activas.length) {
        return {
          texto: 'Actualmente no hay órdenes activas en producción en el taller.',
          accionTexto: 'Crear o ver Órdenes',
          accionRuta: '/ordenes',
        };
      }

      const porEtapa = ETAPAS.map(e => {
        const pares = activas.filter(o => o.etapa === e.id).reduce((a, o) => a + (Number(o.cantidad) || 0), 0);
        return pares > 0 ? `• ${e.nombre}: ${pares} pares` : '';
      }).filter(Boolean);

      return {
        texto: `Hay ${activas.length} orden(es) activa(s) sumando ${totalPares} pares en planta:\n\n${porEtapa.join('\n')}`,
        accionTexto: 'Gestionar Taller',
        accionRuta: '/ordenes',
      };
    }

    // 5. BÚSQUEDA POR NOMBRE DE CLIENTE O MODELO ESPECÍFICO
    const palabras = q.split(/\s+/).filter(w => w.length >= 3 && !['como', 'esta', 'pedido', 'cliente', 'modelo', 'cuanto', 'debe', 'para', 'sobre'].includes(w));
    if (palabras.length) {
      const pedidosMatch = this.pedidos().filter(p =>
        palabras.some(w =>
          p.cliente.toLowerCase().includes(w)
          || p.modelo.toLowerCase().includes(w)
          || (p.items ?? []).some(it => it.modelo.toLowerCase().includes(w)),
        ),
      );

      if (pedidosMatch.length) {
        const resumen = pedidosMatch.slice(0, 3).map(p => {
          const total = Number(p.totalPedido) || (Number(p.precioUnitario) || 0) * (Number(p.cantidad) || 0);
          const saldo = Math.max(0, total - (Number(p.montoPagado) || 0));
          const ordenesDelPedido = this.ordenes().filter(o => o.pedidoId === p.id && o.estado === 'activa');
          const infoTaller = ordenesDelPedido.length
            ? `En taller (${ordenesDelPedido.map(o => `${o.modelo}: ${etapaDe(o.etapa)?.nombre ?? o.etapa}`).join(', ')})`
            : `Estado: ${p.estado}`;
          return `• ${p.cliente} — ${p.modelo} (${p.cantidad} pares)\n  ${infoTaller} | Saldo: $${saldo.toLocaleString('es-CO')}`;
        }).join('\n\n');

        return {
          texto: `Encontré ${pedidosMatch.length} pedido(s) relacionado(s):\n\n${resumen}`,
          accionTexto: 'Ver en Pedidos',
          accionRuta: '/pedidos',
        };
      }

      const refMatch = this.referencias().find(r => palabras.some(w => r.modelo.toLowerCase().includes(w) || slug(r.modelo).includes(w)));
      if (refMatch) {
        const costo = (refMatch.costosProduccion ?? []).reduce((a, b) => a + (Number(b.valor) || 0), 0)
          + (refMatch.manoObra ?? []).reduce((a, b) => a + (Number(b.valor) || 0), 0);
        const pvp = Math.round(costo + (costo * (Number(refMatch.porcentajeGanancia) || 0)) / 100);
        return {
          texto: `Referencia "${refMatch.modelo}":\n• Colores: ${(refMatch.colores ?? []).join(', ') || 'Estándar'}\n• Costo fabricación: $${costo.toLocaleString('es-CO')} COP\n• PVP sugerido: $${pvp.toLocaleString('es-CO')} COP`,
          accionTexto: 'Ver en Catálogo',
          accionRuta: '/referencias',
        };
      }
    }

    // RESPUESTA POR DEFECTO
    return {
      texto: 'Puedo ayudarte a consultar datos en tiempo real de Calzado Sacha. Prueba preguntarme:\n• "¿Qué debo priorizar hoy?"\n• "¿Cómo va el pedido de [nombre del cliente]?"\n• "¿Qué materiales faltan en almacén?"\n• "¿Cómo va el taller o las finanzas?"',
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
