import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Ticket,
  PlusCircle,
  Users,
  LogOut,
  Menu,
  X,
  Headset
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const ROLE_LABELS = {
  admin: 'Administrador',
  technician: 'Técnico',
  user: 'Usuario'
};

export default function Sidebar() {
  const { profile, signOut } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!profile) return null;

  const navItems = [
    { to: '/', label: 'Tickets', icon: Ticket },
    { to: '/tickets/new', label: 'Nuevo Ticket', icon: PlusCircle },
    ...(profile.role === 'admin'
      ? [{ to: '/admin/users', label: 'Usuarios y Áreas', icon: Users }]
      : [])
  ];

  const initials = profile.full_name
    .split(' ')
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() || '')
    .join('');

  const sidebarContent = (
    <div className="flex flex-col h-full bg-slate-900 text-slate-200 w-64">
      {/* Logo / Marca */}
      <div className="flex items-center justify-between px-5 py-5 border-b border-slate-800">
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5"
        >
          <div className="p-2 rounded-lg bg-teal-600 text-white shadow-sm">
            <Headset className="w-5 h-5" />
          </div>
          <div>
            <span className="block text-sm font-bold text-white tracking-tight">
              Soporte Tickets
            </span>
            <span className="block text-[11px] text-slate-400">
              Mesa de Ayuda
            </span>
          </div>
        </Link>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1 text-slate-400 hover:text-white"
          aria-label="Cerrar menú"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navegación */}
      <nav className="flex-1 px-3 py-5 space-y-1.5">
        <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Menú principal
        </p>
        {navItems.map(({ to, label, icon: Icon }) => {
          const active = location.pathname === to;
          return (
            <Link
              key={to}
              to={to}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                active
                  ? 'bg-teal-600 text-white shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Perfil y Salir */}
      <div className="p-4 border-t border-slate-800 bg-slate-950/40">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-9 h-9 rounded-full bg-teal-600/20 border border-teal-500/40 text-teal-300 flex items-center justify-center text-xs font-bold shrink-0">
            {initials || 'US'}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate">
              {profile.full_name}
            </p>
            <p className="text-xs text-slate-400 truncate">
              {ROLE_LABELS[profile.role] || profile.role}
              {profile.role === 'user' && profile.categories?.name
                ? ` · ${profile.categories.name}`
                : ''}
            </p>
          </div>
        </div>

        <button
          onClick={signOut}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 hover:text-white rounded-lg transition"
        >
          <LogOut className="w-3.5 h-3.5" />
          Cerrar sesión
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Barra móvil superior */}
      <div className="lg:hidden sticky top-0 z-30 flex items-center justify-between bg-slate-900 text-white px-4 py-3 border-b border-slate-800">
        <Link to="/" className="flex items-center gap-2">
          <div className="p-1.5 rounded-md bg-teal-600">
            <Headset className="w-4 h-4" />
          </div>
          <span className="text-sm font-bold">Soporte Tickets</span>
        </Link>
        <button
          onClick={() => setMobileOpen(true)}
          className="p-1.5 rounded-md text-slate-300 hover:bg-slate-800"
          aria-label="Abrir menú"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>

      {/* Sidebar fijo en escritorio */}
      <aside className="hidden lg:block shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Drawer móvil */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
