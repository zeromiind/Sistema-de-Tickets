# Sistema de Tickets de Soporte

Sistema de gestión de tickets de atención de soporte interno para una empresa, construido con una **Arquitectura Cliente-Servidor de 3 Capas** en la nube:

- **Capa de Presentación:** React + Vite + Tailwind CSS (desplegado en **Vercel**)
- **Capa de Lógica de Negocio:** Node.js + Express en JavaScript con patrón `Router -> Controller -> Service` (desplegado en **Render**)
- **Capa de Datos y Auth:** PostgreSQL + Supabase Auth (alojado en **Supabase**)

## Estructura del Repositorio

```text
tickets-sistema/
├── supabase/
│   └── schema.sql      # Esquema PostgreSQL, triggers y categorías iniciales
├── backend/            # API REST en Node.js + Express
└── frontend/           # Aplicación SPA en React + Vite
```

## Roles del Sistema

- **Administrador (`admin`):** Crea cuentas de usuario asignando rol y área/categoría, visualiza todos los tickets, asigna técnicos y crea nuevas categorías.
- **Técnico (`technician`):** Visualiza únicamente los tickets asignados a su cuenta, actualiza su estado y registra la solución (lo cual cierra el ticket automáticamente).
- **Usuario / Solicitante (`user`):** Crea tickets desde el formulario web (heredando automáticamente la categoría de su perfil) y consulta el estado de sus propios tickets.
