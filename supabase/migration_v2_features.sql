-- ============================================================================
-- Migración v2: Prioridad de tickets, adjuntos de imagen y bucket de Storage
-- Ejecutar una sola vez en Supabase SQL Editor.
-- ============================================================================

DO $$ BEGIN
    CREATE TYPE ticket_priority AS ENUM ('low', 'medium', 'high', 'urgent');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

ALTER TABLE public.tickets
    ADD COLUMN IF NOT EXISTS priority ticket_priority,
    ADD COLUMN IF NOT EXISTS image_url TEXT;

CREATE INDEX IF NOT EXISTS idx_tickets_priority ON public.tickets(priority);

-- Crear bucket público para capturas/imágenes de tickets
INSERT INTO storage.buckets (id, name, public)
VALUES ('ticket-attachments', 'ticket-attachments', true)
ON CONFLICT (id) DO NOTHING;
