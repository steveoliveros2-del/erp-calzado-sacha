export interface Etapa { id: string; nombre: string; rol: string; }

// >>> EDITA AQUÍ las etapas y el rol del operario que las ejecuta.
// (Si cambias los ids, cámbialos también en functions/src/index.ts → ETAPAS)
export const ETAPAS: Etapa[] = [
  { id: 'corte',         nombre: 'Corte',         rol: 'cortador' },
  { id: 'guarnicion',    nombre: 'Guarnición',    rol: 'guarnecedor' },
  { id: 'emplantillado', nombre: 'Emplantillado', rol: 'emplantillador' },
  { id: 'montado',       nombre: 'Montado',       rol: 'montador' },
  { id: 'soladura',      nombre: 'Soladura',      rol: 'solador' },
  { id: 'acabado',       nombre: 'Acabado',       rol: 'acabador' },
];

export const ROLES_ADMIN = ['dueno', 'supervisor'];
export const etapaDe = (id: string) => ETAPAS.find(e => e.id === id);
export const esAdmin = (rol?: string) => !!rol && ROLES_ADMIN.includes(rol);
export const esOperario = (rol?: string) => !!rol && ETAPAS.some(e => e.rol === rol);
export const slug = (s: string) =>
  s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
   .replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
