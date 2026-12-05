import { supabaseAdmin } from '../config/supabase.js';

/**
 * Valida el token JWT enviado en Authorization: Bearer <token>
 * y adjunta el perfil completo del usuario en req.user.
 */
export async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Token de autenticación requerido.' });
    }

    const token = authHeader.split(' ')[1];
    const { data: authData, error: authError } = await supabaseAdmin.auth.getUser(token);

    if (authError || !authData?.user) {
      return res.status(401).json({ error: 'Token inválido o expirado.' });
    }

    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('id, full_name, email, role, category_id, categories(id, name)')
      .eq('id', authData.user.id)
      .single();

    if (profileError || !profile) {
      return res.status(403).json({ error: 'El usuario no tiene un perfil asignado.' });
    }

    req.user = profile;
    next();
  } catch (err) {
    next(err);
  }
}
