import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { Crosshair, MapPin, Send, Trash2 } from 'lucide-react';
import { NEIGHBORHOOD_COORDS } from '../data/santaFeOesteData';
import {
  BLOCKED_SERVICE_LABELS,
  CAUSE_LABELS,
  NEIGHBORHOODS,
  REPORT_CATEGORY_LABELS,
  REPORT_STATUS_LABELS,
  SANTA_FE_WEST_BOUNDS,
  SEVERITY_LABELS,
  type BlockedServiceId,
  type CitizenReport,
  type HydroCause,
  type Neighborhood,
  type ReportCategory,
  type ReportStatus,
} from '../types/hydrology';

export interface NewCitizenReportInput {
  reporterAlias: string;
  neighborhood: Neighborhood;
  streetIntersection: string;
  category: ReportCategory;
  cause: HydroCause;
  severity: 'media' | 'alta' | 'critica';
  waterLevelCm: number;
  blockedServices: BlockedServiceId[];
  description: string;
  lat: number;
  lng: number;
}

interface CitizenReportSectionProps {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  reports: CitizenReport[];
  isLoadingReports: boolean;
  isSubmitting: boolean;
  pickedCoords: { lat: number; lng: number } | null;
  onRequestMapPick: () => void;
  onSignIn: () => Promise<void>;
  onSubmitReport: (input: NewCitizenReportInput) => Promise<void>;
  onUpdateReportStatus: (report: CitizenReport, nextStatus: ReportStatus) => Promise<void>;
  onDeleteReport: (report: CitizenReport) => Promise<void>;
  onFocusReportOnMap: (reportId: string) => void;
}

export const CitizenReportSection: React.FC<CitizenReportSectionProps> = ({
  user,
  authReady,
  isAdmin,
  reports,
  isLoadingReports,
  isSubmitting,
  pickedCoords,
  onRequestMapPick,
  onSignIn,
  onSubmitReport,
  onUpdateReportStatus,
  onDeleteReport,
  onFocusReportOnMap,
}) => {
  const [reporterAlias, setReporterAlias] = useState('');
  const [neighborhood, setNeighborhood] = useState<Neighborhood>('Santa Rosa de Lima');
  const [streetIntersection, setStreetIntersection] = useState('');
  const [category, setCategory] = useState<ReportCategory>('boca_tormenta_obstruida');
  const [cause, setCause] = useState<HydroCause>('residuos_solidos');
  const [severity, setSeverity] = useState<'media' | 'alta' | 'critica'>('alta');
  const [waterLevelCm, setWaterLevelCm] = useState<number>(20);
  const [blockedServices, setBlockedServices] = useState<BlockedServiceId[]>([
    'peatones',
    'recoleccion_residuos',
  ]);
  const [description, setDescription] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number }>(
    NEIGHBORHOOD_COORDS['Santa Rosa de Lima'],
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (user?.displayName && !reporterAlias) {
      setReporterAlias(user.displayName.slice(0, 60));
    }
  }, [user, reporterAlias]);

  useEffect(() => {
    if (pickedCoords) {
      setCoords(pickedCoords);
    }
  }, [pickedCoords]);

  const handleNeighborhoodChange = (next: Neighborhood) => {
    setNeighborhood(next);
    if (!pickedCoords) {
      setCoords(NEIGHBORHOOD_COORDS[next]);
    }
  };

  const toggleBlockedService = (svc: BlockedServiceId) => {
    setBlockedServices((prev) => {
      if (prev.includes(svc)) {
        return prev.filter((item) => item !== svc);
      }
      if (prev.length >= 5) return prev;
      return [...prev, svc];
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitSuccess(null);

    const aliasClean = reporterAlias.trim().slice(0, 60);
    const streetClean = streetIntersection.trim().slice(0, 120);
    const descClean = description.trim().slice(0, 600);
    const waterClean = Math.min(250, Math.max(0, Math.round(Number(waterLevelCm) || 0)));

    if (aliasClean.length < 2) {
      setFormError('Ingresá un nombre público o referencia vecinal (mínimo 2 caracteres).');
      return;
    }
    if (streetClean.length < 4) {
      setFormError('Indicá la esquina o intersección exacta (mínimo 4 caracteres).');
      return;
    }
    if (descClean.length < 8) {
      setFormError('Describí brevemente la situación observada (mínimo 8 caracteres).');
      return;
    }
    if (
      coords.lat < SANTA_FE_WEST_BOUNDS.minLat ||
      coords.lat > SANTA_FE_WEST_BOUNDS.maxLat ||
      coords.lng < SANTA_FE_WEST_BOUNDS.minLng ||
      coords.lng > SANTA_FE_WEST_BOUNDS.maxLng
    ) {
      setFormError('Las coordenadas deben pertenecer a la zona Oeste de Santa Fe.');
      return;
    }

    try {
      await onSubmitReport({
        reporterAlias: aliasClean,
        neighborhood,
        streetIntersection: streetClean,
        category,
        cause,
        severity,
        waterLevelCm: waterClean,
        blockedServices: blockedServices.slice(0, 5),
        description: descClean,
        lat: coords.lat,
        lng: coords.lng,
      });
      setStreetIntersection('');
      setDescription('');
      setSubmitSuccess('Reporte vecinal registrado y georreferenciado correctamente.');
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'No se pudo guardar el reporte. Intentá nuevamente.',
      );
    }
  };

  return (
    <section id="reportes" className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-slate-900">
          Formulario de reporte vecinal y registro comunitario
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Registrá bocas de tormenta tapadas, anegamientos o cortes de circulación en la zona Oeste. Los reportes no publican datos personales ni de contacto.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Form */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5">
          {!authReady ? (
            <div className="py-10 text-center text-xs text-slate-500">
              Verificando sesión...
            </div>
          ) : !user ? (
            <div className="space-y-4 py-4">
              <h3 className="text-base font-semibold text-slate-900">
                Iniciá sesión para enviar un reporte vecinal
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Para evitar registros duplicados o spam sobre el mapa oficial, la carga de reportes comunitarios y la actualización de bocas de tormenta requiere autenticación con tu cuenta de Google.
              </p>
              <button
                type="button"
                onClick={() => void onSignIn()}
                className="w-full py-2.5 px-4 text-sm font-medium text-white bg-sky-800 rounded-md hover:bg-sky-900 transition-colors"
              >
                Continuar con Google
              </button>
            </div>
          ) : (
            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <h3 className="text-sm font-semibold text-slate-900">
                  Nuevo reporte en zona Oeste
                </h3>
                <button
                  type="button"
                  onClick={onRequestMapPick}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-800 hover:text-sky-950 whitespace-nowrap"
                >
                  <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Elegir punto en mapa</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700">
                    Barrio afectado
                  </span>
                  <select
                    value={neighborhood}
                    onChange={(e) =>
                      handleNeighborhoodChange(e.target.value as Neighborhood)
                    }
                    className="w-full bg-slate-50 border border-slate-300 rounded-md px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-700"
                  >
                    {NEIGHBORHOODS.map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700">
                    Nombre o vecinal (público)
                  </span>
                  <input
                    type="text"
                    required
                    maxLength={60}
                    value={reporterAlias}
                    onChange={(e) => setReporterAlias(e.target.value)}
                    placeholder="Ej. Vecinos B° Chalet"
                    className="w-full bg-slate-50 border border-slate-300 rounded-md px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-700"
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">
                  Esquina o intersección exacta
                </span>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={streetIntersection}
                  onChange={(e) => setStreetIntersection(e.target.value)}
                  placeholder="Ej. Mendoza y Aguado"
                  className="w-full bg-slate-50 border border-slate-300 rounded-md px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-700"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700">
                    Tipo de incidente
                  </span>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ReportCategory)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-md px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-700"
                  >
                    {Object.entries(REPORT_CATEGORY_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700">
                    Causa observada
                  </span>
                  <select
                    value={cause}
                    onChange={(e) => setCause(e.target.value as HydroCause)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-md px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-700"
                  >
                    {Object.entries(CAUSE_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700">Severidad</span>
                  <select
                    value={severity}
                    onChange={(e) =>
                      setSeverity(e.target.value as 'media' | 'alta' | 'critica')
                    }
                    className="w-full bg-slate-50 border border-slate-300 rounded-md px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-700"
                  >
                    <option value="media">{SEVERITY_LABELS.media}</option>
                    <option value="alta">{SEVERITY_LABELS.alta}</option>
                    <option value="critica">{SEVERITY_LABELS.critica}</option>
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700">
                    Altura de agua estimada (cm)
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={250}
                    value={waterLevelCm}
                    onChange={(e) => setWaterLevelCm(Number(e.target.value))}
                    className="w-full font-mono-tabular bg-slate-50 border border-slate-300 rounded-md px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-700"
                  />
                </label>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-slate-700">
                  Circulación o servicios afectados
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {(Object.keys(BLOCKED_SERVICE_LABELS) as BlockedServiceId[]).map(
                    (svc) => {
                      const checked = blockedServices.includes(svc);
                      return (
                        <label
                          key={svc}
                          className="flex items-center gap-2 text-xs text-slate-700 py-1 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleBlockedService(svc)}
                            className="rounded border-slate-300 text-sky-800 focus:ring-sky-700"
                          />
                          <span>{BLOCKED_SERVICE_LABELS[svc]}</span>
                        </label>
                      );
                    },
                  )}
                </div>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">
                  Descripción y estado del escurrimiento
                </span>
                <textarea
                  required
                  rows={3}
                  maxLength={600}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Indicá si hay residuos tapando la boca de tormenta, demora de desagüe o imposibilidad de paso..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-md px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-700"
                />
              </label>

              <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                <span>Coordenadas de referencia</span>
                <span className="font-mono-tabular">
                  {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
                </span>
              </div>

              {formError && (
                <p className="text-xs text-red-700 font-medium">{formError}</p>
              )}
              {submitSuccess && (
                <p className="text-xs text-emerald-700 font-medium">{submitSuccess}</p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium text-white bg-sky-800 rounded-md hover:bg-sky-900 disabled:opacity-50 transition-colors"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>{isSubmitting ? 'Registrando...' : 'Publicar reporte vecinal'}</span>
              </button>
            </form>
          )}
        </div>

        {/* Right: Community Reports List */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg divide-y divide-slate-100">
          <div className="p-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Reportes recientes en la zona Oeste
              </h3>
              <p className="text-xs text-slate-500">
                {user
                  ? 'Sincronizado en vivo con la base comunitaria.'
                  : 'Mostrando casos de referencia; iniciá sesión para ver y cargar reportes en vivo.'}
              </p>
            </div>
            <span className="font-mono-tabular text-xs font-semibold text-slate-700">
              {reports.length} registros
            </span>
          </div>

          {isLoadingReports ? (
            <div className="p-6 space-y-3">
              <div className="h-12 bg-slate-100 rounded animate-pulse" />
              <div className="h-12 bg-slate-100 rounded animate-pulse" />
            </div>
          ) : reports.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Aún no hay reportes registrados. Completá el formulario para cargar el primer incidente georreferenciado.
            </div>
          ) : (
            reports.map((report) => {
              const canModify =
                Boolean(user) &&
                !report.isBaselineSeed &&
                (isAdmin || (report.authorUid === user?.uid && report.status !== 'resuelto'));
              const canDelete =
                Boolean(user) &&
                !report.isBaselineSeed &&
                (isAdmin || report.authorUid === user?.uid);

              const statusColor =
                report.status === 'resuelto'
                  ? 'text-emerald-700'
                  : report.status === 'verificado'
                    ? 'text-sky-800'
                    : 'text-amber-700';

              return (
                <div key={report.id} className="p-4 space-y-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="text-xs text-slate-500">
                        {report.neighborhood} · {REPORT_CATEGORY_LABELS[report.category]} ·{' '}
                        {report.reporterAlias}
                      </div>
                      <h4 className="text-sm font-semibold text-slate-900 mt-0.5">
                        {report.streetIntersection}
                      </h4>
                    </div>
                    <div className="flex items-center gap-3 text-xs">
                      <span className={`font-semibold ${statusColor}`}>
                        {REPORT_STATUS_LABELS[report.status]}
                      </span>
                      <span className="font-mono-tabular text-slate-600">
                        {report.waterLevelCm} cm
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-700 leading-relaxed">
                    {report.description}
                  </p>

                  {report.blockedServices.length > 0 && (
                    <div className="text-xs text-slate-500">
                      Servicios afectados:{' '}
                      {report.blockedServices
                        .map((s) => BLOCKED_SERVICE_LABELS[s])
                        .join(' · ')}
                    </div>
                  )}

                  <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onFocusReportOnMap(report.id)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-sky-800 hover:underline"
                    >
                      <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Ubicar en mapa</span>
                    </button>

                    <div className="flex items-center gap-2">
                      {canModify && (
                        <select
                          aria-label={`Cambiar estado del reporte en ${report.streetIntersection}`}
                          value={report.status}
                          onChange={(e) =>
                            void onUpdateReportStatus(
                              report,
                              e.target.value as ReportStatus,
                            )
                          }
                          className="bg-slate-50 border border-slate-300 rounded px-2 py-1 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-700"
                        >
                          <option value="pendiente">Pendiente</option>
                          <option value="verificado">Verificado</option>
                          <option value="resuelto">Resuelto</option>
                        </select>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => void onDeleteReport(report)}
                          aria-label={`Eliminar reporte ${report.streetIntersection}`}
                          className="p-1.5 text-slate-500 hover:text-red-700 rounded transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
};
