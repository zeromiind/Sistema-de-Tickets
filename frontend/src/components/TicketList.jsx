const STATUS_STYLES = {
  open: { label: 'Abierto', classes: 'bg-amber-100 text-amber-800' },
  in_progress: { label: 'En Progreso', classes: 'bg-blue-100 text-blue-800' },
  closed: { label: 'Cerrado', classes: 'bg-emerald-100 text-emerald-800' }
};

export default function TicketList({
  tickets,
  role,
  onOpenAssign,
  onChangeStatus,
  onOpenSolution
}) {
  if (tickets.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-slate-500">
        No hay tickets para mostrar en esta vista.
      </div>
    );
  }

  const canManageStatus = role === 'admin' || role === 'technician';

  return (
    <div className="space-y-4">
      {tickets.map((ticket) => {
        const badge = STATUS_STYLES[ticket.status] || STATUS_STYLES.open;
        const isClosed = ticket.status === 'closed';

        return (
          <div
            key={ticket.id}
            className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="text-xs font-mono text-slate-400">
                    #{ticket.id}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${badge.classes}`}
                  >
                    {badge.label}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                    {ticket.category?.name || 'Sin categoría'}
                  </span>
                </div>
                <h3 className="text-base font-semibold text-slate-900">
                  {ticket.title}
                </h3>
              </div>

              <div className="text-xs text-slate-500 text-right">
                <p>
                  Creado por:{' '}
                  <span className="font-medium text-slate-700">
                    {ticket.creator?.full_name || 'N/A'}
                  </span>
                </p>
                <p>
                  Técnico:{' '}
                  <span className="font-medium text-slate-700">
                    {ticket.technician?.full_name || 'Sin asignar'}
                  </span>
                </p>
              </div>
            </div>

            <p className="mt-3 text-sm text-slate-700 whitespace-pre-line">
              {ticket.description}
            </p>

            {ticket.solution && (
              <div className="mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded-md">
                <p className="text-xs font-semibold text-emerald-800 uppercase tracking-wide">
                  Solución registrada
                </p>
                <p className="mt-1 text-sm text-emerald-900 whitespace-pre-line">
                  {ticket.solution}
                </p>
              </div>
            )}

            {!isClosed && (role === 'admin' || canManageStatus) && (
              <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-3">
                {role === 'admin' && (
                  <button
                    onClick={() => onOpenAssign(ticket)}
                    className="px-3 py-1.5 text-xs font-medium bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-md transition"
                  >
                    {ticket.assigned_to ? 'Reasignar Técnico' : 'Asignar Técnico'}
                  </button>
                )}

                {canManageStatus && (
                  <>
                    <select
                      value={ticket.status}
                      onChange={(e) => onChangeStatus(ticket.id, e.target.value)}
                      className="text-xs border border-slate-300 rounded-md px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="open">Estado: Abierto</option>
                      <option value="in_progress">Estado: En Progreso</option>
                    </select>

                    <button
                      onClick={() => onOpenSolution(ticket)}
                      className="px-3 py-1.5 text-xs font-medium bg-emerald-600 text-white hover:bg-emerald-700 rounded-md transition"
                    >
                      Registrar Solución y Cerrar
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
