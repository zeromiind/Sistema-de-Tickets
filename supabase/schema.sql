-- ============================================================================
-- PARTE 1: Esquema de Base de Datos - Sistema de Tickets de Soporte
-- Motor: PostgreSQL (Supabase)
-- ============================================================================

-- 1. Tipos ENUM para integridad de roles y estados
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('user', 'technician', 'admin');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE ticket_status AS ENUM ('open', 'in_progress', 'closed');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE ticket_priority AS ENUM ('low', 'medium', 'high', 'urgent');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 2. Tabla de Categorías (Áreas de trabajo)
CREATE TABLE IF NOT EXISTS public.categories (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Categorías iniciales
INSERT INTO public.categories (name) VALUES
    ('Odontología 1'),
    ('Odontología 2'),
    ('Laboratorio 1'),
    ('Ventanilla 1'),
    ('Emergencias 1'),
    ('Emergencias 2'),
    ('Boletería 1')
ON CONFLICT (name) DO NOTHING;

-- 3. Tabla de Perfiles (vinculada a auth.users de Supabase)
-- Nota: Solo el Admin crea cuentas mediante la API de Node.js (sin auto-registro).
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    role user_role NOT NULL DEFAULT 'user',
    category_id INTEGER REFERENCES public.categories(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_user_requires_category CHECK (role <> 'user' OR category_id IS NOT NULL)
);

-- 4. Tabla de Tickets
CREATE TABLE IF NOT EXISTS public.tickets (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category_id INTEGER REFERENCES public.categories(id) ON DELETE RESTRICT,
    status ticket_status NOT NULL DEFAULT 'open',
    priority ticket_priority,
    image_url TEXT,
    created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
    assigned_to UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    solution TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    closed_at TIMESTAMPTZ
);

-- Índices para acelerar consultas por rol y filtros frecuentes
CREATE INDEX IF NOT EXISTS idx_tickets_created_by ON public.tickets(created_by);
CREATE INDEX IF NOT EXISTS idx_tickets_assigned_to ON public.tickets(assigned_to);
CREATE INDEX IF NOT EXISTS idx_tickets_status ON public.tickets(status);
CREATE INDEX IF NOT EXISTS idx_tickets_category_id ON public.tickets(category_id);

-- 5. Trigger: actualizar updated_at y cerrar automáticamente al registrar solución
CREATE OR REPLACE FUNCTION public.handle_ticket_updates()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at := NOW();

    -- Regla de negocio: si se registra una solución no vacía, el ticket se cierra automáticamente
    IF NEW.solution IS NOT NULL AND BTRIM(NEW.solution) <> '' THEN
        NEW.status := 'closed';
        IF NEW.closed_at IS NULL THEN
            NEW.closed_at := NOW();
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_tickets_before_update ON public.tickets;
CREATE TRIGGER trg_tickets_before_update
    BEFORE UPDATE ON public.tickets
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_ticket_updates();

-- 6. Seguridad: habilitar RLS en todas las tablas
-- El backend en Node.js opera con la SERVICE_ROLE_KEY (que omite RLS),
-- bloqueando el acceso directo no autorizado desde el cliente.
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;
