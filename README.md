# 👟 Calzado Sacha — ERP de Producción & Tienda Virtual

Sistema integral de gestión empresarial (ERP) y e-commerce desarrollado para una fábrica de calzado, diseñado para digitalizar toda la cadena operativa: desde el diseño de prototipos y pedidos mayoristas/minoristas hasta la producción por etapas, inventario, nómina por destajo y finanzas.

🔗 **Demo en vivo:** https://calzadosacha.web.app
🛍️ **Tienda Virtual:** https://calzadosacha.web.app/tienda

## 🚀 Módulos y Funcionalidades
- **Control de Acceso por Roles (RBAC):** Perfiles para Dueño, Supervisor, Ventas, Almacén, Visor, Operarios de planta y Clientes externos.
- **Pedidos Multi-Referencia y Ferias:** Gestión de ventas directas, ferias internacionales (COP/USD) y tienda online con curva de tallas (34 al 41), abonos y saldos.
- **Producción por Etapas y Vales con Código de Barras:** Seguimiento por estación (Corte, Guarnición, Emplantillado, Montado, Soladura, Acabado), Hojas de Taller y Vales recortables con código de barras (`JsBarcode`) validables con lector USB.
- **Nómina y Destajo:** Liquidación automática basada en vales aprobados y tarifas por proceso.
- **Inventario y Explosión de Materiales (MRP):** Descuento automático de insumos por ficha técnica al enviar a producción y cálculo de compras faltantes con contacto directo por WhatsApp.
- **Tienda Virtual Pública (`/tienda`):** Catálogo al por menor con carrito de compras, autenticación con Google y envío directo de pedidos a WhatsApp y al ERP.
- **Asistentes Inteligentes en Vivo:** Chatbot interno conectado a métricas en tiempo real y asesor virtual para clientes en tienda.

## 🛠️ Tecnologías
- **Frontend:** Angular (Standalone Components & Signals), Ionic Framework, TypeScript, SCSS.
- **Backend & Cloud:** Firebase Authentication, Cloud Firestore, Firebase Hosting.
- **Librerías:** JsBarcode, Ionicons.

## ⚙️ Instalación en Local
1. Clonar el repositorio:
   `git clone https://github.com`
2. Instalar dependencias:
   `npm install`
3. Duplicar `src/environments/environment.example.ts` como `src/environments/environment.ts` y colocar tus credenciales de Firebase.
4. Iniciar el servidor de desarrollo:
   `ionic serve`
