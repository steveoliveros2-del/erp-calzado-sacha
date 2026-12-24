import { Injectable } from '@angular/core';
import JsBarcode from 'jsbarcode';

import { ETAPAS, etapaDe } from '../config/etapas';
import type { Cliente, Orden, Pedido, Referencia, Tarea } from '../models';

const TALLAS = ['34', '35', '36', '37', '38', '39', '40', '41'] as const;
const DATOS_EMPRESA = 'Cra. 27 #20-24, Bucaramanga, Santander · Tel: (+57) 316 876 2181 · info@sachashoes.com.co';

export interface FilaComprobanteNomina {
  fechaFin: number;
  operario: string;
  etapaNombre: string;
  ordenLabel: string;
  pares: number;
  tarifa: number;
  subtotal: number;
}

@Injectable({ providedIn: 'root' })
export class PdfService {
  private logoBase64Cache: string | null = null;

  private async obtenerLogoDataUrl(): Promise<string> {
    if (this.logoBase64Cache) return this.logoBase64Cache;

    const imgMenu = document.querySelector('.brand img') as HTMLImageElement | null;
    if (imgMenu?.src?.startsWith('data:')) {
      this.logoBase64Cache = imgMenu.src;
      return this.logoBase64Cache;
    }

    const candidatos = [
      imgMenu?.currentSrc,
      imgMenu?.src,
      'assets/sachalogoprinc.png',
      'assets/logo-sacha.png',
      'assets/logo.png',
    ].filter((u): u is string => !!u && !u.startsWith('data:'));

    for (const url of candidatos) {
      try {
        const resp = await fetch(url);
        if (!resp.ok) continue;
        const blob = await resp.blob();
        if (!blob.type.startsWith('image/')) continue;

        const dataUrl = await new Promise<string>(resolve => {
          const reader = new FileReader();
          reader.onloadend = () => resolve((reader.result as string) || '');
          reader.onerror = () => resolve('');
          reader.readAsDataURL(blob);
        });

        if (dataUrl) {
          this.logoBase64Cache = dataUrl;
          return dataUrl;
        }
      } catch {
        // continuar con siguiente candidato
      }
    }
    return '';
  }

  private imprimirConIframe(html: string) {
    const idAnterior = document.getElementById('iframe-impresion-erp');
    if (idAnterior) idAnterior.remove();

    const iframe = document.createElement('iframe');
    iframe.id = 'iframe-impresion-erp';
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '1px';
    iframe.style.height = '1px';
    iframe.style.opacity = '0';
    iframe.style.pointerEvents = 'none';
    document.body.appendChild(iframe);

    const win = iframe.contentWindow;
    const doc = win?.document;
    if (!win || !doc) return;

    let impreso = false;
    const lanzar = () => {
      if (impreso) return;
      impreso = true;
      win.focus();
      win.print();
    };

    iframe.onload = () => setTimeout(lanzar, 150);
    doc.open();
    doc.write(html);
    doc.close();
    setTimeout(lanzar, 500);
  }

  private extraerMapaTallas(textoTalla: string, totalFallback: number): Record<string, number> {
    const mapa: Record<string, number> = {};
    for (const t of TALLAS) mapa[t] = 0;

    const texto = String(textoTalla ?? '');
    const matches = [...texto.matchAll(/(\d+)\s*\/\s*(34|35|36|37|38|39|40|41)/g)];
    if (matches.length) {
      for (const m of matches) mapa[m[2]] = Number(m[1]);
    } else if (TALLAS.includes(texto.trim() as (typeof TALLAS)[number])) {
      mapa[texto.trim()] = totalFallback;
    }
    return mapa;
  }

  private tablaTallajeHtml(textoTalla: string, total: number): string {
    const mapa = this.extraerMapaTallas(textoTalla, total);
    const cabeceras = TALLAS.map(t => `<th>T${t}</th>`).join('');
    const valores = TALLAS.map(t => `<td>${mapa[t] || '-'}</td>`).join('');
    return `
      <table class="grid-tallas">
        <thead><tr>${cabeceras}<th>TOTAL</th></tr></thead>
        <tbody><tr>${valores}<td><strong>${total}</strong></td></tr></tbody>
      </table>
    `;
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  async imprimirPedido(p: Pedido, cliente?: Cliente, ref?: Referencia, todasReferencias: Referencia[] = []) {
    try {
      const logoSrc = await this.obtenerLogoDataUrl();
      const moneda = p.moneda || 'COP';
      const lineas = p.items?.length
        ? p.items
        : [{
            modelo: p.modelo,
            modeloId: p.modeloId,
            color: p.color ?? '',
            talla: p.talla,
            cantidad: Number(p.cantidad) || 0,
            precioUnitario: Number(p.precioUnitario) || 0,
            subtotal: Number(p.totalPedido) || (Number(p.precioUnitario) || 0) * (Number(p.cantidad) || 0),
          }];

      const totalPares = lineas.reduce((acc, it) => acc + (Number(it.cantidad) || 0), 0);
      const totalValor = Number(p.totalPedido) || lineas.reduce((acc, it) => acc + (Number(it.subtotal) || 0), 0);
      const abonado = Number(p.montoPagado) || 0;
      const saldo = Math.max(0, Math.round((totalValor - abonado) * 100) / 100);
      const hoy = new Date().toLocaleDateString('es-CO');
      const estadoTexto = String(p.estado || 'nuevo').toUpperCase();

      const productosHtml = lineas.map(it => {
        const refItem = todasReferencias.find(r => r.modeloId === it.modeloId || r.modelo === it.modelo) ?? (it.modelo === p.modelo ? ref : undefined);
        const fotoZapato = refItem?.foto && String(refItem.foto).startsWith('data:image/') ? refItem.foto : '';
        return `
          <div class="producto">
            ${fotoZapato ? `<img src="${fotoZapato}" alt="${it.modelo}" />` : ''}
            <div style="flex:1;">
              <div style="display:flex; justify-content:space-between; align-items:baseline; flex-wrap:wrap; gap:8px;">
                <div style="font-size:16px; font-weight:700;">Modelo: ${it.modelo} · <span style="font-weight:500;">Color: ${it.color || 'Estándar'}</span></div>
                ${it.precioUnitario > 0 ? `<div style="font-size:13px;">P. Unit: <strong>$${Number(it.precioUnitario).toLocaleString('es-CO')}</strong> · Subtotal: <strong>$${Number(it.subtotal).toLocaleString('es-CO')}</strong></div>` : ''}
              </div>
              ${this.tablaTallajeHtml(it.talla, Number(it.cantidad) || 0)}
            </div>
          </div>
        `;
      }).join('');

      const html = `
        <!DOCTYPE html>
        <html lang="es">
        <head>
          <meta charset="utf-8" />
          <title>Nota de Pedido - ${p.cliente}</title>
          <style>
            body { font-family: 'Segoe UI', Arial, sans-serif; color: #222; margin: 0; padding: 20px; }
            .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #b03a5b; padding-bottom: 12px; margin-bottom: 16px; }
            .brand-wrap { display: flex; align-items: center; gap: 14px; }
            .brand-logo { max-height: 60px; max-width: 165px; object-fit: contain; }
            .brand { font-size: 22px; font-weight: 800; color: #b03a5b; }
            .sub { font-size: 11px; color: #555; margin-top: 2px; }
            .doc-info { text-align: right; font-size: 13px; }
            .box { border: 1px solid #ddd; border-radius: 8px; padding: 12px 14px; margin-bottom: 14px; background: #fafafa; }
            .box-title { font-size: 12px; font-weight: 700; text-transform: uppercase; color: #b03a5b; margin-bottom: 8px; }
            .row { display: flex; justify-content: space-between; gap: 16px; flex-wrap: wrap; font-size: 13px; line-height: 1.6; }
            .producto { display: flex; gap: 14px; align-items: center; border: 1px solid #ddd; border-radius: 8px; padding: 10px 12px; margin-bottom: 10px; page-break-inside: avoid; }
            .producto img { width: 110px; height: 110px; object-fit: contain; border: 1px solid #eee; border-radius: 6px; }
            .grid-tallas { width: 100%; border-collapse: collapse; margin-top: 6px; font-size: 12px; text-align: center; }
            .grid-tallas th, .grid-tallas td { border: 1px solid #ccc; padding: 4px 3px; }
            .grid-tallas th { background: #f3e5ea; color: #7a203a; }
            .totales { width: 300px; margin-left: auto; border-collapse: collapse; font-size: 14px; margin-top: 10px; }
            .totales td { padding: 5px 8px; border-bottom: 1px solid #eee; }
            .totales tr.final td { font-size: 16px; font-weight: 800; border-top: 2px solid #b03a5b; border-bottom: none; color: #b03a5b; }
            .firmas { display: flex; justify-content: space-between; gap: 40px; margin-top: 50px; font-size: 12px; text-align: center; }
            .firma-linea { flex: 1; border-top: 1px solid #555; padding-top: 6px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="brand-wrap">
              ${logoSrc ? `<img src="${logoSrc}" alt="Logo" class="brand-logo" />` : ''}
              <div>
                <div class="brand">SACHA SHOES COLOMBIA</div>
                <div class="sub">Fábrica de Calzado · Nota de Pedido</div>
                <div class="sub">${DATOS_EMPRESA}</div>
              </div>
            </div>
            <div class="doc-info">
              <div><strong>Fecha emisión:</strong> ${hoy}</div>
              <div><strong>Fecha entrega:</strong> ${p.fechaEntrega || 'Por definir'}</div>
              <div><strong>Origen:</strong> ${p.origen === 'feria' ? `Feria ${p.feriaNombre} (${p.pais})` : p.origen === 'tienda' ? 'Tienda Virtual' : 'Venta directa'}</div>
              <div><strong>Estado:</strong> ${estadoTexto}</div>
            </div>
          </div>

          <div class="box">
            <div class="box-title">Datos del Cliente</div>
            <div class="row">
              <div>
                <div><strong>Cliente / Razón Social:</strong> ${p.cliente}</div>
                ${cliente?.ruc ? `<div><strong>RUC / Cédula:</strong> ${cliente.ruc}</div>` : ''}
                ${cliente?.ciudadPais || p.direccionEntrega ? `<div><strong>Ubicación / Envío:</strong> ${p.direccionEntrega || cliente?.ciudadPais}</div>` : ''}
              </div>
              <div>
                ${cliente?.contacto ? `<div><strong>Contacto:</strong> ${cliente.contacto}</div>` : ''}
                ${cliente?.telefono || p.telefonoCliente ? `<div><strong>Teléfono:</strong> ${p.telefonoCliente || cliente?.telefono}</div>` : ''}
                ${cliente?.email ? `<div><strong>Correo:</strong> ${cliente.email}</div>` : ''}
              </div>
            </div>
          </div>

          ${productosHtml}

          <table class="totales">
            <tr><td>Referencias incluidas:</td><td style="text-align:right;"><strong>${lineas.length} modelo(s)</strong></td></tr>
            <tr><td>Cantidad total:</td><td style="text-align:right;"><strong>${totalPares} pares</strong></td></tr>
            ${totalValor > 0 ? `
              <tr class="final"><td>TOTAL (${moneda}):</td><td style="text-align:right;">$${totalValor.toLocaleString('es-CO')}</td></tr>
              <tr><td>Abonado:</td><td style="text-align:right; color:#1e8449;"><strong>$${abonado.toLocaleString('es-CO')}</strong></td></tr>
              <tr><td>Saldo pendiente:</td><td style="text-align:right; color:${saldo > 0 ? '#c0392b' : '#1e8449'};"><strong>$${saldo.toLocaleString('es-CO')}</strong></td></tr>
            ` : ''}
          </table>

          <div class="firmas">
            <div class="firma-linea">Firma Autorizada · Sacha Shoes Colombia</div>
            <div class="firma-linea">Firma y Sello del Cliente (${p.cliente})</div>
          </div>
        </body>
        </html>
      `;

      this.imprimirConIframe(html);
    } catch (err) {
      alert('Error al generar PDF de pedido: ' + String(err));
    }
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  async imprimirOrdenProduccion(o: Orden, tareas: Tarea[], ref?: Referencia) {
    try {
      const logoSrc = await this.obtenerLogoDataUrl();
      const hoy = new Date().toLocaleDateString('es-CO');
      const fotoZapato = ref?.foto && String(ref.foto).startsWith('data:image/') ? ref.foto : '';

      const filasEtapas = ETAPAS.map(et => {
        const tareasEtapa = (tareas ?? []).filter(t => t.etapa === et.id);
        const operarios = tareasEtapa.length
          ? tareasEtapa.map(t => `${t.asignadoNombre} (${t.cantidadHecha}/${t.cantidadAsignada})`).join(', ')
          : 'Sin asignar';
        const estado = tareasEtapa.length
          ? (tareasEtapa.every(t => t.estado === 'terminada') ? 'TERMINADA' : 'EN CURSO / PENDIENTE')
          : 'PENDIENTE';
        return `
          <tr>
            <td><strong>${et.nombre}</strong></td>
            <td>${operarios}</td>
            <td style="text-align:center;">${estado}</td>
            <td style="width:90px;"></td>
          </tr>
        `;
      }).join('');

      const html = `
        <!DOCTYPE html>
        <html lang="es">
        <head>
          <meta charset="utf-8" />
          <title>Orden de Producción - ${o.modelo}</title>
          <style>
            body { font-family: 'Segoe UI', Arial, sans-serif; color: #222; margin: 0; padding: 20px; }
            .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #b03a5b; padding-bottom: 12px; margin-bottom: 16px; }
            .brand-wrap { display: flex; align-items: center; gap: 14px; }
            .brand-logo { max-height: 58px; max-width: 160px; object-fit: contain; }
            .brand { font-size: 20px; font-weight: 800; color: #b03a5b; }
            .ficha { display: flex; gap: 18px; align-items: center; border: 1px solid #ccc; border-radius: 8px; padding: 14px; margin-bottom: 18px; }
            .ficha img { width: 170px; height: 170px; object-fit: contain; border: 1px solid #eee; border-radius: 6px; }
            .grid-tallas, .tabla-etapas { width: 100%; border-collapse: collapse; font-size: 13px; margin-top: 10px; }
            .grid-tallas th, .grid-tallas td, .tabla-etapas th, .tabla-etapas td { border: 1px solid #999; padding: 7px 6px; }
            .grid-tallas th, .tabla-etapas th { background: #f3e5ea; color: #7a203a; text-align: left; }
            .grid-tallas th, .grid-tallas td { text-align: center; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="brand-wrap">
              ${logoSrc ? `<img src="${logoSrc}" alt="Logo" class="brand-logo" />` : ''}
              <div>
                <div class="brand">ORDEN DE PRODUCCIÓN · TALLER</div>
                <div style="font-size:13px;">Cliente: <strong>${o.cliente}</strong></div>
              </div>
            </div>
            <div style="text-align:right; font-size:13px;">
              <div><strong>Fecha impresión:</strong> ${hoy}</div>
              <div><strong>Entrega máxima:</strong> ${o.fechaEntrega || 'Sin fecha'}</div>
              <div><strong>Etapa actual:</strong> ${etapaDe(o.etapa)?.nombre ?? o.etapa}</div>
            </div>
          </div>

          <div class="ficha">
            ${fotoZapato ? `<img src="${fotoZapato}" alt="${o.modelo}" />` : ''}
            <div style="flex:1;">
              <div style="font-size:20px; font-weight:800;">Referencia: ${o.modelo}</div>
              <div style="font-size:15px; margin-top:4px;">Color: <strong>${o.color || 'Estándar'}</strong> · Total lote: <strong>${o.cantidad} pares</strong></div>
              ${this.tablaTallajeHtml(o.talla, Number(o.cantidad) || 0)}
            </div>
          </div>

          <strong style="font-size:14px;">Hoja de Ruta y Control por Estación:</strong>
          <table class="tabla-etapas">
            <thead>
              <tr>
                <th>Etapa</th>
                <th>Operario(s) Asignado(s)</th>
                <th style="text-align:center;">Estado</th>
                <th style="text-align:center;">V°B° Control</th>
              </tr>
            </thead>
            <tbody>${filasEtapas}</tbody>
          </table>
        </body>
        </html>
      `;

      this.imprimirConIframe(html);
    } catch (err) {
      alert('Error al generar PDF de orden: ' + String(err));
    }
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  async imprimirValesOrden(o: Orden, tareas: Tarea[], ref?: Referencia) {
    const logoSrc = await this.obtenerLogoDataUrl();
    const numOrden = (o.id || '').slice(0, 6).toUpperCase();
    const fotoZapato = ref?.foto && String(ref.foto).startsWith('data:image/') ? ref.foto : '';
    const tallajeTabla = this.tablaTallajeHtml(o.talla, Number(o.cantidad) || 0);

    const procesos = ref?.manoObra?.length
      ? ref.manoObra.map(m => ({ nombre: m.detalle.toUpperCase(), valorUnitario: Number(m.valor) || 0 }))
      : ETAPAS.map(e => ({ nombre: e.nombre.toUpperCase(), valorUnitario: 0 }));

    const valesHtml = procesos.map((proc, idx) => {
      const tareaVinculada = (tareas ?? []).find(t =>
        proc.nombre.toLowerCase().includes(t.etapa.toLowerCase())
        || (etapaDe(t.etapa)?.nombre ?? '').toLowerCase() === proc.nombre.toLowerCase(),
      );
      const pares = Number(tareaVinculada?.cantidadAsignada) || Number(o.cantidad) || 0;
      const totalPago = Math.round(proc.valorUnitario * pares);
      const codigoBarras = (tareaVinculada?.id || `${numOrden}-${idx + 1}`).slice(0, 14).toUpperCase();

      const svg = document.createElementNS('http://w3.org', 'svg');
      JsBarcode(svg, codigoBarras, {
        format: 'CODE128',
        width: 1.7,
        height: 24,
        displayValue: true,
        fontSize: 10,
        margin: 1,
      });

      return `
        <div class="vale">
          <div class="vale-top">
            <span class="vale-titulo">${proc.nombre}</span>
            <span class="vale-orden">ORDEN No. <strong>${numOrden}</strong></span>
          </div>
          <div class="vale-linea"><span>CLIENTE:</span> <strong>${o.cliente}</strong></div>
          <div class="vale-linea" style="display:flex; justify-content:space-between;">
            <span>REF: <strong>${o.modelo}</strong></span>
            <span>COLOR: <strong>${o.color || 'ESTÁNDAR'}</strong></span>
          </div>
          ${this.tablaTallajeHtml(o.talla, pares)}
          <div class="vale-pago">
            <span>Valor Unitario: <strong>${proc.valorUnitario > 0 ? proc.valorUnitario.toLocaleString('es-CO') : '______'}</strong></span>
            <span><strong>X ${pares}</strong> = <strong>${totalPago > 0 ? totalPago.toLocaleString('es-CO') : '________'}</strong></span>
            <span>SUELA</span>
          </div>
          <div class="vale-barcode">${svg.outerHTML}</div>
        </div>
      `;
    }).join('');

    const html = `
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="utf-8" />
        <title>Hoja de Vales - Orden ${numOrden}</title>
        <style>
          @page { size: letter portrait; margin: 10mm; }
          body { font-family: Arial, Helvetica, sans-serif; color: #111; margin: 0; padding: 0; font-size: 11px; }
          .cabecera { display: flex; justify-content: space-between; align-items: stretch; border-bottom: 2px solid #222; padding-bottom: 8px; margin-bottom: 10px; gap: 10px; }
          .cab-izq { flex: 1.4; }
          .cab-logo { max-height: 56px; max-width: 180px; object-fit: contain; margin-bottom: 4px; }
          .cab-tabla-datos { width: 100%; border-collapse: collapse; font-size: 11px; }
          .cab-tabla-datos td { padding: 2px 4px; }
          .cab-der { flex: 1; display: flex; flex-direction: column; align-items: flex-end; justify-content: space-between; }
          .cab-foto-wrap { display: flex; align-items: center; gap: 12px; }
          .cab-orden-txt { font-size: 14px; font-weight: 800; }
          .cab-foto { width: 115px; height: 95px; object-fit: contain; border: 1px solid #ccc; border-radius: 6px; padding: 2px; }
          .grid-tallas { width: 100%; border-collapse: collapse; font-size: 10px; text-align: center; margin: 4px 0; }
          .grid-tallas th, .grid-tallas td { border: 1px solid #333; padding: 2px 3px; }
          .grid-tallas th { background: #eaeaea; font-weight: 700; }
          .grid-vales { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
          .vale { border: 1.5px solid #222; border-radius: 6px; padding: 6px 8px; page-break-inside: avoid; }
          .vale-top { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 1px solid #444; padding-bottom: 2px; margin-bottom: 4px; }
          .vale-titulo { font-size: 13px; font-weight: 900; letter-spacing: 0.3px; }
          .vale-orden { font-size: 10px; }
          .vale-linea { font-size: 10px; margin-bottom: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
          .vale-pago { display: flex; justify-content: space-between; align-items: center; font-size: 10px; margin-top: 4px; }
          .vale-barcode { text-align: center; margin-top: 2px; }
          .vale-barcode svg { max-width: 100%; height: 34px; }
        </style>
      </head>
      <body>
        <div class="cabecera">
          <div class="cab-izq">
            ${logoSrc ? `<img src="${logoSrc}" alt="Logo" class="cab-logo" />` : '<div style="font-size:20px;font-weight:900;color:#b03a5b;">SACHA SHOES</div>'}
            <table class="cab-tabla-datos">
              <tr>
                <td><strong>REF.</strong> ${o.modelo}</td>
                <td><strong>PARES:</strong> ${o.cantidad}</td>
                <td><strong>FECHA:</strong> ${o.fechaEntrega || new Date().toLocaleDateString('es-CO')}</td>
              </tr>
              <tr>
                <td colspan="3"><strong>COLOR:</strong> ${o.color || 'ESTÁNDAR'}</td>
              </tr>
              <tr>
                <td colspan="2"><strong>SUELA:</strong> ____________________</td>
                <td><strong>PEDIDO No.</strong> ${o.pedidoId ? o.pedidoId.slice(0, 6).toUpperCase() : '—'}</td>
              </tr>
              <tr>
                <td colspan="3"><strong>CLIENTE:</strong> ${o.cliente}</td>
              </tr>
              <tr>
                <td colspan="3"><strong>OBSERVACIÓN:</strong> ______________________________</td>
              </tr>
            </table>
          </div>

          <div class="cab-der">
            <div class="cab-foto-wrap">
              <div class="cab-orden-txt">ORDEN No. ${numOrden}</div>
              ${fotoZapato ? `<img src="${fotoZapato}" alt="${o.modelo}" class="cab-foto" />` : ''}
            </div>
            <div style="width: 240px;">
              ${tallajeTabla}
            </div>
          </div>
        </div>

        <div class="grid-vales">
          ${valesHtml}
        </div>
      </body>
      </html>
    `;

    this.imprimirConIframe(html);
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  async imprimirComprobanteNomina(filas: FilaComprobanteNomina[], nombreOperario: string, fechaDesde: string, fechaHasta: string) {
    const logoSrc = await this.obtenerLogoDataUrl();
    const total = Math.round(filas.reduce((acc, f) => acc + f.subtotal, 0) * 100) / 100;
    const totalPares = filas.reduce((acc, f) => acc + f.pares, 0);

    const rowsHtml = filas.map(f => `
      <tr>
        <td>${new Date(f.fechaFin).toLocaleDateString('es-CO')}</td>
        <td>${f.operario}</td>
        <td>${f.etapaNombre}</td>
        <td>${f.ordenLabel}</td>
        <td style="text-align:center;">${f.pares}</td>
        <td style="text-align:right;">$${f.tarifa.toLocaleString('es-CO')}</td>
        <td style="text-align:right;"><strong>$${f.subtotal.toLocaleString('es-CO')}</strong></td>
      </tr>
    `).join('');

    const html = `
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="utf-8" />
        <title>Liquidación de Taller - ${nombreOperario}</title>
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; color: #222; margin: 0; padding: 20px; }
          .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #b03a5b; padding-bottom: 12px; margin-bottom: 16px; }
          .brand-wrap { display: flex; align-items: center; gap: 14px; }
          .brand-logo { max-height: 58px; max-width: 160px; object-fit: contain; }
          .brand { font-size: 20px; font-weight: 800; color: #b03a5b; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 10px; }
          th, td { border: 1px solid #ccc; padding: 7px 8px; }
          th { background: #f3e5ea; color: #7a203a; text-align: left; }
          .total { text-align: right; font-size: 17px; margin-top: 14px; color: #b03a5b; }
          .firmas { display: flex; justify-content: space-between; gap: 40px; margin-top: 60px; font-size: 12px; text-align: center; }
          .linea { flex: 1; border-top: 1px solid #555; padding-top: 6px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="brand-wrap">
            ${logoSrc ? `<img src="${logoSrc}" alt="Logo" class="brand-logo" />` : ''}
            <div>
              <div class="brand">SACHA SHOES · LIQUIDACIÓN DE DESTAJO</div>
              <div style="font-size:13px; margin-top:4px;">Operario: <strong>${nombreOperario}</strong></div>
            </div>
          </div>
          <div style="text-align:right; font-size:12px;">
            <div><strong>Periodo:</strong> ${fechaDesde || 'Inicio'} al ${fechaHasta || 'Hoy'}</div>
            <div><strong>Total pares:</strong> ${totalPares}</div>
          </div>
        </div>
        <table>
          <thead>
            <tr>
              <th>Fecha</th><th>Operario</th><th>Etapa</th><th>Orden / Modelo</th>
              <th style="text-align:center;">Pares</th><th style="text-align:right;">Tarifa</th><th style="text-align:right;">Subtotal</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
        <div class="total">TOTAL A PAGAR: <strong>$${total.toLocaleString('es-CO')}</strong></div>
        <div class="firmas">
          <div class="linea">Autorizado por · Administración</div>
          <div class="linea">Recibí Conforme · ${nombreOperario}</div>
        </div>
      </body>
      </html>
    `;

    this.imprimirConIframe(html);
  }

  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  async imprimirCatalogoComercial(
    referencias: Referencia[],
    tasaCop: number,
    moneda: 'COP' | 'USD' | 'AMBAS' = 'COP',
  ) {
    if (!referencias?.length) {
      alert('No hay referencias disponibles para generar el catálogo.');
      return;
    }

    const logoSrc = await this.obtenerLogoDataUrl();
    const hoy = new Date().toLocaleDateString('es-CO');

    const tarjetasHtml = referencias.map(r => {
      const costo = (r.costosProduccion ?? []).reduce((a, b) => a + (Number(b.valor) || 0), 0)
        + (r.manoObra ?? []).reduce((a, b) => a + (Number(b.valor) || 0), 0);
      const pvpCop = Math.round(costo + (costo * (Number(r.porcentajeGanancia) || 0)) / 100);
      const pvpUsd = tasaCop > 0 ? Math.round((pvpCop / tasaCop) * 100) / 100 : 0;

      const foto = r.foto && String(r.foto).startsWith('data:image/')
        ? `<img src="${r.foto}" alt="${r.modelo}" />`
        : `<div class="sin-foto">Imagen próximamente</div>`;

      const coloresHtml = (r.colores ?? []).length
        ? r.colores!.map(c => `<span class="chip">${c}</span>`).join('')
        : '<span class="chip">Consultar disponibilidad</span>';

      let precioHtml = '';
      if (pvpCop > 0) {
        if (moneda === 'COP') {
          precioHtml = `<div class="precio-main">$${pvpCop.toLocaleString('es-CO')} COP</div>`;
        } else if (moneda === 'USD') {
          precioHtml = `<div class="precio-main">$${pvpUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })} USD</div>`;
        } else {
          precioHtml = `
            <div class="precio-main">$${pvpCop.toLocaleString('es-CO')} COP</div>
            <div class="precio-sub">$${pvpUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })} USD</div>
          `;
        }
      }

      return `
        <div class="item">
          <div class="foto-box">${foto}</div>
          <div class="info">
            <div class="modelo">${r.modelo}</div>
            <div class="tallas">Tallas disponibles: <strong>34 al 41</strong></div>
            <div class="colores">${coloresHtml}</div>
            ${precioHtml}
          </div>
        </div>
      `;
    }).join('');

    const html = `
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="utf-8" />
        <title>Catálogo Comercial - Sacha Shoes Colombia</title>
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; color: #222; margin: 0; padding: 20px; }
          .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #b03a5b; padding-bottom: 12px; margin-bottom: 20px; }
          .brand-wrap { display: flex; align-items: center; gap: 14px; }
          .brand-logo { max-height: 64px; max-width: 180px; object-fit: contain; }
          .brand { font-size: 24px; font-weight: 800; color: #b03a5b; letter-spacing: 0.5px; }
          .sub { font-size: 12px; color: #555; margin-top: 2px; }
          .meta { text-align: right; font-size: 12px; color: #666; }
          .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; }
          .item { border: 1px solid #e0e0e0; border-radius: 12px; overflow: hidden; display: flex; flex-direction: column; page-break-inside: avoid; background: #fff; }
          .foto-box { width: 100%; height: 210px; background: #f8f9fa; display: flex; justify-content: center; align-items: center; border-bottom: 1px solid #eee; }
          .foto-box img { width: 100%; height: 100%; object-fit: contain; padding: 8px; }
          .sin-foto { font-size: 13px; color: #999; }
          .info { padding: 14px; text-align: center; }
          .modelo { font-size: 18px; font-weight: 800; color: #222; }
          .tallas { font-size: 12px; color: #666; margin-top: 4px; }
          .colores { display: flex; gap: 5px; justify-content: center; flex-wrap: wrap; margin-top: 8px; }
          .chip { background: #f3e5ea; color: #7a203a; font-size: 11px; font-weight: 600; padding: 3px 8px; border-radius: 12px; }
          .precio-main { font-size: 20px; font-weight: 800; color: #b03a5b; margin-top: 10px; padding-top: 8px; border-top: 1px solid #f0f0f0; }
          .precio-sub { font-size: 14px; font-weight: 700; color: #1e8449; margin-top: 2px; }
          .footer { margin-top: 24px; text-align: center; font-size: 12px; color: #555; border-top: 1px solid #ddd; padding-top: 10px; line-height: 1.5; }
          @media print { body { padding: 0; } }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="brand-wrap">
            ${logoSrc ? `<img src="${logoSrc}" alt="Logo" class="brand-logo" />` : ''}
            <div>
              <div class="brand">SACHA SHOES COLOMBIA</div>
              <div class="sub">Catálogo Mayorista · Colección Vigente</div>
              <div class="sub">${DATOS_EMPRESA}</div>
            </div>
          </div>
          <div class="meta">
            <div><strong>Fecha:</strong> ${hoy}</div>
            <div><strong>Modelos:</strong> ${referencias.length}</div>
            <div>Pedidos al por mayor · Curva 34 al 41</div>
          </div>
        </div>

        <div class="grid">${tarjetasHtml}</div>

        <div class="footer">
          <strong>Sacha Shoes Colombia</strong> · ${DATOS_EMPRESA}<br>
          Precios sujetos a confirmación según volumen de pedido.
        </div>
      </body>
      </html>
    `;

    this.imprimirConIframe(html);
  }
}
