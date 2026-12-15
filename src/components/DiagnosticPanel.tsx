import React, { useMemo, useState } from 'react';
import { ArrowDownRight, MapPin, Search, Users } from 'lucide-react';
import { ACTORS_MATRIX, PROBLEM_TREE_DATA } from '../data/santaFeOesteData';
import {
  CATEGORY_LABELS,
  CAUSE_LABELS,
  SEVERITY_LABELS,
  STATUS_LABELS,
  type CriticalPoint,
  type HydroCause,
  type PointStatus,
} from '../types/hydrology';

interface DiagnosticPanelProps {
  points: CriticalPoint[];
  activeCauseFilter: HydroCause | 'todos';
  canEditStatus: boolean;
  isUpdatingPointId: string | null;
  onSelectCauseFilter: (cause: HydroCause | 'todos') => void;
  onFocusPointOnMap: (pointId: string) => void;
  onUpdatePointStatus: (point: CriticalPoint, nextStatus: PointStatus) => void;
}

export const DiagnosticPanel: React.FC<DiagnosticPanelProps> = ({
  points,
  activeCauseFilter,
  canEditStatus,
  isUpdatingPointId,
  onSelectCauseFilter,
  onFocusPointOnMap,
  onUpdatePointStatus,
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  const visiblePoints = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return points.filter((p) => {
      if (activeCauseFilter !== 'todos' && p.cause !== activeCauseFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.neighborhood.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });
  }, [points, activeCauseFilter, searchTerm]);

  return (
    <div className="space-y-10">
      {/* Problem Tree: Causes -> Central Problem -> Effects */}
      <section id="diagnostico" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-slate-900">
              Tablero de diagnóstico hídrico: causas y efectos
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Hacé clic sobre una causa raíz para filtrar el inventario de puntos críticos y el mapa de la zona Oeste.
            </p>
          </div>
          {activeCauseFilter !== 'todos' && (
            <button
              type="button"
              onClick={() => onSelectCauseFilter('todos')}
              className="px-3 py-1.5 text-xs font-medium text-sky-900 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              Ver todas las causas
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Column 1: Causes */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-3">
            <div className="text-xs font-semibold text-slate-500">
              01. Causas desencadenantes
            </div>
            <div className="divide-y divide-slate-100">
              {PROBLEM_TREE_DATA.causes.map((cause) => {
                const isActive = activeCauseFilter === cause.id;
                const count = points.filter((p) => p.cause === cause.id).length;
                return (
                  <button
                    key={cause.id}
                    type="button"
                    onClick={() =>
                      onSelectCauseFilter(isActive ? 'todos' : cause.id)
                    }
                    className={`w-full text-left py-3 px-2.5 -mx-2.5 rounded-md transition-colors flex items-start justify-between gap-3 ${
                      isActive ? 'bg-sky-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div>
                      <div
                        className={`text-sm font-semibold ${
                          isActive ? 'text-sky-900' : 'text-slate-900'
                        }`}
                      >
                        {cause.title}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                        {cause.detail}
                      </p>
                    </div>
                    <span className="font-mono-tabular text-xs font-semibold text-slate-700 shrink-0 pt-0.5">
                      {count} pts
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Column 2: Central Problem */}
          <div className="lg:col-span-3 bg-slate-900 text-slate-50 rounded-lg p-5 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="text-xs font-medium text-sky-300">
                02. Problema central
              </div>
              <h3 className="text-base font-semibold leading-snug text-white">
                Escurrimiento retardado y anegamiento recurrente en la zona Oeste de Santa Fe
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                La combinación de lluvias intensas, crecidas del río Salado y bocas de tormenta obstruidas por residuos reduce la sección de ingreso hacia los desagües y prolonga la permanencia del agua en veredas y calzadas.
              </p>
            </div>
            <div className="pt-4 mt-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-300">
              <span>Sectores monitoreados</span>
              <span className="font-mono-tabular font-semibold text-white">8 barrios</span>
            </div>
          </div>

          {/* Column 3: Effects */}
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5 space-y-3">
            <div className="text-xs font-semibold text-slate-500">
              03. Consecuencias urbanas y operativas
            </div>
            <div className="divide-y divide-slate-100">
              {PROBLEM_TREE_DATA.effects.map((eff) => (
                <div key={eff.title} className="py-3 first:pt-1 last:pb-1">
                  <div className="flex items-start gap-2">
                    <ArrowDownRight
                      className="w-4 h-4 text-amber-600 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div>
                      <div className="text-sm font-semibold text-slate-900">
                        {eff.title}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                        {eff.detail}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Actors Matrix */}
      <section id="actores" className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Matriz de actores afectados
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Distribución del impacto social, comercial y logístico en el territorio afectado.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Users className="w-4 h-4 text-red-600" aria-hidden="true" />
                <span>Afectados directos</span>
              </div>
              <span className="text-xs text-slate-500">Permanencia en la zona</span>
            </div>
            <div className="divide-y divide-slate-100">
              {ACTORS_MATRIX.directos.map((item) => (
                <div key={item.actor} className="py-3 first:pt-1 last:pb-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {item.actor}
                    </span>
                    <span className="text-xs font-medium text-red-700">
                      {item.criticality}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                    {item.impact}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Users className="w-4 h-4 text-amber-600" aria-hidden="true" />
                <span>Afectados indirectos</span>
              </div>
              <span className="text-xs text-slate-500">Circulación y servicios</span>
            </div>
            <div className="divide-y divide-slate-100">
              {ACTORS_MATRIX.indirectos.map((item) => (
                <div key={item.actor} className="py-3 first:pt-1 last:pb-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {item.actor}
                    </span>
                    <span className="text-xs font-medium text-amber-700">
                      {item.criticality}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                    {item.impact}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* High-Density Infrastructure Table */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              Registro operativo de bocas de tormenta y puntos críticos
            </h3>
            <p className="text-xs text-slate-600">
              {visiblePoints.length} registros visibles · Ordenados por sector de la zona Oeste
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar calle, barrio o síntoma..."
              aria-label="Buscar punto crítico"
              className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-700"
            />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4">Ubicación / Punto</th>
                  <th className="py-2.5 px-3">Barrio</th>
                  <th className="py-2.5 px-3">Tipo</th>
                  <th className="py-2.5 px-3">Causa predominante</th>
                  <th className="py-2.5 px-3">Severidad</th>
                  <th className="py-2.5 px-3">Estado</th>
                  <th className="py-2.5 px-4 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {visiblePoints.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 px-4 text-center text-slate-500">
                      No se encontraron puntos críticos para el filtro seleccionado.
                    </td>
                  </tr>
                ) : (
                  visiblePoints.map((point) => {
                    const statusColor =
                      point.status === 'critica'
                        ? 'text-red-700 font-semibold'
                        : point.status === 'obstruida'
                          ? 'text-amber-700 font-semibold'
                          : point.status === 'en_mantenimiento'
                            ? 'text-slate-600 font-medium'
                            : 'text-emerald-700 font-semibold';

                    return (
                      <tr key={point.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2.5 px-4 font-medium text-slate-900">
                          {point.title}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                          {point.neighborhood}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                          {CATEGORY_LABELS[point.category]}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">
                          {CAUSE_LABELS[point.cause]}
                        </td>
                        <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                          {SEVERITY_LABELS[point.severity]}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {canEditStatus ? (
                            <select
                              aria-label={`Estado de ${point.title}`}
                              value={point.status}
                              disabled={isUpdatingPointId === point.id}
                              onChange={(e) =>
                                onUpdatePointStatus(point, e.target.value as PointStatus)
                              }
                              className={`bg-transparent border border-slate-200 rounded px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-sky-700 ${statusColor}`}
                            >
                              <option value="operativa">Operativa</option>
                              <option value="obstruida">Obstruida</option>
                              <option value="critica">Crítica</option>
                              <option value="en_mantenimiento">En mantenimiento</option>
                            </select>
                          ) : (
                            <span className={statusColor}>
                              {STATUS_LABELS[point.status]}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onFocusPointOnMap(point.id)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-sky-800 hover:text-sky-950 hover:underline"
                          >
                            <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Ubicar</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
};
