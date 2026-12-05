import { useEffect, useState } from 'react';
import { FolderPlus, UserPlus } from 'lucide-react';
import { api } from '../services/api.js';

const ROLE_NAMES = {
  user: 'Usuario',
  technician: 'Técnico',
  admin: 'Administrador'
};

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Formulario nuevo usuario
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('user');
  const [categoryId, setCategoryId] = useState('');
  const [creatingUser, setCreatingUser] = useState(false);

  // Formulario nueva categoría
  const [newCategoryName, setNewCategoryName] = useState('');
  const [creatingCategory, setCreatingCategory] = useState(false);

  async function loadData() {
    setLoading(true);
    try {
      const [usersData, categoriesData] = await Promise.all([
        api.getUsers(),
        api.getCategories()
      ]);
      setUsers(usersData);
      setCategories(categoriesData);
      if (categoriesData.length > 0 && !categoryId) {
        setCategoryId(String(categoriesData[0].id));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleCreateUser(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setCreatingUser(true);
    try {
      const created = await api.createUser({
        full_name: fullName,
        email,
        password,
        role,
        category_id: role === 'user' ? Number(categoryId) : null
      });
      setUsers((prev) => [created, ...prev]);
      setFullName('');
      setEmail('');
      setPassword('');
      setSuccess(`Cuenta creada para ${created.email}. Ya puedes compartir las credenciales.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setCreatingUser(false);
    }
  }

  async function handleCreateCategory(e) {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    setError('');
    setSuccess('');
    setCreatingCategory(true);
    try {
      const created = await api.createCategory(newCategoryName.trim());
      setCategories((prev) =>
        [...prev, created].sort((a, b) => a.name.localeCompare(b.name))
      );
      setNewCategoryName('');
      setSuccess(`Categoría "${created.name}" agregada.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setCreatingCategory(false);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Gestión de Usuarios y Categorías
        </h1>
        <p className="text-sm text-slate-500">
          Crea las credenciales de acceso y define el área de trabajo de cada usuario.
        </p>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-md">
          {error}
        </div>
      )}
      {success && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm rounded-md">
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Formulario crear usuario */}
        <form
          onSubmit={handleCreateUser}
          className="lg:col-span-2 bg-white border border-slate-200 rounded-lg p-6 shadow-sm space-y-4"
        >
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-violet-600" />
            Crear Nueva Cuenta
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Nombre completo
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Correo electrónico
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Contraseña inicial (mín. 6)
              </label>
              <input
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Rol
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm bg-white"
              >
                <option value="user">Usuario</option>
                <option value="technician">Técnico</option>
                <option value="admin">Administrador</option>
              </select>
            </div>

            {role === 'user' && (
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Área / Categoría de trabajo
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  required
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm bg-white"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={creatingUser}
              className="px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold rounded-lg shadow-sm disabled:opacity-50"
            >
              {creatingUser ? 'Creando...' : 'Crear Cuenta'}
            </button>
          </div>
        </form>

        {/* Formulario agregar categoría */}
        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <FolderPlus className="w-5 h-5 text-violet-600" />
            Nueva Categoría
          </h2>
          <form onSubmit={handleCreateCategory} className="space-y-3">
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="Ej. Farmacia 1"
              required
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={creatingCategory}
              className="w-full px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-sm font-medium rounded-md disabled:opacity-50"
            >
              {creatingCategory ? 'Agregando...' : 'Agregar Categoría'}
            </button>
          </form>

          <div className="pt-3 border-t border-slate-100">
            <p className="text-xs font-semibold text-slate-500 uppercase mb-2">
              Categorías actuales ({categories.length})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <span
                  key={cat.id}
                  className="px-2 py-1 text-xs bg-slate-100 text-slate-700 rounded"
                >
                  {cat.name}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Tabla de usuarios */}
      <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900">
            Cuentas Registradas ({users.length})
          </h2>
        </div>

        {loading ? (
          <div className="p-6 text-center text-sm text-slate-500">
            Cargando usuarios...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                <tr>
                  <th className="px-6 py-3">Nombre</th>
                  <th className="px-6 py-3">Correo</th>
                  <th className="px-6 py-3">Rol</th>
                  <th className="px-6 py-3">Área / Categoría</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-6 py-3 font-medium text-slate-900">
                      {u.full_name}
                    </td>
                    <td className="px-6 py-3 text-slate-600">{u.email}</td>
                    <td className="px-6 py-3">
                      <span className="px-2.5 py-0.5 text-xs rounded-full bg-violet-50 text-violet-700 font-medium">
                        {ROLE_NAMES[u.role] || u.role}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-slate-700">
                      {u.categories?.name || (
                        <span className="text-slate-500 font-medium">Global</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
