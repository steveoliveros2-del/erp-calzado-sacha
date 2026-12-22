export interface InsumoReceta {
  /** Nombre exacto del material tal como aparece en el Inventario */
  materialNombre: string;
  /** Cantidad que consume 1 solo par (ej. 0.35 metros, 1 par de suela, 2 unidades) */
  cantidadPorPar: number;
}

/**
 * Fichas técnicas por modelo (la clave debe estar en minúsculas y sin espacios, ej. 'tf365' o 'bota-clasica').
 * Si un modelo no está aquí, se aplicará la receta 'default' si la defines, o avisará que no tiene materiales asignados.
 */
export const RECETAS_MODELOS: Record<string, InsumoReceta[]> = {
  tf365: [
    { materialNombre: 'Cuero', cantidadPorPar: 0.35 },
    { materialNombre: 'Suela', cantidadPorPar: 1 },
  ],
  tf321: [
    { materialNombre: 'Cuero', cantidadPorPar: 0.3 },
    { materialNombre: 'Suela', cantidadPorPar: 1 },
  ],
};
