import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';
import TicketList from '../components/TicketList.jsx';
import AssignModal from '../components/AssignModal.jsx';
import SolutionModal from '../components/SolutionModal.jsx';

function StatCard({ label, value, subtitle, accentClasses, iconBg, icon }) {
  return (
    <div
      className={`relative overflow-hidden rounded-xl bg-white p-5 border border-slate-200/80 shadow-sm hover:shadow-md transition-all ${accentClasses}`}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {label}
          </p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
          <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
        </div>
        <div className={`p-3 rounded-xl ${iconBg}`}>{icon}</div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { profile } = useAuth();
  const [allTickets, setAllTickets] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [categories, setCategories] = useState([]);

  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [techFilter, setTechFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [assigningTicket, setAssigningTicket] = useState(null);
  const [solvingTicket, setSolvingTicket] = useState(null);

  async function fetchTickets() {
    setLoading(true);
    setError('');
    try {
      const data = await api.getTickets();
      setAllTickets(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchTickets();
  }, []);

  useEffect(() => {
    if (profile?.role === 'admin') {
      api.getTechnicians().then(setTechnicians).catch(() => {});
      api.getCategories().then(setCategories).catch(() => {});
    }
  }, [profile?.role]);

  const stats = useMemo(() => {
    return {
      open: allTickets.filter((t) => t.status === 'open').length,
      inProgress: allTickets.filter((t) => t.status === 'in_progress').length,
      closed: allTickets.filter((t) => t.status === 'closed').length,
      unassigned: allTickets.filter((t) => !t.assigned_to && t.status !== 'closed').length
    };
  }, [allTickets]);

  const filteredTickets = useMemo(() => {
    return allTickets.filter((t) => {
      if (statusFilter && t.status !== statusFilter) return false;
      if (categoryFilter && String(t.category_id) !== categoryFilter) return false;
      if (techFilter === 'unassigned' && t.assigned_to) return false;
      if (techFilter && techFilter !== 'unassigned' && t.assigned_to !== techFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const term = searchQuery.trim().toLowerCase();
        const match =
          String(t.id).includes(term) ||
          t.title.toLowerCase().includes(term) ||
          t.description.toLowerCase().includes(term);
        if (!match) return false;
      }
      return true;
    });
  }, [allTickets, statusFilter, categoryFilter, techFilter, searchQuery]);

  async function handleAssign(ticketId, technicianId, priority) {
    const updated = await api.assignTechnician(ticketId, technicianId, priority);
    setAllTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
  }

  async function handleChangeStatus(ticketId, newStatus) {
    try {
      const updated = await api.updateTicketStatus(ticketId, newStatus);
      setAllTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSaveSolution(ticketId, solution) {
    const updated = await api.registerSolution(ticketId, solution);
    setAllTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
  }

  const titleByRole = {
    admin: 'Panel de Tickets',
    technician: 'Mis Tickets Asignados',
    user: 'Mis Tickets Creados'
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {titleByRole[profile.role] || 'Tickets'}
          </h1>
          {profile.role === 'user' && profile.categories?.name && (
            <p className="text-sm text-slate-500">
              Área actual: {profile.categories.name}
            </p>
          )}
        </div>

        <Link
          to="/tickets/new"
          className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg shadow-sm transition"
        >
          + Nuevo Ticket
        </Link>
      </div>

      {/* Tarjetas de resumen */}
      <div
        className={`grid grid-cols-1 sm:grid-cols-2 ${
          profile.role === 'admin' ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
        } gap-4`}
      >
        <StatCard
          label="Abiertos"
          value={stats.open}
          subtitle="Pendientes de atención"
          accentClasses="border-t-4 border-t-amber-400"
          iconBg="bg-amber-50 text-amber-600"
          icon={
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
        />

        <StatCard
          label="En Progreso"
          value={stats.inProgress}
          subtitle="En revisión técnica"
          accentClasses="border-t-4 border-t-blue-500"
          iconBg="bg-blue-50 text-blue-600"
          icon={
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          }
        />

        <StatCard
          label="Cerrados"
          value={stats.closed}
          subtitle="Resueltos con solución"
          accentClasses="border-t-4 border-t-emerald-500"
          iconBg="bg-emerald-50 text-emerald-600"
          icon={
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
        />

        {profile.role === 'admin' && (
          <StatCard
            label="Sin Asignar"
            value={stats.unassigned}
            subtitle="Esperando técnico"
            accentClasses="border-t-4 border-t-rose-500"
            iconBg="bg-rose-50 text-rose-600"
            icon={
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
              </svg>
            }
          />
        )}
      </div>

      {/* Barra de búsqueda y filtros */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-[200px]">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por #ID, título o descripción..."
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">Todos los estados</option>
          <option value="open">Abiertos</option>
          <option value="in_progress">En Progreso</option>
          <option value="closed">Cerrados</option>
        </select>

        {profile.role === 'admin' && (
          <>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">Todos los técnicos</option>
              <option value="unassigned">Sin asignar</option>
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
          Cargando tickets...
        </div>
      ) : (
        <TicketList
          tickets={filteredTickets}
          role={profile.role}
          onOpenAssign={setAssigningTicket}
          onChangeStatus={handleChangeStatus}
          onOpenSolution={setSolvingTicket}
        />
      )}

      <AssignModal
        ticket={assigningTicket}
        technicians={technicians}
        onClose={() => setAssigningTicket(null)}
        onSave={handleAssign}
      />

      <SolutionModal
        ticket={solvingTicket}
        onClose={() => setSolvingTicket(null)}
        onSave={handleSaveSolution}
      />
    </div>
  );
}
