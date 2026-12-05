-- ============================================================================
-- Migración: permitir que Admin y Técnico no tengan área/categoría asignada
-- Ejecutar una sola vez en Supabase SQL Editor si ya habías creado las tablas.
-- ============================================================================

ALTER TABLE public.profiles
    ALTER COLUMN category_id DROP NOT NULL;

ALTER TABLE public.tickets
    ALTER COLUMN category_id DROP NOT NULL;

UPDATE public.profiles
SET category_id = NULL
WHERE role IN ('admin', 'technician');

ALTER TABLE public.profiles
    DROP CONSTRAINT IF EXISTS chk_user_requires_category;

ALTER TABLE public.profiles
    ADD CONSTRAINT chk_user_requires_category
    CHECK (role <> 'user' OR category_id IS NOT NULL);
