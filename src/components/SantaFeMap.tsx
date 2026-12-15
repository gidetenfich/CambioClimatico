import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  APILoadingStatus,
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
  type MapMouseEvent,
} from '@vis.gl/react-google-maps';
import {
  AlertTriangle,
  CheckCircle2,
  Crosshair,
  Droplets,
  MapPin,
  Wrench,
} from 'lucide-react';
import { SANTA_FE_WEST_CENTER } from '../data/santaFeOesteData';
import {
  BLOCKED_SERVICE_LABELS,
  CATEGORY_LABELS,
  CAUSE_LABELS,
  NEIGHBORHOODS,
  REPORT_CATEGORY_LABELS,
  REPORT_STATUS_LABELS,
  SANTA_FE_WEST_BOUNDS,
  SEVERITY_LABELS,
  STATUS_LABELS,
  type CitizenReport,
  type CriticalPoint,
  type HydroCause,
  type Neighborhood,
  type PointCategory,
  type PointStatus,
} from '../types/hydrology';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) ?? '';

export type MapLayerFilter = 'todos' | PointCategory | 'reportes';

interface SantaFeMapProps {
  points: CriticalPoint[];
  reports: CitizenReport[];
  selectedPointId: string | null;
  selectedReportId: string | null;
  layerFilter: MapLayerFilter;
  neighborhoodFilter: Neighborhood | 'todos';
  statusFilter: PointStatus | 'todos';
  causeFilter: HydroCause | 'todos';
  isPickingLocation: boolean;
  pickedCoords: { lat: number; lng: number } | null;
  canEditStatus: boolean;
  isUpdatingPointId: string | null;
  onSelectPoint: (pointId: string | null) => void;
  onSelectReport: (reportId: string | null) => void;
  onChangeLayerFilter: (layer: MapLayerFilter) => void;
  onChangeNeighborhoodFilter: (n: Neighborhood | 'todos') => void;
  onChangeStatusFilter: (s: PointStatus | 'todos') => void;
  onPickLocation: (coords: { lat: number; lng: number }) => void;
  onTogglePickLocation: () => void;
  onUpdatePointStatus: (point: CriticalPoint, nextStatus: PointStatus) => void;
}

function getPointPinStyle(point: CriticalPoint) {
  if (point.category === 'estacion_bombeo') {
    return {
      background: '#0369A1',
      borderColor: '#0C4A6E',
      glyphColor: '#FFFFFF',
    };
  }
  switch (point.status) {
    case 'critica':
      return {
        background: '#DC2626',
        borderColor: '#7F1D1D',
        glyphColor: '#FFFFFF',
      };
    case 'obstruida':
      return {
        background: '#D97706',
        borderColor: '#78350F',
        glyphColor: '#FFFFFF',
      };
    case 'en_mantenimiento':
      return {
        background: '#475569',
        borderColor: '#1E293B',
        glyphColor: '#FFFFFF',
      };
    case 'operativa':
    default:
      return {
        background: '#16A34A',
        borderColor: '#14532D',
        glyphColor: '#FFFFFF',
      };
  }
}

function StatusLabelBadge({ status }: { status: PointStatus }) {
  const tone =
    status === 'critica'
      ? 'text-red-700'
      : status === 'obstruida'
        ? 'text-amber-700'
        : status === 'en_mantenimiento'
          ? 'text-slate-600'
          : 'text-emerald-700';

  const Icon =
    status === 'critica'
      ? AlertTriangle
      : status === 'obstruida'
        ? Droplets
        : status === 'en_mantenimiento'
          ? Wrench
          : CheckCircle2;

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${tone}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{STATUS_LABELS[status]}</span>
    </span>
  );
}

function MapCameraSync({
  focusCoords,
}: {
  focusCoords: { lat: number; lng: number } | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (!map || !focusCoords) return;
    map.panTo(focusCoords);
    const currentZoom = map.getZoom() ?? 13;
    if (currentZoom < 15) {
      map.setZoom(15);
    }
  }, [map, focusCoords]);

  return null;
}

function CriticalPointMarker({
  point,
  isSelected,
  onSelect,
  onClose,
}: {
  point: CriticalPoint;
  isSelected: boolean;
  onSelect: () => void;
  onClose: () => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const pinStyle = getPointPinStyle(point);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: point.lat, lng: point.lng }}
        title={`${point.title} (${STATUS_LABELS[point.status]})`}
        onClick={onSelect}
        zIndex={isSelected ? 40 : point.status === 'critica' ? 30 : 20}
      >
        <Pin
          background={pinStyle.background}
          borderColor={pinStyle.borderColor}
          glyphColor={pinStyle.glyphColor}
          scale={isSelected ? 1.25 : 1}
        />
      </AdvancedMarker>
      {isSelected && marker && (
        <InfoWindow anchor={marker} maxWidth={290} onCloseClick={onClose}>
          <div className="p-1 text-slate-900 space-y-1.5">
            <div className="text-xs text-slate-500">
              {point.neighborhood} · {CATEGORY_LABELS[point.category]}
            </div>
            <h4 className="text-sm font-semibold leading-snug text-slate-900">
              {point.title}
            </h4>
            <div className="flex items-center justify-between gap-3 text-xs pt-0.5">
              <StatusLabelBadge status={point.status} />
              <span className="text-slate-600">
                Severidad: {SEVERITY_LABELS[point.severity]}
              </span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {point.description}
            </p>
            <p className="text-xs text-slate-500 pt-1 border-t border-slate-100">
              Afectados: {point.affectedActors}
            </p>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

function CitizenReportMarker({
  report,
  isSelected,
  onSelect,
  onClose,
}: {
  report: CitizenReport;
  isSelected: boolean;
  onSelect: () => void;
  onClose: () => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const bg =
    report.status === 'resuelto'
      ? '#16A34A'
      : report.severity === 'critica'
        ? '#991B1B'
        : '#0F4C81';

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: report.lat, lng: report.lng }}
        title={`Reporte: ${report.streetIntersection}`}
        onClick={onSelect}
        zIndex={isSelected ? 45 : 25}
      >
        <div
          className={`flex items-center justify-center rounded-full border-2 border-white shadow-sm transition-transform ${
            isSelected ? 'w-7 h-7 scale-110' : 'w-5 h-5'
          }`}
          style={{ backgroundColor: bg }}
        >
          <span className="text-[10px] font-bold text-white leading-none">R</span>
        </div>
      </AdvancedMarker>
      {isSelected && marker && (
        <InfoWindow anchor={marker} maxWidth={290} onCloseClick={onClose}>
          <div className="p-1 text-slate-900 space-y-1.5">
            <div className="text-xs text-slate-500">
              Reporte vecinal · {report.neighborhood}
            </div>
            <h4 className="text-sm font-semibold leading-snug text-slate-900">
              {report.streetIntersection}
            </h4>
            <div className="text-xs text-slate-700">
              {REPORT_CATEGORY_LABELS[report.category]} · Estado:{' '}
              <span className="font-semibold">{REPORT_STATUS_LABELS[report.status]}</span>
            </div>
            <div className="text-xs font-mono-tabular text-slate-600">
              Agua estimada: {report.waterLevelCm} cm
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {report.description}
            </p>
            {report.blockedServices.length > 0 && (
              <div className="text-xs text-slate-500 pt-1 border-t border-slate-100">
                Afectación:{' '}
                {report.blockedServices
                  .map((svc) => BLOCKED_SERVICE_LABELS[svc])
                  .join(', ')}
              </div>
            )}
          </div>
        </InfoWindow>
      )}
    </>
  );
}

function MapViewportInner({
  filteredPoints,
  filteredReports,
  selectedPoint,
  selectedReport,
  isPickingLocation,
  pickedCoords,
  onSelectPoint,
  onSelectReport,
  onPickLocation,
}: {
  filteredPoints: CriticalPoint[];
  filteredReports: CitizenReport[];
  selectedPoint: CriticalPoint | null;
  selectedReport: CitizenReport | null;
  isPickingLocation: boolean;
  pickedCoords: { lat: number; lng: number } | null;
  onSelectPoint: (id: string | null) => void;
  onSelectReport: (id: string | null) => void;
  onPickLocation: (coords: { lat: number; lng: number }) => void;
}) {
  const apiStatus = useApiLoadingStatus();
  const [boundsNotice, setBoundsNotice] = useState<string | null>(null);

  const focusCoords = useMemo(() => {
    if (selectedPoint) return { lat: selectedPoint.lat, lng: selectedPoint.lng };
    if (selectedReport) return { lat: selectedReport.lat, lng: selectedReport.lng };
    return null;
  }, [selectedPoint, selectedReport]);

  const handleMapClick = useCallback(
    (ev: MapMouseEvent) => {
      if (!isPickingLocation || !ev.detail.latLng) return;
      const { lat, lng } = ev.detail.latLng;
      const inBounds =
        lat >= SANTA_FE_WEST_BOUNDS.minLat &&
        lat <= SANTA_FE_WEST_BOUNDS.maxLat &&
        lng >= SANTA_FE_WEST_BOUNDS.minLng &&
        lng <= SANTA_FE_WEST_BOUNDS.maxLng;

      if (!inBounds) {
        setBoundsNotice(
          'Seleccioná un punto dentro de la zona Oeste de Santa Fe (entre Circunvalación Oeste y Av. Freyre / Blas Parera).',
        );
        return;
      }
      setBoundsNotice(null);
      onPickLocation({
        lat: Number(lat.toFixed(5)),
        lng: Number(lng.toFixed(5)),
      });
    },
    [isPickingLocation, onPickLocation],
  );

  if (
    apiStatus === APILoadingStatus.FAILED ||
    apiStatus === APILoadingStatus.AUTH_FAILURE
  ) {
    return (
      <div className="h-[460px] lg:h-[540px] w-full bg-slate-100 border border-slate-200 rounded-lg flex items-center justify-center p-6 text-center">
        <div className="max-w-md space-y-2">
          <AlertTriangle className="w-6 h-6 text-amber-600 mx-auto" aria-hidden="true" />
          <h4 className="text-sm font-semibold text-slate-900">
            No se pudo cargar Google Maps en este momento
          </h4>
          <p className="text-xs text-slate-600 leading-relaxed">
            Verificá la conectividad o la cuota de la API de Google Maps. Podés seguir consultando los puntos críticos y enviando reportes vecinales desde las secciones inferiores.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-[460px] lg:h-[540px] w-full rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
      <GoogleMap
        mapId="DEMO_MAP_ID"
        defaultCenter={SANTA_FE_WEST_CENTER}
        defaultZoom={13}
        gestureHandling="greedy"
        mapTypeControl={false}
        streetViewControl={false}
        fullscreenControl={true}
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        onClick={handleMapClick}
        style={{ width: '100%', height: '100%' }}
      >
        <MapCameraSync focusCoords={focusCoords} />

        {filteredPoints.map((point) => (
          <CriticalPointMarker
            key={point.id}
            point={point}
            isSelected={selectedPoint?.id === point.id}
            onSelect={() => {
              onSelectReport(null);
              onSelectPoint(point.id);
            }}
            onClose={() => onSelectPoint(null)}
          />
        ))}

        {filteredReports.map((report) => (
          <CitizenReportMarker
            key={report.id}
            report={report}
            isSelected={selectedReport?.id === report.id}
            onSelect={() => {
              onSelectPoint(null);
              onSelectReport(report.id);
            }}
            onClose={() => onSelectReport(null)}
          />
        ))}

        {pickedCoords && (
          <AdvancedMarker
            position={pickedCoords}
            title="Ubicación seleccionada para nuevo reporte"
            zIndex={60}
          >
            <Pin background="#0F4C81" borderColor="#082F49" glyphColor="#FFFFFF" scale={1.15} />
          </AdvancedMarker>
        )}
      </GoogleMap>

      {isPickingLocation && (
        <div className="absolute top-3 left-3 right-3 sm:right-auto max-w-md bg-white/95 backdrop-blur-sm border border-sky-700/30 rounded-md px-3.5 py-2.5 shadow-sm">
          <p className="text-xs font-medium text-sky-950">
            Modo selección activo: hacé clic sobre la esquina o calle afectada en la zona Oeste para fijar las coordenadas del reporte.
          </p>
          {boundsNotice && (
            <p className="mt-1 text-xs text-red-700 font-medium">{boundsNotice}</p>
          )}
        </div>
      )}
    </div>
  );
}

export const SantaFeMap: React.FC<SantaFeMapProps> = ({
  points,
  reports,
  selectedPointId,
  selectedReportId,
  layerFilter,
  neighborhoodFilter,
  statusFilter,
  causeFilter,
  isPickingLocation,
  pickedCoords,
  canEditStatus,
  isUpdatingPointId,
  onSelectPoint,
  onSelectReport,
  onChangeLayerFilter,
  onChangeNeighborhoodFilter,
  onChangeStatusFilter,
  onPickLocation,
  onTogglePickLocation,
  onUpdatePointStatus,
}) => {
  const filteredPoints = useMemo(() => {
    if (layerFilter === 'reportes') return [];
    return points.filter((p) => {
      if (layerFilter !== 'todos' && p.category !== layerFilter) return false;
      if (neighborhoodFilter !== 'todos' && p.neighborhood !== neighborhoodFilter) return false;
      if (statusFilter !== 'todos' && p.status !== statusFilter) return false;
      if (causeFilter !== 'todos' && p.cause !== causeFilter) return false;
      return true;
    });
  }, [points, layerFilter, neighborhoodFilter, statusFilter, causeFilter]);

  const filteredReports = useMemo(() => {
    if (layerFilter !== 'todos' && layerFilter !== 'reportes') return [];
    return reports.filter((r) => {
      if (neighborhoodFilter !== 'todos' && r.neighborhood !== neighborhoodFilter) return false;
      if (causeFilter !== 'todos' && r.cause !== causeFilter) return false;
      return true;
    });
  }, [reports, layerFilter, neighborhoodFilter, causeFilter]);

  const selectedPoint = useMemo(
    () => points.find((p) => p.id === selectedPointId) ?? null,
    [points, selectedPointId],
  );

  const selectedReport = useMemo(
    () => reports.find((r) => r.id === selectedReportId) ?? null,
    [reports, selectedReportId],
  );

  const layerTabs: { id: MapLayerFilter; label: string }[] = [
    { id: 'todos', label: 'Todos' },
    { id: 'boca_tormenta', label: 'Bocas de tormenta' },
    { id: 'anegamiento', label: 'Anegamientos' },
    { id: 'estacion_bombeo', label: 'Bombeo' },
    { id: 'reportes', label: 'Reportes vecinales' },
  ];

  return (
    <section id="mapa" className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Mapa interactivo de puntos críticos y bocas de tormenta
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Cobertura georreferenciada en barrios del cordón Oeste santafesino y ribera del río Salado.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onTogglePickLocation}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
              isPickingLocation
                ? 'bg-sky-900 text-white border-sky-900'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {isPickingLocation ? 'Cancelar selección en mapa' : 'Marcar punto para reporte'}
            </span>
          </button>
        </div>
      </div>

      {/* Filter toolbar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 bg-white border border-slate-200 rounded-lg p-3">
        <div
          className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md"
          role="tablist"
          aria-label="Capas del mapa"
        >
          {layerTabs.map((tab) => {
            const active = layerFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeLayerFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-slate-600">
            <span className="whitespace-nowrap">Barrio</span>
            <select
              value={neighborhoodFilter}
              onChange={(e) =>
                onChangeNeighborhoodFilter(e.target.value as Neighborhood | 'todos')
              }
              className="bg-slate-50 border border-slate-300 rounded-md px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-700"
            >
              <option value="todos">Todos los barrios</option>
              {NEIGHBORHOODS.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 text-xs text-slate-600">
            <span className="whitespace-nowrap">Estado</span>
            <select
              value={statusFilter}
              onChange={(e) =>
                onChangeStatusFilter(e.target.value as PointStatus | 'todos')
              }
              className="bg-slate-50 border border-slate-300 rounded-md px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-700"
            >
              <option value="todos">Todos los estados</option>
              <option value="critica">Crítica</option>
              <option value="obstruida">Obstruida</option>
              <option value="en_mantenimiento">En mantenimiento</option>
              <option value="operativa">Operativa</option>
            </select>
          </label>
        </div>
      </div>

      {/* Main 2-column map + inspector split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8">
          {MAPS_API_KEY ? (
            <APIProvider
              apiKey={MAPS_API_KEY}
              libraries={['marker']}
              language="es"
              region="AR"
            >
              <MapViewportInner
                filteredPoints={filteredPoints}
                filteredReports={filteredReports}
                selectedPoint={selectedPoint}
                selectedReport={selectedReport}
                isPickingLocation={isPickingLocation}
                pickedCoords={pickedCoords}
                onSelectPoint={onSelectPoint}
                onSelectReport={onSelectReport}
                onPickLocation={onPickLocation}
              />
            </APIProvider>
          ) : (
            <div className="h-[460px] lg:h-[540px] w-full bg-slate-100 border border-slate-200 rounded-lg flex items-center justify-center p-6 text-center">
              <div className="max-w-md space-y-2">
                <MapPin className="w-6 h-6 text-slate-500 mx-auto" aria-hidden="true" />
                <p className="text-sm font-medium text-slate-900">
                  Clave de Google Maps no configurada
                </p>
                <p className="text-xs text-slate-600">
                  Verificá la variable de entorno VITE_GOOGLE_MAPS_API_KEY para habilitar la vista cartográfica interactiva.
                </p>
              </div>
            </div>
          )}

          {/* Legend */}
          <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-red-600 inline-block" aria-hidden="true" />
              Estado crítico
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-600 inline-block" aria-hidden="true" />
              Boca de tormenta obstruida
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" aria-hidden="true" />
              Operativa
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-700 inline-block" aria-hidden="true" />
              Estación de bombeo / Reporte vecinal
            </span>
          </div>
        </div>

        {/* Right Side Inspector */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
          {selectedPoint ? (
            <div className="space-y-4">
              <div className="space-y-1">
                <div className="text-xs text-slate-500">
                  {selectedPoint.neighborhood} · {CATEGORY_LABELS[selectedPoint.category]}
                </div>
                <h3 className="text-base font-semibold text-slate-900 leading-snug">
                  {selectedPoint.title}
                </h3>
                <div className="pt-1 flex items-center justify-between gap-2">
                  <StatusLabelBadge status={selectedPoint.status} />
                  <span className="text-xs font-mono-tabular text-slate-500">
                    {selectedPoint.lat.toFixed(4)}, {selectedPoint.lng.toFixed(4)}
                  </span>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-3 space-y-2.5 text-xs">
                <div>
                  <div className="text-slate-500">Causa principal</div>
                  <div className="font-medium text-slate-900 mt-0.5">
                    {CAUSE_LABELS[selectedPoint.cause]}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Diagnóstico técnico</div>
                  <p className="text-slate-700 leading-relaxed mt-0.5">
                    {selectedPoint.description}
                  </p>
                </div>
                <div>
                  <div className="text-slate-500">Actores afectados</div>
                  <p className="text-slate-700 mt-0.5">{selectedPoint.affectedActors}</p>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-3 space-y-2">
                <div className="text-xs font-medium text-slate-700">
                  Actualizar estado operativo
                </div>
                {canEditStatus ? (
                  <div className="grid grid-cols-2 gap-2">
                    {(['operativa', 'obstruida', 'critica', 'en_mantenimiento'] as PointStatus[]).map(
                      (st) => (
                        <button
                          key={st}
                          type="button"
                          disabled={
                            isUpdatingPointId === selectedPoint.id ||
                            selectedPoint.status === st
                          }
                          onClick={() => onUpdatePointStatus(selectedPoint, st)}
                          className={`px-2.5 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap truncate ${
                            selectedPoint.status === st
                              ? 'bg-sky-900 text-white border-sky-900'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50 disabled:opacity-50'
                          }`}
                        >
                          {STATUS_LABELS[st]}
                        </button>
                      ),
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Iniciá sesión con Google en la barra superior para actualizar el estado de esta boca de tormenta en tiempo real.
                  </p>
                )}
              </div>
            </div>
          ) : selectedReport ? (
            <div className="space-y-4">
              <div className="space-y-1">
                <div className="text-xs text-slate-500">
                  Reporte vecinal · {selectedReport.neighborhood}
                </div>
                <h3 className="text-base font-semibold text-slate-900 leading-snug">
                  {selectedReport.streetIntersection}
                </h3>
                <div className="pt-1 flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-sky-900">
                    Estado: {REPORT_STATUS_LABELS[selectedReport.status]}
                  </span>
                  <span className="font-mono-tabular text-slate-500">
                    {selectedReport.waterLevelCm} cm de agua
                  </span>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-3 space-y-2.5 text-xs">
                <div>
                  <div className="text-slate-500">Tipo de incidente</div>
                  <div className="font-medium text-slate-900 mt-0.5">
                    {REPORT_CATEGORY_LABELS[selectedReport.category]}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Detalle observado</div>
                  <p className="text-slate-700 leading-relaxed mt-0.5">
                    {selectedReport.description}
                  </p>
                </div>
                <div>
                  <div className="text-slate-500">Reportado por</div>
                  <div className="text-slate-700 mt-0.5">{selectedReport.reporterAlias}</div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3 my-auto py-6">
              <MapPin className="w-5 h-5 text-sky-800" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-slate-900">
                Seleccioná un punto en el mapa
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Hacé clic en cualquier marcador de boca de tormenta, estación de bombeo, zona de anegamiento o reporte vecinal para inspeccionar causas, afectación de servicios y actualizar su estado.
              </p>
              <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <div className="text-slate-500">Puntos visibles</div>
                  <div className="font-mono-tabular text-base font-semibold text-slate-900">
                    {filteredPoints.length}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Reportes visibles</div>
                  <div className="font-mono-tabular text-base font-semibold text-slate-900">
                    {filteredReports.length}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Zona Oeste · Santa Fe</span>
            <span className="font-mono-tabular">
              {SANTA_FE_WEST_CENTER.lat.toFixed(3)}, {SANTA_FE_WEST_CENTER.lng.toFixed(3)}
            </span>
          </div>
        </aside>
      </div>
    </section>
  );
};
