import { EnvironmentInjector, Injectable, inject, runInInjectionContext, signal } from '@angular/core';
import { Auth, GoogleAuthProvider, onAuthStateChanged, signInWithEmailAndPassword, signInWithPopup, signOut } from '@angular/fire/auth';
import { Firestore, doc, getDoc, setDoc } from '@angular/fire/firestore';
import { Router } from '@angular/router';

import type { Usuario } from '../models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private auth = inject(Auth);
  private db = inject(Firestore);
  private router = inject(Router);
  private injector = inject(EnvironmentInjector);

  user = signal<Usuario | null>(null);
  ready = signal(false);

  constructor() {
    onAuthStateChanged(this.auth, async fbUser => {
      if (!fbUser) {
        this.user.set(null);
        this.ready.set(true);
        const rutaActual = window.location.pathname || this.router.url;
        if (!rutaActual.startsWith('/tienda') && !rutaActual.startsWith('/login')) {
          this.router.navigateByUrl('/login');
        }
        return;
      }

      try {
        const snap = await runInInjectionContext(this.injector, () =>
          getDoc(doc(this.db, `usuarios/${fbUser.uid}`)),
        );

        if (snap.exists()) {
          const data = snap.data() as Usuario;
          if (data.activo === false) {
            await signOut(this.auth);
            this.user.set(null);
          } else {
            this.user.set({ ...data, uid: fbUser.uid });
            if ((data.rol as string) === 'cliente' && !window.location.pathname.startsWith('/tienda')) {
              this.router.navigateByUrl('/tienda');
            }
          }
        } else if (window.location.pathname.startsWith('/tienda')) {
          const nuevoCliente: Usuario = {
            uid: fbUser.uid,
            nombre: fbUser.displayName || fbUser.email?.split('@')[0] || 'Cliente',
            email: fbUser.email || '',
            rol: 'cliente' as Usuario['rol'],
            activo: true,
          };
          await runInInjectionContext(this.injector, () =>
            setDoc(doc(this.db, `usuarios/${fbUser.uid}`), nuevoCliente),
          );
          this.user.set(nuevoCliente);
        } else {
          this.user.set(null);
        }
      } catch (err) {
        console.error('Error cargando perfil de usuario:', err);
        this.user.set(null);
      } finally {
        this.ready.set(true);
      }
    });
  }

  async login(email: string, password: string): Promise<void> {
    await signInWithEmailAndPassword(this.auth, email.trim(), password);
  }

  async loginConGoogle(): Promise<void> {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(this.auth, provider);
  }

  async logout(): Promise<void> {
    const eraCliente = (this.user()?.rol as string) === 'cliente';
    await signOut(this.auth);
    this.user.set(null);
    this.router.navigateByUrl(eraCliente ? '/tienda' : '/login');
  }
}
