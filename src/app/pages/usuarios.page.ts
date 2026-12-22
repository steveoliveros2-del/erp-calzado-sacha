import { AsyncPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { deleteApp, initializeApp } from '@angular/fire/app';
import { Auth, createUserWithEmailAndPassword, getAuth, sendPasswordResetEmail, signOut } from '@angular/fire/auth';
import { Firestore, doc, setDoc } from '@angular/fire/firestore';
import { FormsModule } from '@angular/forms';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonMenuButton, IonCard, IonCardHeader, IonCardTitle,
  IonCardSubtitle, IonCardContent, IonItem, IonInput, IonButton, IonSelect, IonSelectOption, IonToggle, AlertController,
} from '@ionic/angular/standalone';

import { environment } from '../../environments/environment';
import type { Usuario } from '../models';
import { DataService } from '../services/data.service';

type Rol = Usuario['rol'];

const ROLES: { id: Rol; nombre: string }[] = [
  { id: 'dueno', nombre: 'Dueño (Acceso total)' },
  { id: 'supervisor', nombre: 'Supervisor (Acceso total)' },
  { id: 'ventas', nombre: 'Ventas' },
  { id: 'almacen', nombre: 'Almacén / Inventario' },
  { id: 'visor', nombre: 'Visor (Solo lectura)' },
  { id: 'corte', nombre: 'Operario · Corte' },
  { id: 'guarnicion', nombre: 'Operario · Guarnición' },
  { id: 'emplantillado', nombre: 'Operario · Emplantillado' },
  { id: 'montado', nombre: 'Operario · Montado' },
  { id: 'soladura', nombre: 'Operario · Soladura' },
  { id: 'acabado', nombre: 'Operario · Acabado' },
];

@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [AsyncPipe, FormsModule, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonMenuButton, IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle, IonCardContent, IonItem, IonInput, IonButton, IonSelect, IonSelectOption, IonToggle],
  template: `
    <ion-header><ion-toolbar>
      <ion-buttons slot="start"><ion-menu-button /></ion-buttons>
      <ion-title>Gestión de usuarios</ion-title>
    </ion-toolbar></ion-header>
    <ion-content class="ion-padding" style="--padding-bottom: 90px;">
      <ion-card><ion-card-content>
        <strong>Crear usuario (sin cerrar tu sesión)</strong>
        <ion-item><ion-input label="Nombre *" labelPlacement="floating" [(ngModel)]="nuevo.nombre" /></ion-item>
        <ion-item><ion-input label="Correo electrónico *" labelPlacement="floating" type="email" [(ngModel)]="nuevo.email" /></ion-item>
        <ion-item><ion-input label="Contraseña (mínimo 6 caracteres) *" labelPlacement="floating" type="password" [(ngModel)]="nuevo.password" /></ion-item>
        <ion-item><ion-select label="Rol" labelPlacement="floating" [(ngModel)]="nuevo.rol">
          @for (r of roles; track r.id) { <ion-select-option [value]="r.id">{{ r.nombre }}</ion-select-option> }
        </ion-select></ion-item>

        @if (mensaje) {
          <div
            style="margin-top:10px; padding:8px 12px; border-radius:8px; font-size:13px; font-weight:600;"
            [style.background]="mensaje.tipo === 'ok' ? '#ecfdf5' : '#fef2f2'"
            [style.color]="mensaje.tipo === 'ok' ? '#047857' : '#b91c1c'"
          >
            {{ mensaje.texto }}
          </div>
        }

        <ion-button style="margin-top:12px" [disabled]="guardando" (click)="crear()">
          {{ guardando ? 'Creando usuario...' : 'Crear usuario' }}
        </ion-button>
      </ion-card-content></ion-card>

      @for (u of (usuarios$ | async) ?? []; track u.uid) {
        <ion-card>
          <ion-card-header>
            <ion-card-title>{{ u.nombre || 'Sin nombre' }}</ion-card-title>
            <ion-card-subtitle>{{ u.email || 'UID: ' + u.uid }}</ion-card-subtitle>
          </ion-card-header>
          <ion-card-content>
            <ion-item>
              <ion-input
                label="Nombre"
                labelPlacement="floating"
                [ngModel]="u.nombre"
                (ngModelChange)="cambiarNombre(u, $event)"
              />
            </ion-item>
            <ion-item>
              <ion-select label="Rol" labelPlacement="floating" [ngModel]="u.rol" (ngModelChange)="cambiarRol(u, $event)">
                @for (r of roles; track r.id) { <ion-select-option [value]="r.id">{{ r.nombre }}</ion-select-option> }
              </ion-select>
            </ion-item>
            <div style="margin-top:10px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <ion-item lines="none" style="--padding-start:0;">
                <ion-toggle [checked]="u.activo" (ionChange)="cambiarActivo(u, $event.detail.checked)">Activo</ion-toggle>
              </ion-item>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                @if (u.email) {
                  <ion-button size="small" fill="outline" color="medium" (click)="enviarResetClave(u)">
                    Restablecer clave
                  </ion-button>
                }
                <ion-button size="small" fill="outline" color="danger" (click)="confirmarEliminar(u)">
                  Eliminar
                </ion-button>
              </div>
            </div>
          </ion-card-content>
        </ion-card>
      }
    </ion-content>`,
})
export class UsuariosPage {
  private data = inject(DataService);
  private fs = inject(Firestore);
  private auth = inject(Auth);
  private alert = inject(AlertController);

  roles = ROLES;
  usuarios$ = this.data.usuarios$();
  guardando = false;
  mensaje: { tipo: 'ok' | 'error'; texto: string } | null = null;

  nuevo = { nombre: '', email: '', password: '', rol: 'corte' as Rol };

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  async crear() {
    this.mensaje = null;
    const nombre = this.nuevo.nombre.trim();
    const email = this.nuevo.email.trim().toLowerCase();
    const password = this.nuevo.password;

    if (!nombre || !email) {
      this.mensaje = { tipo: 'error', texto: '⚠️ Ingresa el nombre y el correo electrónico del usuario.' };
      return;
    }
    if (!password || password.length < 6) {
      this.mensaje = { tipo: 'error', texto: '⚠️ La contraseña debe tener al menos 6 caracteres.' };
      return;
    }

    this.guardando = true;
    const appSecundaria = initializeApp(environment.firebase, `secondary-${Date.now()}`);
    const authSecundaria = getAuth(appSecundaria);

    try {
      const cred = await createUserWithEmailAndPassword(authSecundaria, email, password);
      await setDoc(doc(this.fs, `usuarios/${cred.user.uid}`), {
        uid: cred.user.uid,
        nombre,
        email,
        rol: this.nuevo.rol,
        activo: true,
        creado: Date.now(),
      });

      await signOut(authSecundaria);
      this.mensaje = { tipo: 'ok', texto: `✓ Usuario "${nombre}" creado y guardado correctamente.` };
      this.nuevo = { nombre: '', email: '', password: '', rol: 'corte' };
    } catch (err: unknown) {
      const codigo = (err as { code?: string })?.code ?? '';
      if (codigo === 'auth/email-already-in-use') {
        this.mensaje = { tipo: 'error', texto: '⚠️ Ese correo ya está registrado en Firebase Authentication.' };
      } else if (codigo === 'auth/invalid-email') {
        this.mensaje = { tipo: 'error', texto: '⚠️ El formato del correo electrónico no es válido.' };
      } else if (codigo === 'auth/weak-password') {
        this.mensaje = { tipo: 'error', texto: '⚠️ La contraseña es muy débil (usa mínimo 6 caracteres).' };
      } else {
        this.mensaje = { tipo: 'error', texto: `Error al crear usuario: ${(err as Error)?.message || String(err)}` };
      }
    } finally {
      this.guardando = false;
      await deleteApp(appSecundaria).catch(() => {});
    }
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  cambiarNombre(u: Usuario, nombre: string) {
    const limpio = (nombre ?? '').trim();
    if (!limpio || limpio === u.nombre) return;
    setDoc(doc(this.fs, `usuarios/${u.uid}`), { uid: u.uid, nombre: limpio }, { merge: true });
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  cambiarRol(u: Usuario, rol: Rol) {
    setDoc(doc(this.fs, `usuarios/${u.uid}`), { uid: u.uid, rol }, { merge: true });
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  cambiarActivo(u: Usuario, activo: boolean) {
    setDoc(doc(this.fs, `usuarios/${u.uid}`), { uid: u.uid, activo }, { merge: true });
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
   async enviarResetClave(u: Usuario) {
    const correo = u.email;
    if (!correo) return;
    const confirm = await this.alert.create({
      header: 'Restablecer contraseña',
      message: `Se enviará un enlace oficial a "${correo}" para que pueda crear una contraseña nueva. ¿Continuar?`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Enviar enlace',
          handler: async () => {
            try {
              await sendPasswordResetEmail(this.auth, correo);
              const ok = await this.alert.create({
                header: 'Correo enviado',
                message: `Listo. Revisa la bandeja de entrada (o Spam) de ${correo}.`,
                buttons: ['Aceptar'],
              });
              await ok.present();
            } catch (err: unknown) {
              const fail = await this.alert.create({
                header: 'Error al enviar correo',
                message: (err as Error)?.message || String(err),
                buttons: ['Cerrar'],
              });
              await fail.present();
            }
          },
        },
      ],
    });
    await confirm.present();
  }


  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  async confirmarEliminar(u: Usuario) {
    const alerta = await this.alert.create({
      header: 'Eliminar usuario',
      message: `¿Confirmas eliminar el perfil de "${u.nombre || u.email || u.uid}" del sistema?`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Sí, eliminar',
          role: 'destructive',
          handler: () => {
            this.data.eliminarUsuario(u.uid);
          },
        },
      ],
    });
    await alerta.present();
  }
}
