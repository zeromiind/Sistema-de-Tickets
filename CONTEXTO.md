# Contexto del Proyecto — Sistema de Tickets de Soporte

Este documento resume la arquitectura, decisiones técnicas, estructura y estado actual del proyecto para continuar el trabajo (y la redacción de los 4 informes) desde cualquier ordenador.

---

## 1. Enlaces del Proyecto (Sin claves secretas)
* **Repositorio GitHub:** `https://github.com/zeromiind/Sistema-de-Tickets`
* **Backend (Render):** `https://sistema-de-tickets-6mdb.onrender.com` (API en `/api`, health check en `/health`)
* **Frontend (Vercel):** `https://sistema-de-tickets-frontend-xi.vercel.app`
* **Base de Datos / Auth / Storage:** Supabase (PostgreSQL + Supabase Auth + Storage bucket `ticket-attachments`)

---

## 2. Arquitectura y Stack Tecnológico
* **Macro-arquitectura:** Cliente-Servidor de 3 Capas en la nube (SPA + API REST + BaaS).
* **Micro-arquitectura del Backend:** Capas `Router -> Controller -> Service -> Supabase Admin`.
* **Lenguaje:** 100% JavaScript (ES Modules).
* **Frontend:** React 18 + Vite + Tailwind CSS + React Router + `lucide-react` + `recharts` + `jspdf` + `jspdf-autotable`.
  * **Diseño visual:** Layout tipo SaaS con Sidebar oscuro (`neutral-900`) y acento Violeta (`violet-600`, tema Obsidiana + Violeta), con favicon SVG propio.
* **Backend:** Node.js + Express + `@supabase/supabase-js` + `cors` + `helmet` + `dotenv` + `multer`.

---

## 3. Reglas de Negocio y Roles
1. **Sin registro público:** Solo el Administrador crea cuentas desde la aplicación (`POST /api/users`) y comparte las credenciales.
2. **Categorías normalizadas (`categories`):**
   * Iniciales: `Odontología 1`, `Odontología 2`, `Laboratorio 1`, `Ventanilla 1`, `Emergencias 1`, `Emergencias 2`, `Boletería 1`. El Admin puede agregar más.
   * **Solo el rol `user` (Usuario)** tiene área/categoría obligatoria; al crear un ticket, la categoría se hereda automáticamente de su perfil.
   * **Admin** y **Técnico** no tienen área fija (se muestran como `Global`).
3. **Matriz de Roles:**
   * **`admin` (Administrador):** Vista inicial en **Reportes** (`/`). Gestiona usuarios/categorías (`/admin/users`), ve todos los tickets (`/tickets`), asigna técnico y prioridad (`low`, `medium`, `high`, `urgent`), cambia estados, registra soluciones y consulta el historial (`/history`).
   * **`technician` (Técnico):** Vista inicial en **Tickets** (`/`). Ve **únicamente los tickets asignados a su cuenta**, cambia estado (`open` / `in_progress`), registra solución (cierre automático) y consulta su historial (`/history`).
   * **`user` (Usuario):** Vista inicial en **Tickets** (`/`). Crea tickets con imagen opcional (`/tickets/new`), consulta el estado y solución de sus propios tickets activos e historial (`/history`).
4. **Cierre automático:** Al registrar una solución no vacía (`PATCH /api/tickets/:id/solution` y trigger `trg_tickets_before_update` en PostgreSQL), el ticket pasa automáticamente a `closed` con `closed_at = NOW()`.

---

## 4. Funcionalidades Implementadas
* **Base de datos (`supabase/`):**
  * [schema.sql](supabase/schema.sql) — Tablas `categories`, `profiles`, `tickets`, enums, índices, trigger de cierre automático y RLS activado.
  * [migration_optional_category.sql](supabase/migration_optional_category.sql) — Permite `category_id` nulo para Admin y Técnico.
  * [migration_v2_features.sql](supabase/migration_v2_features.sql) — Agrega `priority`, `image_url` y el bucket `ticket-attachments`.
  * [seed_admin.sql](supabase/seed_admin.sql) — Crea el perfil inicial del Administrador.
  * [seed_test_tickets.sql](supabase/seed_test_tickets.sql) — 20 tickets de prueba para gráficos e historial.
* **Backend (`backend/src/`):** Auth JWT (`middlewares/auth.js`), control de roles (`middlewares/roles.js`), subida de imágenes (`middlewares/upload.js`), servicios, controladores y rutas para categorías, usuarios y tickets.
* **Frontend (`frontend/src/`):**
  * `Dashboard.jsx` — Bandeja de tickets activos (`open` / `in_progress`), tarjetas KPI estéticas, Top áreas (Admin) y barra de búsqueda/filtros.
  * `History.jsx` — Bandeja de tickets cerrados (`/history`) disponible para todos los roles con búsqueda y filtros.
  * `AdminReports.jsx` — Panel inicial del Admin con KPIs, 4 gráficos de `recharts`, selector de período y botón desplegable **Exportar** (**PDF ejecutivo con tablas** y **CSV**).
  * `NewTicket.jsx` — Formulario con área automática y botón de cámara para adjuntar imagen con vista previa.
  * `AdminUsers.jsx` — Creación de cuentas, gestión de categorías y tabla de usuarios.

---

## 5. Pendiente / Siguiente Paso
* **Documentación en 4 informes** del desarrollo del sistema:
  1. **Parte 1:** Diseño, Arquitectura (3 Capas / `Router -> Controller -> Service`) y Base de Datos en Supabase.
  2. **Parte 2:** Desarrollo del Backend / API REST en Node.js + Express.
  3. **Parte 3:** Desarrollo del Frontend en React + Vite + Tailwind CSS.
  4. **Parte 4:** Pruebas integrales, despliegue en la nube (Render + Vercel) y mejoras implementadas.
