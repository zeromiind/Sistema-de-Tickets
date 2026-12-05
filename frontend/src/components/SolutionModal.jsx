import { useState } from 'react';

export default function SolutionModal({ ticket, onClose, onSave }) {
  const [solution, setSolution] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!ticket) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!solution.trim()) {
      setError('Debes describir la solución aplicada.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await onSave(ticket.id, solution.trim());
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-lg w-full p-6 shadow-xl">
        <h2 className="text-lg font-semibold text-slate-900">
          Registrar Solución — Ticket #{ticket.id}
        </h2>
        <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md px-3 py-2 mt-2">
          Al guardar la solución, este ticket se cerrará automáticamente.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div className="p-2.5 text-sm bg-red-50 text-red-700 rounded-md">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Descripción de la solución
            </label>
            <textarea
              rows={4}
              value={solution}
              onChange={(e) => setSolution(e.target.value)}
              placeholder="Detalla qué se realizó para resolver el inconveniente..."
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              required
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-md disabled:opacity-50"
            >
              {submitting ? 'Cerrando...' : 'Guardar y Cerrar Ticket'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
