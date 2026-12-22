import { inject } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import type { CanActivateFn} from '@angular/router';
import { Router } from '@angular/router';
import { filter, map, take } from 'rxjs';

import { esAdmin, esOperario } from './config/etapas';
import type { Usuario } from './models';
import { AuthService } from './services/auth.service';

type Rol = Usuario['rol'];

const esperarAuth = () => {
  const auth = inject(AuthService);
  return toObservable(auth.ready).pipe(
    filter(listo => listo),
    take(1),
    map(() => auth.user()),
  );
};

export const authGuard: CanActivateFn = () => {
  const router = inject(Router);
  return esperarAuth().pipe(
    map(u => {
      if (!u) return router.createUrlTree(['/login']);
      if ((u.rol as string) === 'cliente') return router.createUrlTree(['/tienda']);
      return true;
    }),
  );
};

export const homeGuard: CanActivateFn = () => {
  const router = inject(Router);
  return esperarAuth().pipe(
    map(u => {
      if (!u) return router.createUrlTree(['/login']);
      if ((u.rol as string) === 'cliente') return router.createUrlTree(['/tienda']);
      if (esAdmin(u.rol)) return router.createUrlTree(['/dashboard']);
      if (esOperario(u.rol)) return router.createUrlTree(['/mis-tareas']);
      if (u.rol === 'almacen') return router.createUrlTree(['/materiales']);
      return router.createUrlTree(['/pedidos']);
    }),
  );
};

export const roleGuard = (permitidos: Rol[]): CanActivateFn => () => {
  const router = inject(Router);
  return esperarAuth().pipe(
    map(u => {
      if (!u) return router.createUrlTree(['/login']);
      if ((u.rol as string) === 'cliente') return router.createUrlTree(['/tienda']);
      if (esAdmin(u.rol) || permitidos.includes(u.rol)) return true;
      return router.createUrlTree(['/']);
    }),
  );
};
