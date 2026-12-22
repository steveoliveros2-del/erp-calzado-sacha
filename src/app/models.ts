export interface Usuario { uid: string; nombre: string; rol: string; activo?: boolean; }
export interface Orden {
  id?: string; modelo: string; modeloId: string; talla: string; cantidad: number;
  cliente: string; fechaEntrega: string; etapa: string; estado: 'activa' | 'terminada'; creada: number;
}
export interface Tarea {
  id?: string; ordenId: string; ordenLabel: string; etapa: string;
  asignadoA: string; asignadoNombre: string; cantidadAsignada: number; cantidadHecha: number;
  estado: 'pendiente' | 'en_proceso' | 'terminada';
  fechaAsignacion: number; fechaInicio?: number; fechaFin?: number;
}
export interface Proveedor {
  id?: string;
  nombre: string;
  contacto?: string;
  telefono?: string;
  direccion?: string;
  notas?: string;
  creado: number;
}

export interface Material {
  id?: string;
  nombre: string;
  unidad: string;
  stockActual: number;
  stockMinimo: number;
  foto?: string;
  proveedoresIds?: string[];
  precioReferencia?: number;
}


export interface MovimientoInventario {
  id?: string;
  tipo: 'entrada' | 'salida';
  materialId: string;
  materialNombre?: string;
  cantidad: number;
  unidad: string;
  referencia: string;
  fecha?: unknown;
}

export interface Feria { id?: string; nombre: string; pais: string; moneda: string; usuariosAsignados: string[]; creada: number; }
export interface Pedido {
  id?: string; cliente: string; modelo: string; modeloId: string; talla: string; cantidad: number;
  fechaEntrega: string; origen:'directo' | 'feria' | 'tienda'; feriaId: string | null; feriaNombre: string | null;
  moneda: string | null; pais: string | null;
  estado: string; viewers: string[]; creadoPor: string; creado: number;
}
export interface InsumoReferencia {
  materialId: string;
  materialNombre: string;
  unidad: string;
  cantidadPorPar: number;
}

export interface RubroCosto {
  detalle: string;
  valor: number;
}

export interface Referencia {
  id?: string;
  modelo: string;
  modeloId: string;
  foto?: string;
  colores?: string[];
  insumos: { materialId: string; materialNombre: string; unidad: string; cantidadPorPar: number }[];
  costosProduccion?: { detalle: string; valor: number }[];
  manoObra?: { detalle: string; valor: number }[];
  porcentajeGanancia?: number;
  precioDetal?: number;
  enTienda?: boolean;
  creada: number;
}


export interface Cliente {
  id?: string;
  nombre: string;
  ruc?: string;
  contacto?: string;
  telefono?: string;
  email?: string;
  ciudadPais?: string;
  notas?: string;
  creado: number;
}


export interface Orden {
  id?: string; pedidoId?: string; modelo: string; modeloId: string; color?: string; talla: string; cantidad: number;
  cliente: string; fechaEntrega: string; etapa: string; estado: 'activa' | 'terminada'; creada: number;
}

export interface ItemPedido {
  modelo: string;
  modeloId: string;
  color: string;
  talla: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export interface Pedido {
  id?: string; cliente: string; modelo: string; modeloId: string; color?: string; talla: string; cantidad: number;
  items?: ItemPedido[];
  precioUnitario?: number; totalPedido?: number; montoPagado?: number;
  fechaEntrega: string; origen: 'directo' | 'feria' | 'tienda'; feriaId: string | null; feriaNombre: string | null;
  moneda: string | null; pais: string | null; telefonoCliente?: string; direccionEntrega?: string;
  estado: string; viewers: string[]; creadoPor: string; creado: number;
}

export interface Gasto {
  id?: string;
  categoria: string;
  descripcion: string;
  monto: number;
  fecha: string;
  creado: number;
}

export interface Garantia {
  id?: string;
  cliente: string;
  modelo: string;
  color: string;
  talla: string;
  cantidad: number;
  motivo: string;
  responsableUid: string;
  responsableNombre: string;
  estado: 'recibida' | 'en_reparacion' | 'lista' | 'entregada';
  fechaIngreso: string;
  creada: number;
}

export interface Muestra {
  id?: string;
  nombre: string;
  coleccion: string;
  foto: string;
  colores: string[];
  horma: string;
  suela: string;
  notasDesarrollo: string;
  estado: 'diseno' | 'prototipo' | 'correccion' | 'aprobada';
  creada: number;
}



export interface Usuario { uid: string; nombre: string; email?: string; rol: string; activo?: boolean; }
