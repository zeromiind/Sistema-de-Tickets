import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  Clock,
  Download,
  FileSpreadsheet,
  FileText,
  Ticket as TicketIcon
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { api } from '../services/api.js';

const STATUS_COLORS = {
  open: '#f59e0b',
  in_progress: '#3b82f6',
  closed: '#10b981'
};

const STATUS_LABELS = {
  open: 'Abiertos',
  in_progress: 'En Progreso',
  closed: 'Cerrados'
};

const PRIORITY_COLORS = {
  low: '#94a3b8',
  medium: '#0ea5e9',
  high: '#f97316',
  urgent: '#e11d48',
  none: '#cbd5e1'
};

const PRIORITY_LABELS = {
  low: 'Baja',
  medium: 'Media',
  high: 'Alta',
  urgent: 'Urgente',
  none: 'Sin asignar'
};

function formatDuration(hours) {
  if (hours === null || Number.isNaN(hours)) return '—';
  if (hours < 1) return `${Math.round(hours * 60)} min`;
  if (hours < 24) return `${hours.toFixed(1)} h`;
  return `${(hours / 24).toFixed(1)} días`;
}

function escapeCsv(value) {
  const str = String(value ?? '').replace(/"/g, '""');
  return `"${str}"`;
}

export default function AdminReports() {
  const [tickets, setTickets] = useState([]);
  const [range, setRange] = useState('30d');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exportOpen, setExportOpen] = useState(false);
  const exportMenuRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target)) {
        setExportOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setLoading(true);
    api
      .getTickets()
      .then(setTickets)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const scopedTickets = useMemo(() => {
    if (range === 'all') return tickets;
    const days = range === '7d' ? 7 : 30;
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
    return tickets.filter((t) => new Date(t.created_at).getTime() >= cutoff);
  }, [tickets, range]);

  const kpis = useMemo(() => {
    const total = scopedTickets.length;
    const closed = scopedTickets.filter((t) => t.status === 'closed');
    const resolutionRate = total ? Math.round((closed.length / total) * 100) : 0;

    const durationsHours = closed
      .filter((t) => t.closed_at && t.created_at)
      .map(
        (t) =>
          (new Date(t.closed_at).getTime() - new Date(t.created_at).getTime()) /
          (1000 * 60 * 60)
      );

    const avgHours = durationsHours.length
      ? durationsHours.reduce((a, b) => a + b, 0) / durationsHours.length
      : null;

    const criticalActive = scopedTickets.filter(
      (t) =>
        t.status !== 'closed' &&
        (t.priority === 'high' || t.priority === 'urgent')
    ).length;

    return {
      total,
      resolutionRate,
      avgResolution: formatDuration(avgHours),
      criticalActive
    };
  }, [scopedTickets]);

  // 1. Tendencia por día (creados vs cerrados)
  const trendData = useMemo(() => {
    const map = {};
    scopedTickets.forEach((t) => {
      const createdDay = new Date(t.created_at).toISOString().slice(0, 10);
      if (!map[createdDay]) {
        map[createdDay] = { date: createdDay, creados: 0, cerrados: 0 };
      }
      map[createdDay].creados += 1;

      if (t.closed_at) {
        const closedDay = new Date(t.closed_at).toISOString().slice(0, 10);
        if (!map[closedDay]) {
          map[closedDay] = { date: closedDay, creados: 0, cerrados: 0 };
        }
        map[closedDay].cerrados += 1;
      }
    });

    return Object.values(map)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((item) => ({
        ...item,
        label: new Date(`${item.date}T12:00:00`).toLocaleDateString('es-ES', {
          day: '2-digit',
          month: 'short'
        })
      }));
  }, [scopedTickets]);

  // 2. Volumen por Área
  const areaData = useMemo(() => {
    const map = {};
    scopedTickets.forEach((t) => {
      const name = t.category?.name || 'Global';
      map[name] = (map[name] || 0) + 1;
    });
    return Object.entries(map)
      .map(([name, total]) => ({ name, total }))
      .sort((a, b) => b.total - a.total);
  }, [scopedTickets]);

  // 3. Distribución por Estado y Prioridad
  const statusData = useMemo(() => {
    return ['open', 'in_progress', 'closed']
      .map((key) => ({
        key,
        name: STATUS_LABELS[key],
        value: scopedTickets.filter((t) => t.status === key).length,
        color: STATUS_COLORS[key]
      }))
      .filter((d) => d.value > 0);
  }, [scopedTickets]);

  const priorityData = useMemo(() => {
    const keys = ['urgent', 'high', 'medium', 'low', 'none'];
    return keys
      .map((key) => ({
        key,
        name: PRIORITY_LABELS[key],
        value: scopedTickets.filter((t) => (t.priority || 'none') === key).length,
        color: PRIORITY_COLORS[key]
      }))
      .filter((d) => d.value > 0);
  }, [scopedTickets]);

  // 4. Rendimiento por Técnico
  const techData = useMemo(() => {
    const map = {};
    scopedTickets.forEach((t) => {
      const name = t.technician?.full_name || 'Sin asignar';
      if (!map[name]) {
        map[name] = { name, cerrados: 0, activos: 0, hoursSum: 0, closedWithTime: 0 };
      }
      if (t.status === 'closed') {
        map[name].cerrados += 1;
        if (t.closed_at && t.created_at) {
          const hrs =
            (new Date(t.closed_at).getTime() - new Date(t.created_at).getTime()) /
            (1000 * 60 * 60);
          map[name].hoursSum += hrs;
          map[name].closedWithTime += 1;
        }
      } else {
        map[name].activos += 1;
      }
    });

    return Object.values(map)
      .map((item) => ({
        ...item,
        avgLabel: item.closedWithTime
          ? formatDuration(item.hoursSum / item.closedWithTime)
          : '—'
      }))
      .sort((a, b) => b.cerrados + b.activos - (a.cerrados + a.activos));
  }, [scopedTickets]);

  function handleExportCsv() {
    const headers = [
      'ID',
      'Título',
      'Descripción',
      'Área',
      'Estado',
      'Prioridad',
      'Solicitante',
      'Técnico',
      'Fecha Creación',
      'Fecha Cierre',
      'Solución'
    ];

    const rows = scopedTickets.map((t) =>
      [
        t.id,
        t.title,
        t.description,
        t.category?.name || 'Global',
        STATUS_LABELS[t.status] || t.status,
        PRIORITY_LABELS[t.priority || 'none'],
        t.creator?.full_name || '',
        t.technician?.full_name || 'Sin asignar',
        new Date(t.created_at).toLocaleString('es-ES'),
        t.closed_at ? new Date(t.closed_at).toLocaleString('es-ES') : '',
        t.solution || ''
      ]
        .map(escapeCsv)
        .join(',')
    );

    const csv = '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `reporte-tickets-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setExportOpen(false);
  }

  function handleExportPdf() {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
    const rangeLabel =
      range === '7d' ? 'Últimos 7 días' : range === '30d' ? 'Últimos 30 días' : 'Todo el historial';

    // Encabezado ejecutivo
    doc.setFillColor(23, 23, 23);
    doc.rect(0, 0, doc.internal.pageSize.getWidth(), 64, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.text('Reporte Ejecutivo — Sistema de Tickets de Soporte', 40, 30);
    doc.setFontSize(10);
    doc.setTextColor(212, 212, 216);
    doc.text(
      `Período: ${rangeLabel}   |   Generado: ${new Date().toLocaleString('es-ES')}`,
      40,
      48
    );

    // Tabla 1: Resumen KPI
    autoTable(doc, {
      startY: 82,
      head: [['Total Tickets', 'Tasa de Resolución', 'Tiempo Promedio de Cierre', 'Críticos Activos']],
      body: [[
        String(kpis.total),
        `${kpis.resolutionRate}%`,
        kpis.avgResolution,
        String(kpis.criticalActive)
      ]],
      headStyles: { fillColor: [124, 58, 237] },
      styles: { fontSize: 10, halign: 'center' }
    });

    // Tabla 2: Volumen por Área
    if (areaData.length > 0) {
      autoTable(doc, {
        startY: doc.lastAutoTable.finalY + 18,
        head: [['Área / Categoría', 'Total de Tickets']],
        body: areaData.map((a) => [a.name, String(a.total)]),
        headStyles: { fillColor: [39, 39, 42] },
        styles: { fontSize: 9 },
        tableWidth: 340
      });
    }

    // Tabla 3: Rendimiento por Técnico
    if (techData.length > 0) {
      autoTable(doc, {
        startY: doc.lastAutoTable.finalY + 18,
        head: [['Técnico', 'Activos', 'Cerrados', 'Tiempo Promedio de Cierre']],
        body: techData.map((t) => [t.name, String(t.activos), String(t.cerrados), t.avgLabel]),
        headStyles: { fillColor: [39, 39, 42] },
        styles: { fontSize: 9 }
      });
    }

    // Tabla 4: Detalle de Tickets
    autoTable(doc, {
      startY: doc.lastAutoTable.finalY + 18,
      head: [['#ID', 'Título', 'Área', 'Estado', 'Prioridad', 'Técnico', 'Creación', 'Cierre']],
      body: scopedTickets.map((t) => [
        `#${t.id}`,
        t.title,
        t.category?.name || 'Global',
        STATUS_LABELS[t.status] || t.status,
        PRIORITY_LABELS[t.priority || 'none'],
        t.technician?.full_name || 'Sin asignar',
        new Date(t.created_at).toLocaleDateString('es-ES'),
        t.closed_at ? new Date(t.closed_at).toLocaleDateString('es-ES') : '—'
      ]),
      headStyles: { fillColor: [124, 58, 237] },
      styles: { fontSize: 8 }
    });

    doc.save(`reporte-tickets-${new Date().toISOString().slice(0, 10)}.pdf`);
    setExportOpen(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <BarChart3 className="w-6 h-6 text-violet-600" />
            Reportes y Estadísticas
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Métricas de atención, rendimiento técnico y volumen por área.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={range}
            onChange={(e) => setRange(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-violet-500"
          >
            <option value="7d">Últimos 7 días</option>
            <option value="30d">Últimos 30 días</option>
            <option value="all">Todo el historial</option>
          </select>

          <div className="relative" ref={exportMenuRef}>
            <button
              type="button"
              onClick={() => setExportOpen((prev) => !prev)}
              disabled={scopedTickets.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold rounded-lg shadow-sm transition disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              Exportar
              <ChevronDown className="w-4 h-4" />
            </button>

            {exportOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-30">
                <button
                  type="button"
                  onClick={handleExportPdf}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 text-left text-sm text-slate-700 hover:bg-violet-50 hover:text-violet-700 transition"
                >
                  <FileText className="w-4 h-4 text-violet-600 shrink-0" />
                  <div>
                    <p className="font-medium">Descargar PDF</p>
                    <p className="text-[11px] text-slate-400">Tablas para jefatura</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 text-left text-sm text-slate-700 hover:bg-violet-50 hover:text-violet-700 transition"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />
                  <div>
                    <p className="font-medium">Descargar CSV</p>
                    <p className="text-[11px] text-slate-400">Hoja de cálculo Excel</p>
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-md">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-slate-500 text-sm">
          Generando estadísticas...
        </div>
      ) : (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl p-5 border border-slate-200 border-t-4 border-t-violet-600 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">
                    Total Tickets
                  </p>
                  <p className="mt-2 text-3xl font-bold text-slate-900">
                    {kpis.total}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-violet-50 text-violet-600">
                  <TicketIcon className="w-6 h-6" />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl p-5 border border-slate-200 border-t-4 border-t-emerald-500 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">
                    Tasa de Resolución
                  </p>
                  <p className="mt-2 text-3xl font-bold text-slate-900">
                    {kpis.resolutionRate}%
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50 text-emerald-600">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl p-5 border border-slate-200 border-t-4 border-t-sky-500 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">
                    Tiempo Promedio
                  </p>
                  <p className="mt-2 text-3xl font-bold text-slate-900">
                    {kpis.avgResolution}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-sky-50 text-sky-600">
                  <Clock className="w-6 h-6" />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl p-5 border border-slate-200 border-t-4 border-t-rose-500 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">
                    Críticos Activos
                  </p>
                  <p className="mt-2 text-3xl font-bold text-slate-900">
                    {kpis.criticalActive}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-rose-50 text-rose-600">
                  <AlertTriangle className="w-6 h-6" />
                </div>
              </div>
            </div>
          </div>

          {/* Gráficos fila 1: Tendencia + Área */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
              <h2 className="text-sm font-semibold text-slate-800 mb-4">
                Tendencia: Creados vs. Cerrados
              </h2>
              {trendData.length === 0 ? (
                <p className="text-sm text-slate-400 py-16 text-center">
                  Sin datos en este período
                </p>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={trendData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Legend />
                      <Area
                        type="monotone"
                        dataKey="creados"
                        name="Creados"
                        stroke="#7c3aed"
                        fill="#ddd6fe"
                      />
                      <Area
                        type="monotone"
                        dataKey="cerrados"
                        name="Cerrados"
                        stroke="#10b981"
                        fill="#a7f3d0"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
              <h2 className="text-sm font-semibold text-slate-800 mb-4">
                Volumen de Tickets por Área
              </h2>
              {areaData.length === 0 ? (
                <p className="text-sm text-slate-400 py-16 text-center">
                  Sin datos en este período
                </p>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={areaData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar
                        dataKey="total"
                        name="Tickets"
                        fill="#7c3aed"
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* Gráficos fila 2: Donas Estado/Prioridad + Técnicos */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
              <h2 className="text-sm font-semibold text-slate-800 mb-4">
                Distribución por Estado
              </h2>
              {statusData.length === 0 ? (
                <p className="text-sm text-slate-400 py-16 text-center">Sin datos</p>
              ) : (
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={50}
                        outerRadius={80}
                        paddingAngle={3}
                      >
                        {statusData.map((entry) => (
                          <Cell key={entry.key} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
              <h2 className="text-sm font-semibold text-slate-800 mb-4">
                Distribución por Prioridad
              </h2>
              {priorityData.length === 0 ? (
                <p className="text-sm text-slate-400 py-16 text-center">Sin datos</p>
              ) : (
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={priorityData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={50}
                        outerRadius={80}
                        paddingAngle={3}
                      >
                        {priorityData.map((entry) => (
                          <Cell key={entry.key} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
              <h2 className="text-sm font-semibold text-slate-800 mb-4">
                Carga por Técnico
              </h2>
              {techData.length === 0 ? (
                <p className="text-sm text-slate-400 py-16 text-center">Sin datos</p>
              ) : (
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={techData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Legend />
                      <Bar
                        dataKey="cerrados"
                        name="Cerrados"
                        stackId="a"
                        fill="#10b981"
                      />
                      <Bar
                        dataKey="activos"
                        name="Activos"
                        stackId="a"
                        fill="#7c3aed"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* Tabla resumen por técnico */}
          {techData.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200">
                <h2 className="text-sm font-semibold text-slate-800">
                  Rendimiento por Técnico
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                    <tr>
                      <th className="px-6 py-3">Técnico</th>
                      <th className="px-6 py-3">Activos</th>
                      <th className="px-6 py-3">Cerrados</th>
                      <th className="px-6 py-3">Tiempo Promedio de Cierre</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {techData.map((t) => (
                      <tr key={t.name}>
                        <td className="px-6 py-3 font-medium text-slate-900">
                          {t.name}
                        </td>
                        <td className="px-6 py-3 text-violet-700 font-semibold">
                          {t.activos}
                        </td>
                        <td className="px-6 py-3 text-emerald-700 font-semibold">
                          {t.cerrados}
                        </td>
                        <td className="px-6 py-3 text-slate-600">{t.avgLabel}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
