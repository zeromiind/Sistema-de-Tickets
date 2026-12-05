-- ============================================================================
-- PARTE 4: Crear el primer perfil de Administrador (ejecutar una sola vez)
-- ============================================================================
-- Paso previo en Supabase Dashboard:
--   1. Ve a Authentication -> Users -> Add user -> Create new user
--   2. Ingresa el correo y contraseña del primer Administrador.
--   3. Reemplaza 'admin@empresa.com' y 'Administrador General' abajo y ejecuta.
-- ============================================================================

INSERT INTO public.profiles (id, full_name, email, role, category_id)
SELECT
    u.id,
    'Administrador General',
    u.email,
    'admin'::user_role,
    (SELECT id FROM public.categories ORDER BY id ASC LIMIT 1)
FROM auth.users u
WHERE u.email = 'admin@empresa.com'
ON CONFLICT (id) DO NOTHING;
