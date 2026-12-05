import { useState } from 'react';
import { Calendar, CheckCircle2, User, Wrench } from 'lucide-react';

const STATUS_STYLES = {
  open: { label: 'Abierto', classes: 'bg-amber-100 text-amber-800' },
  in_progress: { label: 'En Progreso', classes: 'bg-blue-100 text-blue-800' },
  closed: { label: 'Cerrado', classes: 'bg-emerald-100 text-emerald-800' }
};

const PRIORITY_STYLES = {
  low: { label: 'Prioridad: Baja', classes: 'bg-slate-100 text-slate-700' },
  medium: { label: 'Prioridad: Media', classes: 'bg-sky-100 text-sky-800' },
  high: { label: 'Prioridad: Alta', classes: 'bg-orange-100 text-orange-800' },
  urgent: { label: 'Prioridad: Urgente', classes: 'bg-rose-100 text-rose-800' }
};

function formatDate(isoString) {
  if (!isoString) return null;
  return new Date(isoString).toLocaleString('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export default function TicketList({
  tickets,
  role,
  onOpenAssign,
  onChangeStatus,
  onOpenSolution
}) {
  const [previewImage, setPreviewImage] = useState(null);

  if (tickets.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-slate-500">
        No hay tickets para mostrar con los filtros actuales.
      </div>
    );
  }

  const canManageStatus = role === 'admin' || role === 'technician';

  return (
    <>
      <div className="space-y-4">
        {tickets.map((ticket) => {
          const badge = STATUS_STYLES[ticket.status] || STATUS_STYLES.open;
          const priorityBadge = ticket.priority ? PRIORITY_STYLES[ticket.priority] : null;
          const isClosed = ticket.status === 'closed';

          return (
            <div
              key={ticket.id}
              className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <span className="text-xs font-mono text-slate-400">
                      #{ticket.id}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${badge.classes}`}
                    >
                      {badge.label}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                      {ticket.category?.name || 'Global'}
                    </span>
                    {priorityBadge && (
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${priorityBadge.classes}`}
                      >
                        {priorityBadge.label}
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">
                    {ticket.title}
                  </h3>
                </div>

                <div className="text-xs text-slate-500 text-right space-y-1">
                  <p className="inline-flex items-center justify-end gap-1 w-full">
                    <User className="w-3.5 h-3.5 text-slate-400" />
                    Creado por:{' '}
                    <span className="font-medium text-slate-700">
                      {ticket.creator?.full_name || 'N/A'}
                    </span>
                  </p>
                  <p className="inline-flex items-center justify-end gap-1 w-full">
                    <Wrench className="w-3.5 h-3.5 text-slate-400" />
                    Técnico:{' '}
                    <span className="font-medium text-slate-700">
                      {ticket.technician?.full_name || 'Sin asignar'}
                    </span>
                  </p>
                  <p className="inline-flex items-center justify-end gap-1 w-full">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    Creado: {formatDate(ticket.created_at)}
                  </p>
                  {ticket.closed_at && (
                    <p className="inline-flex items-center justify-end gap-1 w-full text-emerald-700 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Cerrado: {formatDate(ticket.closed_at)}
                    </p>
                  )}
                </div>
              </div>

              <p className="mt-3 text-sm text-slate-700 whitespace-pre-line">
                {ticket.description}
              </p>

              {ticket.image_url && (
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={() => setPreviewImage(ticket.image_url)}
                    className="group relative inline-block overflow-hidden rounded-lg border border-slate-200"
                  >
                    <img
                      src={ticket.image_url}
                      alt={`Adjunto ticket #${ticket.id}`}
                      className="h-28 w-auto object-cover group-hover:opacity-90 transition"
                    />
                    <span className="block bg-slate-800/75 text-white text-[11px] px-2 py-0.5 text-center">
                      Ver imagen completa
                    </span>
                  </button>
                </div>
              )}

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
                      className="px-3 py-1.5 text-xs font-medium bg-violet-50 text-violet-700 hover:bg-violet-100 rounded-md transition"
                    >
                      {ticket.assigned_to ? 'Reasignar Técnico / Prioridad' : 'Asignar Técnico y Prioridad'}
                    </button>
                  )}

                  {canManageStatus && (
                    <>
                      <select
                        value={ticket.status}
                        onChange={(e) => onChangeStatus(ticket.id, e.target.value)}
                        className="text-xs border border-slate-300 rounded-md px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-violet-500"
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

      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 bg-slate-900/80 flex items-center justify-center p-4 z-50 cursor-pointer"
        >
          <div className="max-w-4xl max-h-[90vh] relative">
            <img
              src={previewImage}
              alt="Captura ampliada"
              className="max-h-[85vh] rounded-lg shadow-2xl object-contain"
            />
            <p className="text-center text-white/80 text-xs mt-2">
              Haz clic en cualquier parte para cerrar
            </p>
          </div>
        </div>
      )}
    </>
  );
}
