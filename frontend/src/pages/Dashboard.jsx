import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';
import TicketList from '../components/TicketList.jsx';
import AssignModal from '../components/AssignModal.jsx';
import SolutionModal from '../components/SolutionModal.jsx';

export default function Dashboard() {
  const { profile } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [assigningTicket, setAssigningTicket] = useState(null);
  const [solvingTicket, setSolvingTicket] = useState(null);

  async function fetchTickets(filter = statusFilter) {
    setLoading(true);
    setError('');
    try {
      const data = await api.getTickets(filter);
      setTickets(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchTickets(statusFilter);
  }, [statusFilter]);

  useEffect(() => {
    if (profile?.role === 'admin') {
      api.getTechnicians().then(setTechnicians).catch(() => {});
    }
  }, [profile?.role]);

  async function handleAssign(ticketId, technicianId) {
    const updated = await api.assignTechnician(ticketId, technicianId);
    setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
  }

  async function handleChangeStatus(ticketId, newStatus) {
    try {
      const updated = await api.updateTicketStatus(ticketId, newStatus);
      setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSaveSolution(ticketId, solution) {
    const updated = await api.registerSolution(ticketId, solution);
    setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
  }

  const titleByRole = {
    admin: 'Todos los Tickets',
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
          {profile.categories?.name && (
            <p className="text-sm text-slate-500">
              Área actual: {profile.categories.name}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-slate-300 rounded-md px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">Todos los estados</option>
            <option value="open">Abiertos</option>
            <option value="in_progress">En Progreso</option>
            <option value="closed">Cerrados</option>
          </select>

          <Link
            to="/tickets/new"
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-md transition"
          >
            + Nuevo Ticket
          </Link>
        </div>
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
          tickets={tickets}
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
