import type { OnInit} from '@angular/core';
import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import {
  IonApp, IonRouterOutlet, IonSplitPane, IonMenu, IonContent, IonList, IonItem, IonLabel,
  IonMenuToggle, IonButton, IonIcon, IonRouterLink,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  statsChartOutline, constructOutline, checkboxOutline, bagHandleOutline, gridOutline,
  colorPaletteOutline, cubeOutline, medkitOutline, cashOutline, walletOutline,
  peopleOutline, personCircleOutline, cartOutline, logOutOutline, refreshOutline,
  chevronDownOutline, chevronForwardOutline, storefrontOutline,
} from 'ionicons/icons';

import { ChatbotErpComponent } from './components/chatbot-erp.component';
import { esAdmin, esOperario } from './config/etapas';
import { AuthService } from './services/auth.service';

interface ItemMenu {
  t: string;
  url: string;
  icon: string;
  ok: boolean;
}

interface GrupoMenu {
  id: string;
  titulo: string;
  items: ItemMenu[];
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    IonApp, IonRouterOutlet, IonSplitPane, IonMenu, IonContent, IonList, IonItem,
    IonLabel, IonMenuToggle, IonButton, IonIcon, IonRouterLink, RouterLink, RouterLinkActive,
    ChatbotErpComponent,
  ],
  template: `
    <ion-app>
      <ion-split-pane contentId="main" [disabled]="!esUsuarioInterno()">
        @if (esUsuarioInterno()) {
          <ion-menu contentId="main">
            <ion-content style="--background: #ffffff; --padding-top: 12px;">
              <div class="brand" style="padding: 16px 16px 14px; border-bottom: 1px solid #f1f5f9; margin-bottom: 8px;">
                <img src="assets/sachalogoprinc.png" alt="Calzado Sacha" style="max-height: 60px; max-width: 195px; width: auto; object-fit: contain; display: block; margin-bottom: 8px;" />
                <div style="display:flex; align-items:center; gap:6px;">
                  <span style="width:8px; height:8px; border-radius:50%; background:#10b981; display:inline-block;"></span>
                  <small style="color: #475569; font-size: 12px; font-weight: 600;">
                    {{ auth.user()?.nombre }} · <span style="text-transform: capitalize; color: #b03a5b;">{{ auth.user()?.rol }}</span>
                  </small>
                </div>
              </div>

              <ion-list lines="none" style="background: transparent; padding: 0;">
                @for (grupo of gruposMenu(); track grupo.id) {
                  @if (grupo.id === 'general') {
                    @for (i of grupo.items; track i.url) {
                      <ion-menu-toggle auto-hide="false">
                        <ion-item
                          button
                          routerDirection="root"
                          [routerLink]="i.url"
                          routerLinkActive="activo"
                          detail="false"
                          style="--background: transparent; --color: #334155; font-size: 14px;"
                        >
                          <ion-icon slot="start" [name]="i.icon" style="font-size: 18px; margin-right: 10px; opacity: 0.85;" />
                          <ion-label>{{ i.t }}</ion-label>
                        </ion-item>
                      </ion-menu-toggle>
                    }
                  } @else {
                    <button
                      type="button"
                      (click)="toggleGrupo(grupo.id)"
                      style="width:100%; background:transparent; border:none; padding:12px 18px 6px; display:flex; justify-content:space-between; align-items:center; cursor:pointer; color:#64748b; font-size:11px; font-weight:800; text-transform:uppercase; letter-spacing:0.6px;"
                    >
                      <span>{{ grupo.titulo }}</span>
                      <ion-icon [name]="estaAbierto(grupo.id) ? 'chevron-down-outline' : 'chevron-forward-outline'" style="font-size:14px;" />
                    </button>

                    @if (estaAbierto(grupo.id)) {
                      @for (i of grupo.items; track i.url) {
                        <ion-menu-toggle auto-hide="false">
                          <ion-item
                            button
                            routerDirection="root"
                            [routerLink]="i.url"
                            routerLinkActive="activo"
                            detail="false"
                            style="--background: transparent; --color: #334155; font-size: 14px;"
                          >
                            <ion-icon slot="start" [name]="i.icon" style="font-size: 18px; margin-right: 10px; opacity: 0.85;" />
                            <ion-label>{{ i.t }}</ion-label>
                          </ion-item>
                        </ion-menu-toggle>
                      }
                    }
                  }
                }
              </ion-list>

              <div style="margin-top: 16px; padding: 12px 14px 28px; border-top: 1px solid #f1f5f9; display: flex; flex-direction: column; gap: 4px;">
                <ion-button fill="clear" size="small" color="danger" style="justify-content: flex-start;" (click)="auth.logout()">
                  <ion-icon slot="start" name="log-out-outline" />
                  Cerrar sesión
                </ion-button>
                <ion-button fill="clear" size="small" color="medium" style="justify-content: flex-start;" (click)="forzarActualizacion()">
                  <ion-icon slot="start" name="refresh-outline" />
                  Actualizar versión
                </ion-button>
              </div>
            </ion-content>
          </ion-menu>
        }
        <ion-router-outlet id="main" />
      </ion-split-pane>
      <app-chatbot-erp />
    </ion-app>`,
})
export class AppComponent implements OnInit {
  auth = inject(AuthService);
  private router = inject(Router);

  gruposAbiertos = signal<Record<string, boolean>>({
    ventas: true,
    produccion: true,
    finanzas: false,
  });

  esUsuarioInterno = computed(() => {
    const u = this.auth.user();
    return !!u && (u.rol as string) !== 'cliente';
  });

  constructor() {
    addIcons({
      statsChartOutline, constructOutline, checkboxOutline, bagHandleOutline, gridOutline,
      colorPaletteOutline, cubeOutline, medkitOutline, cashOutline, walletOutline,
      peopleOutline, personCircleOutline, cartOutline, logOutOutline, refreshOutline,
      chevronDownOutline, chevronForwardOutline, storefrontOutline,
    });
  }

  gruposMenu = computed<GrupoMenu[]>(() => {
    const r = this.auth.user()?.rol;
    if (!r || (r as string) === 'cliente') return [];
    const admin = esAdmin(r);

    const grupos: GrupoMenu[] = [
      {
        id: 'general',
        titulo: 'General',
        items: [
          { t: 'Panel de control', url: '/dashboard', icon: 'stats-chart-outline', ok: admin },
        ].filter(i => i.ok),
      },
      {
        id: 'ventas',
        titulo: 'Ventas y Diseño',
        items: [
          { t: 'Pedidos y ferias', url: '/pedidos', icon: 'bag-handle-outline', ok: admin || r === 'ventas' || r === 'visor' },
          { t: 'Referencias', url: '/referencias', icon: 'grid-outline', ok: admin || r === 'ventas' },
          { t: 'Muestras y desarrollo', url: '/muestras', icon: 'color-palette-outline', ok: admin || r === 'ventas' },
          { t: 'Clientes', url: '/clientes', icon: 'people-outline', ok: admin || r === 'ventas' },
          { t: 'Garantías y arreglos', url: '/garantias', icon: 'medkit-outline', ok: admin || r === 'ventas' },
          { t: 'Ver Tienda Virtual', url: '/tienda', icon: 'storefront-outline', ok: admin || r === 'ventas' },
        ].filter(i => i.ok),
      },
      {
        id: 'produccion',
        titulo: 'Producción y Almacén',
        items: [
          { t: 'Órdenes de producción', url: '/ordenes', icon: 'construct-outline', ok: admin },
          { t: 'Mis tareas', url: '/mis-tareas', icon: 'checkbox-outline', ok: esOperario(r) },
          { t: 'Inventario de materiales', url: '/materiales', icon: 'cube-outline', ok: admin || r === 'almacen' },
          { t: 'Explosión de materiales', url: '/compras', icon: 'cart-outline', ok: admin || r === 'almacen' },
        ].filter(i => i.ok),
      },
      {
        id: 'finanzas',
        titulo: 'Finanzas y Equipo',
        items: [
          { t: 'Nómina y destajo', url: '/nomina', icon: 'cash-outline', ok: admin },
          { t: 'Gastos y flujo de caja', url: '/gastos', icon: 'wallet-outline', ok: admin },
          { t: 'Usuarios', url: '/usuarios', icon: 'person-circle-outline', ok: admin },
        ].filter(i => i.ok),
      },
    ];

    return grupos.filter(g => g.items.length > 0);
  });

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  toggleGrupo(id: string) {
    this.gruposAbiertos.update(curr => ({ ...curr, [id]: !curr[id] }));
  }

  estaAbierto(id: string): boolean {
    const urlActual = this.router.url;
    const grupoActivo = this.gruposMenu().find(g => g.items.some(i => urlActual.startsWith(i.url)));
    if (grupoActivo?.id === id) return true;
    return !!this.gruposAbiertos()[id];
  }

  ngOnInit(): void {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then(regs => {
        for (const reg of regs) {
          reg.update();
        }
      });
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        window.location.reload();
      });
    }
  }

  async forzarActualizacion(): Promise<void> {
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      for (const reg of regs) {
        await reg.unregister();
      }
    }
    if ('caches' in window) {
      const keys = await caches.keys();
      for (const k of keys) {
        await caches.delete(k);
      }
    }
    window.location.reload();
  }
}
