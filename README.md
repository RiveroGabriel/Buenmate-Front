# 🧉 BuenMate — Frontend

**Aplicación web para la tienda online de BuenMate: mates, termos y accesorios.**

Explorá el catálogo, armá tu carrito y realizá pedidos con pago por transferencia.

![Angular](https://img.shields.io/badge/Angular_21-DD0031?style=for-the-badge&logo=angular&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js_22-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)

---

## 🎯 Objetivos

Proyecto desarrollado en el marco de la **Práctica Profesionalizante** de la **Tecnicatura Superior en Desarrollo de Software — ISP63**.

- 🌐 Ofrecer una tienda online para explorar productos y realizar pedidos.
- 🧩 Construir una interfaz responsive con Angular y componentes standalone.
- 🔌 Integrar el frontend con la API REST de BuenMate.
- 🔐 Gestionar la sesión del usuario y proteger las secciones administrativas.
- 🧪 Verificar los principales flujos mediante pruebas unitarias.

---

## 🚀 Tecnologías Utilizadas

| Categoría | Tecnología |
|---|---|
| 🖥️ Framework | Angular 21 |
| 📝 Lenguaje | TypeScript |
| 🎨 Estilos | Tailwind CSS 4 |
| 🔀 Navegación | Angular Router |
| 🌐 Comunicación con la API | Angular HttpClient |
| 🔐 Autenticación | JWT |
| 🧪 Testing | Vitest · JSDOM |
| 📦 Gestor de paquetes | npm |
| 🔀 Control de versiones | Git & GitHub |

---

## 👥 Destinatarios

La aplicación está destinada a:

🛍️ **Clientes** que quieran consultar productos y realizar pedidos.

🛡️ **Administradores** que necesiten gestionar el catálogo y los pedidos de la tienda.

---

## 🎮 Funcionalidades

| # | Funcionalidad | Descripción |
|---|---|---|
| 1 | 🔐 Registro e inicio de sesión | Permite crear una cuenta e iniciar sesión con la API. |
| 2 | 🏠 Inicio | Presenta productos destacados y accesos a la tienda. |
| 3 | 📦 Catálogo | Muestra productos disponibles, con búsqueda y filtros por categoría. |
| 4 | 🔎 Detalle del producto | Muestra información, imagen y disponibilidad de stock. |
| 5 | 🛒 Carrito | Guarda los productos en el navegador y permite actualizar cantidades o quitar productos. |
| 6 | 📉 Control de stock | Evita agregar al carrito más unidades que las disponibles. |
| 7 | 💸 Checkout | Crea el pedido y muestra los datos necesarios para realizar la transferencia. |
| 8 | 📜 Mis compras | Permite consultar el historial de pedidos del usuario. |
| 9 | 🗂️ Administración de productos | Permite crear y editar productos y categorías, además de consultar información del inventario. |
| 10 | 🖼️ Carga de imágenes | Permite seleccionar una imagen desde la computadora y enviarla al backend. |
| 11 | ✅ Administración de pedidos | Permite consultar pedidos y gestionar su estado. |
| 12 | 📲 Contacto | Incluye acceso al contacto de BuenMate por WhatsApp. |

> La aplicación no procesa pagos con una pasarela: el cliente realiza la transferencia usando los datos que muestra el checkout.

---

## ⚙️ Cómo levantar el proyecto

### Requisitos

- Node.js 22.
- npm.
- La API de BuenMate en ejecución para utilizar las funciones que dependen del backend.

### Instalación y servidor local

```bash
npm install
npm start
```

La aplicación queda disponible en `http://localhost:4200`.

La URL base de la API se configura en `src/environments/environments.ts`. El valor actual apunta a `http://localhost:8080/api`.

### Tests

```bash
npm test -- --watch=false
```

### Build de producción

```bash
npm run build
```

---

## 🧪 Utilidades de testing

Los helpers compartidos están en `src/testing/`:

- `http-de-prueba.helper.ts`: configura las peticiones HTTP simuladas.
- `dom.helper.ts`: facilita las interacciones con elementos de la interfaz.
- `datos-de-prueba.helper.ts`: genera productos, pedidos y otros datos de prueba.
- `sesion-de-prueba.helper.ts`: prepara y limpia sesiones de prueba en `localStorage`.

---

## 👨‍💻 Autor

| Nombre | Rol |
|---|---|
| Gabriel Rivero | Desarrollador Full Stack |

---

<p align="center">ISP63 · Tecnicatura Superior en Desarrollo de Software · 2026</p>
