import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const ROLE_LABELS = {
  admin: 'Administrador',
  technician: 'Técnico',
  user: 'Usuario'
};

export default function Navbar() {
  const { profile, signOut } = useAuth();
  const location = useLocation();

  if (!profile) return null;

  const linkClass = (path) =>
    `px-3 py-1.5 rounded-md text-sm font-medium transition ${
      location.pathname === path
        ? 'bg-indigo-600 text-white'
        : 'text-slate-600 hover:bg-slate-100'
    }`;

  return (
    <header className="bg-white border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link to="/" className="text-lg font-bold text-indigo-700">
            Soporte Tickets
          </Link>
          <nav className="flex items-center gap-2">
            <Link to="/" className={linkClass('/')}>
              Tickets
            </Link>
            <Link to="/tickets/new" className={linkClass('/tickets/new')}>
              Nuevo Ticket
            </Link>
            {profile.role === 'admin' && (
              <Link to="/admin/users" className={linkClass('/admin/users')}>
                Usuarios y Categorías
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right text-xs sm:text-sm">
            <p className="font-semibold text-slate-800">{profile.full_name}</p>
            <p className="text-slate-500">
              {ROLE_LABELS[profile.role] || profile.role}
              {profile.role === 'user' && profile.categories?.name && (
                <>
                  {' '}·{' '}
                  <span className="font-medium text-indigo-600">
                    {profile.categories.name}
                  </span>
                </>
              )}
            </p>
          </div>
          <button
            onClick={signOut}
            className="px-3 py-1.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition"
          >
            Salir
          </button>
        </div>
      </div>
    </header>
  );
}
