import { supabaseAdmin } from '../config/supabase.js';
import { AppError } from '../utils/errors.js';

const VALID_ROLES = ['user', 'technician', 'admin'];

/**
 * Lista todos los usuarios registrados con su rol y categoría.
 */
export async function listUsers() {
  const { data, error } = await supabaseAdmin
    .from('profiles')
    .select('id, full_name, email, role, category_id, categories(id, name), created_at')
    .order('created_at', { ascending: false });

  if (error) throw new AppError(error.message, 500);
  return data;
}

/**
 * Lista únicamente los usuarios con rol técnico para asignación de tickets.
 */
export async function listTechnicians() {
  const { data, error } = await supabaseAdmin
    .from('profiles')
    .select('id, full_name, email, category_id, categories(id, name)')
    .eq('role', 'technician')
    .order('full_name', { ascending: true });

  if (error) throw new AppError(error.message, 500);
  return data;
}

/**
 * Crea una cuenta de usuario en Supabase Auth y su perfil en PostgreSQL.
 * Solo el administrador puede ejecutar esta operación.
 */
export async function createUser({ full_name, email, password, role, category_id }) {
  const cleanName = typeof full_name === 'string' ? full_name.trim() : '';
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const requiresCategory = role === 'user';
  const parsedCategoryId = requiresCategory ? Number(category_id) : null;

  if (!cleanName || !cleanEmail || !password || !role) {
    throw new AppError('Nombre, correo, contraseña y rol son obligatorios.', 400);
  }

  if (password.length < 6) {
    throw new AppError('La contraseña debe tener al menos 6 caracteres.', 400);
  }

  if (!VALID_ROLES.includes(role)) {
    throw new AppError(`Rol inválido. Valores permitidos: ${VALID_ROLES.join(', ')}.`, 400);
  }

  if (requiresCategory) {
    if (!parsedCategoryId) {
      throw new AppError('La categoría es obligatoria para el rol Solicitante.', 400);
    }

    // Verificar que la categoría exista antes de crear el usuario en Auth
    const { data: category, error: catError } = await supabaseAdmin
      .from('categories')
      .select('id')
      .eq('id', parsedCategoryId)
      .single();

    if (catError || !category) {
      throw new AppError('La categoría seleccionada no existe.', 400);
    }
  }

  const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
    email: cleanEmail,
    password,
    email_confirm: true
  });

  if (authError) {
    const status = authError.message.toLowerCase().includes('already') ? 409 : 400;
    throw new AppError(authError.message, status);
  }

  const userId = authData.user.id;

  const { data: profile, error: profileError } = await supabaseAdmin
    .from('profiles')
    .insert({
      id: userId,
      full_name: cleanName,
      email: cleanEmail,
      role,
      category_id: parsedCategoryId
    })
    .select('id, full_name, email, role, category_id, categories(id, name), created_at')
    .single();

  if (profileError) {
    // Revertir creación en Auth si falla la inserción del perfil
    await supabaseAdmin.auth.admin.deleteUser(userId);
    throw new AppError(profileError.message, 500);
  }

  return profile;
}
