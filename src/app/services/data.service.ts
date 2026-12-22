import { Injectable, inject } from '@angular/core';
import type { QueryConstraint} from '@angular/fire/firestore';
import {
  Firestore, addDoc, collection, collectionData, deleteDoc, doc, increment,
  orderBy, query, setDoc, serverTimestamp, limit, updateDoc, where, 
} from '@angular/fire/firestore';
import type { Observable } from 'rxjs';

import type { Gasto, Cliente, Feria, Material,Muestra, MovimientoInventario, Orden, Pedido, Proveedor, Referencia, Tarea, Usuario, Garantia } from '../models';



@Injectable({ providedIn: 'root' })
export class DataService {
  private db = inject(Firestore);

  private list<T>(name: string, idField: string, ...c: QueryConstraint[]) {
    return collectionData(query(collection(this.db, name), ...c), { idField }) as Observable<T[]>;
  }

  // ---- lecturas
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  ordenes$ = () => this.list<Orden>('ordenesProduccion', 'id', orderBy('creada', 'desc'));
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  tareas$ = () => this.list<Tarea>('tareas', 'id');
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  tareasDe$ = (uid: string) => this.list<Tarea>('tareas', 'id', where('asignadoA', '==', uid));
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  usuarios$ = () => this.list<Usuario>('usuarios', 'uid');
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  materiales$ = () => this.list<Material>('materiales', 'id', orderBy('nombre'));
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  ferias$ = () => this.list<Feria>('ferias', 'id', orderBy('creada', 'desc'));
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  pedidos$ = () => this.list<Pedido>('pedidos', 'id', orderBy('creado', 'desc'));
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  pedidosVisor$ = (uid: string) => this.list<Pedido>('pedidos', 'id', where('viewers', 'array-contains', uid));
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  referencias$ = () => this.list<Referencia>('referencias', 'id', orderBy('modelo'));

  // ---- escrituras (no se hace await en la UI: así funcionan sin internet y se sincronizan después)
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  crearOrden = (o: Omit<Orden, 'id' | 'creada'>) => addDoc(collection(this.db, 'ordenesProduccion'), { ...o, creada: Date.now() });
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  actualizarOrden = (id: string, o: Partial<Orden>) => updateDoc(doc(this.db, `ordenesProduccion/${id}`), o);
   // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  asignarTarea = (t: Omit<Tarea, 'id'>) => addDoc(collection(this.db, 'tareas'), t);
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  actualizarTarea = (id: string, c: Partial<Tarea>) => updateDoc(doc(this.db, `tareas/${id}`), c);

    // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  eliminarTarea = (id: string) => deleteDoc(doc(this.db, `tareas/${id}`));

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  crearMaterial = (m: Material) => addDoc(collection(this.db, 'materiales'), m);
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  crearFeria = (f: Omit<Feria, 'id'>) => addDoc(collection(this.db, 'ferias'), f);
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  crearPedido = (p: Omit<Pedido, 'id'>) => addDoc(collection(this.db, 'pedidos'), p);
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  estadoPedido = (id: string, estado: string) => updateDoc(doc(this.db, `pedidos/${id}`), { estado });
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  actualizarPedido = (id: string, p: Partial<Pedido>) => updateDoc(doc(this.db, `pedidos/${id}`), p);
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  crearReferencia = (r: Omit<Referencia, 'id'>) => addDoc(collection(this.db, 'referencias'), r);
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  actualizarReferencia = (id: string, r: Partial<Referencia>) => updateDoc(doc(this.db, `referencias/${id}`), r);
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  eliminarReferencia = (id: string) => deleteDoc(doc(this.db, `referencias/${id}`));

    // En lecturas:
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  muestras$ = () => this.list<Muestra>('muestras', 'id', orderBy('creada', 'desc'));

  // En escrituras:
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  crearMuestra = (m: Omit<Muestra, 'id'>) => addDoc(collection(this.db, 'muestras'), m);
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  actualizarMuestra = (id: string, data: Partial<Muestra>) => updateDoc(doc(this.db, `muestras/${id}`), data);
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  eliminarMuestra = (id: string) => deleteDoc(doc(this.db, `muestras/${id}`));


    // En lecturas:
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  garantias$ = () => this.list<Garantia>('garantias', 'id', orderBy('creada', 'desc'));

  // En escrituras:
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  crearGarantia = (g: Omit<Garantia, 'id'>) => addDoc(collection(this.db, 'garantias'), g);
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  actualizarGarantia = (id: string, data: Partial<Garantia>) => updateDoc(doc(this.db, `garantias/${id}`), data);
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  eliminarGarantia = (id: string) => deleteDoc(doc(this.db, `garantias/${id}`));


  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  entradaMaterial(id: string, cantidad: number, unidad: string) {
    updateDoc(doc(this.db, `materiales/${id}`), { stockActual: increment(cantidad) });
    return addDoc(collection(this.db, 'movimientosInventario'), {
      tipo: 'entrada', materialId: id, cantidad, unidad, referencia: 'Entrada manual', fecha: serverTimestamp(),
    });

    
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  salidaMaterial(id: string, cantidad: number, unidad: string, referencia = 'Salida manual') {
    updateDoc(doc(this.db, `materiales/${id}`), { stockActual: increment(-cantidad) });
    return addDoc(collection(this.db, 'movimientosInventario'), {
      tipo: 'salida', materialId: id, cantidad, unidad, referencia, fecha: serverTimestamp(),
    });
  }
    // En lecturas:
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  gastos$ = () => this.list<Gasto>('gastos', 'id', orderBy('fecha', 'desc'));

  // En escrituras:
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  crearGasto = (g: Omit<Gasto, 'id'>) => addDoc(collection(this.db, 'gastos'), g);
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  eliminarGasto = (id: string) => deleteDoc(doc(this.db, `gastos/${id}`));


  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  guardarUsuario = (uid: string, u: Omit<Usuario, 'uid'>) => setDoc(doc(this.db, `usuarios/${uid}`), u);
// eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
actualizarUsuario = (uid: string, u: Partial<Usuario>) => updateDoc(doc(this.db, `usuarios/${uid}`), u);
// eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
eliminarUsuario = (uid: string) => deleteDoc(doc(this.db, `usuarios/${uid}`));


  // En lecturas:
// eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
clientes$ = () => this.list<Cliente>('clientes', 'id', orderBy('nombre'));

// En escrituras:
// eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
crearCliente = (c: Omit<Cliente, 'id'>) => addDoc(collection(this.db, 'clientes'), c);
// eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
actualizarCliente = (id: string, c: Partial<Cliente>) => updateDoc(doc(this.db, `clientes/${id}`), c);
// eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
eliminarCliente = (id: string) => deleteDoc(doc(this.db, `clientes/${id}`));

  // ---- En lecturas:
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  proveedores$ = () => this.list<Proveedor>('proveedores', 'id', orderBy('nombre'));
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  movimientos$ = () => this.list<MovimientoInventario>('movimientosInventario', 'id', orderBy('fecha', 'desc'), limit(50));

  // ---- En escrituras:
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  actualizarMaterial = (id: string, m: Partial<Material>) => updateDoc(doc(this.db, `materiales/${id}`), m);
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  eliminarMaterial = (id: string) => deleteDoc(doc(this.db, `materiales/${id}`));
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  crearProveedor = (p: Omit<Proveedor, 'id'>) => addDoc(collection(this.db, 'proveedores'), p);
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  actualizarProveedor = (id: string, p: Partial<Proveedor>) => updateDoc(doc(this.db, `proveedores/${id}`), p);
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  eliminarProveedor = (id: string) => deleteDoc(doc(this.db, `proveedores/${id}`));



}
