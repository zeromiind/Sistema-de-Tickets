import { useEffect, useMemo, useState } from 'react';
import { Archive, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';
import TicketList from '../components/TicketList.jsx';

export default function History() {
  const { profile } = useAuth();
  const [closedTickets, setClosedTickets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [technicians, setTechnicians] = useState([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [techFilter, setTechFilter] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    api
      .getTickets({ status: 'closed' })
      .then(setClosedTickets)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (profile?.role === 'admin') {
      api.getCategories().then(setCategories).catch(() => {});
      api.getTechnicians().then(setTechnicians).catch(() => {});
    }
  }, [profile?.role]);

  const filteredTickets = useMemo(() => {
    return closedTickets.filter((t) => {
      if (categoryFilter && String(t.category_id) !== categoryFilter) return false;
      if (techFilter && t.assigned_to !== techFilter) return false;
      if (searchQuery.trim()) {
        const term = searchQuery.trim().toLowerCase();
        const match =
          String(t.id).includes(term) ||
          t.title.toLowerCase().includes(term) ||
          t.description.toLowerCase().includes(term) ||
          (t.solution && t.solution.toLowerCase().includes(term));
        if (!match) return false;
      }
      return true;
    });
  }, [closedTickets, categoryFilter, techFilter, searchQuery]);

  const subtitleByRole = {
    admin: 'Todos los tickets cerrados y resueltos del sistema.',
    technician: 'Tickets cerrados que fueron asignados a tu cuenta.',
    user: 'Historial de tus tickets cerrados y sus soluciones.'
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <Archive className="w-6 h-6 text-violet-600" />
            Historial de Tickets
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {subtitleByRole[profile.role] || 'Tickets cerrados'}
          </p>
        </div>

        <span className="px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
          {filteredTickets.length} {filteredTickets.length === 1 ? 'ticket cerrado' : 'tickets cerrados'}
        </span>
      </div>

      {/* Buscador y filtros */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-[220px] relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por #ID, título, descripción o solución..."
            className="w-full border border-slate-300 rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
          />
        </div>

        {profile.role === 'admin' && (
          <>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-violet-500"
            >
              <option value="">Todas las áreas</option>
              {categories.map((cat) => (
                <option key={cat.id} value={String(cat.id)}>
                  {cat.name}
                </option>
              ))}
            </select>

            <select
              value={techFilter}
              onChange={(e) => setTechFilter(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-violet-500"
            >
              <option value="">Todos los técnicos</option>
              {technicians.map((tech) => (
                <option key={tech.id} value={tech.id}>
                  {tech.full_name}
                </option>
              ))}
            </select>
          </>
        )}
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-md">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-slate-500 text-sm">
          Cargando historial...
        </div>
      ) : (
        <TicketList tickets={filteredTickets} role={profile.role} />
      )}
    </div>
  );
}
