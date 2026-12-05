import { supabaseAdmin } from '../config/supabase.js';
import { AppError } from '../utils/errors.js';

/**
 * Lista todas las categorías ordenadas alfabéticamente.
 */
export async function listCategories() {
  const { data, error } = await supabaseAdmin
    .from('categories')
    .select('id, name, created_at')
    .order('name', { ascending: true });

  if (error) throw new AppError(error.message, 500);
  return data;
}

/**
 * Crea una nueva categoría de área de trabajo.
 */
export async function createCategory(name) {
  const cleanName = typeof name === 'string' ? name.trim() : '';
  if (!cleanName) {
    throw new AppError('El nombre de la categoría es obligatorio.', 400);
  }

  const { data, error } = await supabaseAdmin
    .from('categories')
    .insert({ name: cleanName })
    .select('id, name, created_at')
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new AppError('Ya existe una categoría con ese nombre.', 409);
    }
    throw new AppError(error.message, 500);
  }

  return data;
}
