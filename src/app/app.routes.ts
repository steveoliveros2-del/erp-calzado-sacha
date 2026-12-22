import type { Routes } from '@angular/router';

import { authGuard, homeGuard, roleGuard } from './guards';

export const routes: Routes = [
  { path: 'tienda', loadComponent: () => import('./pages/tienda.page').then(m => m.TiendaPage) },
  { path: 'login', loadComponent: () => import('./pages/login.page').then(m => m.LoginPage) },
  { path: '', pathMatch: 'full', canActivate: [homeGuard], children: [] },
  { path: 'dashboard', canActivate: [roleGuard([])], loadComponent: () => import('./pages/dashboard.page').then(m => m.DashboardPage) },
  { path: 'ordenes', canActivate: [roleGuard([])], loadComponent: () => import('./pages/ordenes.page').then(m => m.OrdenesPage) },
  { path: 'mis-tareas', canActivate: [authGuard], loadComponent: () => import('./pages/mis-tareas.page').then(m => m.MisTareasPage) },
  { path: 'pedidos', canActivate: [roleGuard(['ventas', 'visor'])], loadComponent: () => import('./pages/pedidos.page').then(m => m.PedidosPage) },
  { path: 'referencias', canActivate: [roleGuard(['ventas'])], loadComponent: () => import('./pages/referencias.page').then(m => m.ReferenciasPage) },
  { path: 'muestras', canActivate: [roleGuard(['ventas'])], loadComponent: () => import('./pages/muestras.page').then(m => m.MuestrasPage) },
  { path: 'materiales', canActivate: [roleGuard(['almacen'])], loadComponent: () => import('./pages/materiales.page').then(m => m.MaterialesPage) },
  { path: 'compras', canActivate: [roleGuard(['almacen'])], loadComponent: () => import('./pages/compras.page').then(m => m.ComprasPage) },
  { path: 'garantias', canActivate: [roleGuard(['ventas'])], loadComponent: () => import('./pages/garantias.page').then(m => m.GarantiasPage) },
  { path: 'nomina', canActivate: [roleGuard([])], loadComponent: () => import('./pages/nomina.page').then(m => m.NominaPage) },
  { path: 'gastos', canActivate: [roleGuard([])], loadComponent: () => import('./pages/gastos.page').then(m => m.GastosPage) },
  { path: 'clientes', canActivate: [roleGuard(['ventas'])], loadComponent: () => import('./pages/clientes.page').then(m => m.ClientesPage) },
  { path: 'usuarios', canActivate: [roleGuard([])], loadComponent: () => import('./pages/usuarios.page').then(m => m.UsuariosPage) },
  { path: '**', redirectTo: '' },
];
