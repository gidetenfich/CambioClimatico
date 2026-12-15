/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { LogIn, LogOut } from 'lucide-react';
import {
  BASELINE_CITIZEN_REPORTS,
  BASELINE_CRITICAL_POINTS,
} from './data/santaFeOesteData';
import {
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
  subscribeAuthState,
} from './firebase';
import { SantaFeMap, type MapLayerFilter } from './components/SantaFeMap';
import { DiagnosticPanel } from './components/DiagnosticPanel';
import {
  CitizenReportSection,
  type NewCitizenReportInput,
} from './components/CitizenReportSection';
import type {
  CitizenReport,
  CriticalPoint,
  HydroCause,
  Neighborhood,
  PointStatus,
  ReportStatus,
} from './types/hydrology';

const ADMIN_EMAIL = 'jolivera538@gmail.com';

function timestampToMs(ts: unknown): number {
  if (ts && typeof (ts as Timestamp).toMillis === 'function') {
    return (ts as Timestamp).toMillis();
  }
  return Date.now();
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const [firestorePoints, setFirestorePoints] = useState<CriticalPoint[]>([]);
  const [firestoreReports, setFirestoreReports] = useState<CitizenReport[]>([]);
  const [isLoadingReports, setIsLoadingReports] = useState(false);
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [isUpdatingPointId, setIsUpdatingPointId] = useState<string | null>(null);

  // Shared cross-view filter and selection state
  const [layerFilter, setLayerFilter] = useState<MapLayerFilter>('todos');
  const [neighborhoodFilter, setNeighborhoodFilter] = useState<Neighborhood | 'todos'>('todos');
  const [statusFilter, setStatusFilter] = useState<PointStatus | 'todos'>('todos');
  const [causeFilter, setCauseFilter] = useState<HydroCause | 'todos'>('todos');
  const [selectedPointId, setSelectedPointId] = useState<string | null>('sf-oeste-04');
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [isPickingLocation, setIsPickingLocation] = useState(false);
  const [pickedCoords, setPickedCoords] = useState<{ lat: number; lng: number } | null>(null);

  // Tier 1 / Tier 2 Google Maps quota event listener (Case A)
  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  // Auth readiness gate
  useEffect(() => {
    const unsubscribe = subscribeAuthState((nextUser, ready) => {
      setUser(nextUser);
      setAuthReady(ready);
    });
    return unsubscribe;
  }, []);

  // Live Firestore queries gated strictly on authReady && user
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid) {
      setFirestorePoints([]);
      setFirestoreReports([]);
      setIsLoadingReports(false);
      return;
    }

    setIsLoadingReports(true);

    const pointsPath = 'criticalPoints';
    const pointsQuery = query(
      collection(db, pointsPath),
      where('visibility', '==', 'public'),
      limit(50),
    );
    const unsubscribePoints = onSnapshot(
      pointsQuery,
      (snapshot) => {
        const docs: CriticalPoint[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: String(data.title ?? ''),
            neighborhood: data.neighborhood as Neighborhood,
            category: data.category,
            status: data.status,
            severity: data.severity,
            cause: data.cause,
            lat: Number(data.lat),
            lng: Number(data.lng),
            description: String(data.description ?? ''),
            affectedActors: String(data.affectedActors ?? ''),
            visibility: 'public',
            updatedByUid: String(data.updatedByUid ?? ''),
            createdAtMs: timestampToMs(data.createdAt),
            updatedAtMs: timestampToMs(data.updatedAt),
            isBaselineSeed: false,
          };
        });
        setFirestorePoints(docs);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, pointsPath);
      },
    );

    const reportsPath = 'citizenReports';
    const reportsQuery = query(
      collection(db, reportsPath),
      where('visibility', '==', 'public'),
      limit(50),
    );
    const unsubscribeReports = onSnapshot(
      reportsQuery,
      (snapshot) => {
        const docs: CitizenReport[] = snapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              authorUid: String(data.authorUid ?? ''),
              reporterAlias: String(data.reporterAlias ?? ''),
              neighborhood: data.neighborhood as Neighborhood,
              streetIntersection: String(data.streetIntersection ?? ''),
              category: data.category,
              cause: data.cause,
              severity: data.severity,
              waterLevelCm: Number(data.waterLevelCm ?? 0),
              blockedServices: Array.isArray(data.blockedServices)
                ? data.blockedServices
                : [],
              description: String(data.description ?? ''),
              lat: Number(data.lat),
              lng: Number(data.lng),
              status: data.status,
              visibility: 'public' as const,
              createdAtMs: timestampToMs(data.createdAt),
              updatedAtMs: timestampToMs(data.updatedAt),
              isBaselineSeed: false,
            };
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        setFirestoreReports(docs);
        setIsLoadingReports(false);
      },
      (err) => {
        setIsLoadingReports(false);
        handleFirestoreError(err, OperationType.LIST, reportsPath);
      },
    );

    return () => {
      unsubscribePoints();
      unsubscribeReports();
    };
  }, [authReady, uid]);

  // Merge baseline Santa Fe Oeste points with live Firestore overrides
  const mergedPoints = useMemo(() => {
    const byId: Record<string, CriticalPoint> = {};
    for (const base of BASELINE_CRITICAL_POINTS) {
      byId[base.id] = base;
    }
    for (const live of firestorePoints) {
      byId[live.id] = live;
    }
    return Object.values(byId);
  }, [firestorePoints]);

  const mergedReports = useMemo(() => {
    if (firestoreReports.length > 0) {
      return [...firestoreReports, ...BASELINE_CITIZEN_REPORTS];
    }
    return BASELINE_CITIZEN_REPORTS;
  }, [firestoreReports]);

  const isAdmin = Boolean(
    user?.email && user.email === ADMIN_EMAIL && user.emailVerified,
  );

  // Metrics for KPI strip
  const kpiStats = useMemo(() => {
    const totalPoints = mergedPoints.length;
    const affectedDrains = mergedPoints.filter(
      (p) => p.status === 'obstruida' || p.status === 'critica',
    ).length;
    const criticalCount = mergedPoints.filter((p) => p.status === 'critica').length;
    const activeReports = mergedReports.filter((r) => r.status !== 'resuelto').length;
    const pctAffected = totalPoints > 0 ? Math.round((affectedDrains / totalPoints) * 100) : 0;
    return {
      totalPoints,
      affectedDrains,
      criticalCount,
      activeReports,
      pctAffected,
    };
  }, [mergedPoints, mergedReports]);

  const handleSignIn = useCallback(async () => {
    setActionFeedback(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setActionFeedback(
        err instanceof Error
          ? err.message
          : 'No se pudo iniciar sesión con Google.',
      );
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    setActionFeedback(null);
    await signOutUser();
  }, []);

  const handleUpdatePointStatus = useCallback(
    async (point: CriticalPoint, nextStatus: PointStatus) => {
      if (!user) return;
      setIsUpdatingPointId(point.id);
      setActionFeedback(null);
      const docPath = `criticalPoints/${point.id}`;
      try {
        const nextSeverity =
          nextStatus === 'critica'
            ? 'critica'
            : nextStatus === 'obstruida'
              ? 'alta'
              : nextStatus === 'operativa'
                ? 'baja'
                : point.severity;

        if (point.isBaselineSeed) {
          await setDoc(doc(db, 'criticalPoints', point.id), {
            title: point.title.slice(0, 120),
            neighborhood: point.neighborhood,
            category: point.category,
            status: nextStatus,
            severity: nextSeverity,
            cause: point.cause,
            lat: point.lat,
            lng: point.lng,
            description: point.description.slice(0, 500),
            affectedActors: point.affectedActors.slice(0, 160),
            visibility: 'public',
            updatedByUid: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(doc(db, 'criticalPoints', point.id), {
            status: nextStatus,
            severity: nextSeverity,
            cause: point.cause,
            updatedByUid: user.uid,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, docPath);
      } finally {
        setIsUpdatingPointId(null);
      }
    },
    [user],
  );

  const handleSubmitReport = useCallback(
    async (input: NewCitizenReportInput) => {
      if (!user) {
        throw new Error('Debés iniciar sesión con Google para publicar un reporte.');
      }
      setIsSubmittingReport(true);
      const collectionPath = 'citizenReports';
      try {
        const ref = await addDoc(collection(db, collectionPath), {
          authorUid: user.uid,
          reporterAlias: input.reporterAlias.slice(0, 60),
          neighborhood: input.neighborhood,
          streetIntersection: input.streetIntersection.slice(0, 120),
          category: input.category,
          cause: input.cause,
          severity: input.severity,
          waterLevelCm: input.waterLevelCm,
          blockedServices: input.blockedServices.slice(0, 5),
          description: input.description.slice(0, 600),
          lat: input.lat,
          lng: input.lng,
          status: 'pendiente',
          visibility: 'public',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setPickedCoords(null);
        setIsPickingLocation(false);
        setSelectedPointId(null);
        setSelectedReportId(ref.id);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, collectionPath);
      } finally {
        setIsSubmittingReport(false);
      }
    },
    [user],
  );

  const handleUpdateReportStatus = useCallback(
    async (report: CitizenReport, nextStatus: ReportStatus) => {
      if (!user || report.isBaselineSeed) return;
      const docPath = `citizenReports/${report.id}`;
      try {
        await updateDoc(doc(db, 'citizenReports', report.id), {
          status: nextStatus,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, docPath);
      }
    },
    [user],
  );

  const handleDeleteReport = useCallback(
    async (report: CitizenReport) => {
      if (!user || report.isBaselineSeed) return;
      const docPath = `citizenReports/${report.id}`;
      try {
        await deleteDoc(doc(db, 'citizenReports', report.id));
        if (selectedReportId === report.id) {
          setSelectedReportId(null);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, docPath);
      }
    },
    [user, selectedReportId],
  );

  const focusPointOnMap = useCallback((pointId: string) => {
    setSelectedReportId(null);
    setSelectedPointId(pointId);
    setLayerFilter('todos');
    document.getElementById('mapa')?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const focusReportOnMap = useCallback((reportId: string) => {
    setSelectedPointId(null);
    setSelectedReportId(reportId);
    setLayerFilter('todos');
    document.getElementById('mapa')?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const scrollToReportsForm = useCallback(() => {
    document.getElementById('reportes')?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Required Case A Quota Banner */}
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Strict 3-Zone Top Bar Contract */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Observatorio Hídrico Oeste
          </a>

          <nav
            aria-label="Secciones principales"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a
              href="#mapa"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Mapa Crítico
            </a>
            <a
              href="#diagnostico"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Diagnóstico
            </a>
            <a
              href="#actores"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Actores
            </a>
            <a
              href="#reportes"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Reportes
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={scrollToReportsForm}
              className="px-4 py-2 text-xs font-semibold text-white bg-sky-800 rounded-md hover:bg-sky-900 transition-colors whitespace-nowrap shrink-0"
            >
              Reportar Incidente
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
        {/* Hero Context & Workspace Auth Toolbar */}
        <section className="space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-3xl space-y-2">
              <div className="text-xs font-medium text-slate-500">
                Ciudad de Santa Fe · Zona Oeste y Cordón del Río Salado
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                Diagnóstico de escurrimiento pluvial, bocas de tormenta y reportes vecinales
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Monitoreo territorial de los puntos críticos afectados por lluvias intensas, crecidas del río Salado y obstrucción de desagües por residuos sólidos urbanos en los barrios del Oeste santafesino.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {authReady && user ? (
                <div className="flex items-center gap-3 bg-white border border-slate-200 rounded-md px-3.5 py-2">
                  <span className="text-xs text-slate-700 font-medium truncate max-w-[180px]">
                    {user.displayName || user.email}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Salir</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleSignIn()}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                >
                  <LogIn className="w-3.5 h-3.5 text-sky-800" aria-hidden="true" />
                  <span>Ingresar con Google</span>
                </button>
              )}
            </div>
          </div>

          {actionFeedback && (
            <div className="bg-red-50 border border-red-200 text-red-800 text-xs px-4 py-2.5 rounded-md">
              {actionFeedback}
            </div>
          )}

          {/* 4-Column Full-Width KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
            <div className="p-4 space-y-1">
              <div className="text-xs text-slate-500">Puntos críticos relevados</div>
              <div className="font-mono-tabular text-2xl font-semibold text-slate-900">
                {kpiStats.totalPoints}
              </div>
              <div className="text-xs text-slate-600">
                Bocas de tormenta, bombeo y anegamientos
              </div>
            </div>

            <div className="p-4 space-y-1">
              <div className="text-xs text-slate-500">Con obstrucción o alerta</div>
              <div className="flex items-baseline gap-2">
                <span className="font-mono-tabular text-2xl font-semibold text-amber-700">
                  {kpiStats.affectedDrains}
                </span>
                <span className="font-mono-tabular text-xs font-medium text-slate-500">
                  ({kpiStats.pctAffected}%)
                </span>
              </div>
              <div className="text-xs text-slate-600">
                Reducción de sección útil de escurrimiento
              </div>
            </div>

            <div className="p-4 space-y-1">
              <div className="text-xs text-slate-500">Sectores en estado crítico</div>
              <div className="font-mono-tabular text-2xl font-semibold text-red-700">
                {kpiStats.criticalCount}
              </div>
              <div className="text-xs text-slate-600">
                Anegamiento prolongado en calzada y vereda
              </div>
            </div>

            <div className="p-4 space-y-1">
              <div className="text-xs text-slate-500">Reportes vecinales activos</div>
              <div className="font-mono-tabular text-2xl font-semibold text-sky-900">
                {kpiStats.activeReports}
              </div>
              <div className="text-xs text-slate-600">
                Impacto en peatones, recolección y comercios
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Google Map */}
        <SantaFeMap
          points={mergedPoints}
          reports={mergedReports}
          selectedPointId={selectedPointId}
          selectedReportId={selectedReportId}
          layerFilter={layerFilter}
          neighborhoodFilter={neighborhoodFilter}
          statusFilter={statusFilter}
          causeFilter={causeFilter}
          isPickingLocation={isPickingLocation}
          pickedCoords={pickedCoords}
          canEditStatus={Boolean(user)}
          isUpdatingPointId={isUpdatingPointId}
          onSelectPoint={setSelectedPointId}
          onSelectReport={setSelectedReportId}
          onChangeLayerFilter={setLayerFilter}
          onChangeNeighborhoodFilter={setNeighborhoodFilter}
          onChangeStatusFilter={setStatusFilter}
          onPickLocation={(coords) => {
            setPickedCoords(coords);
            setIsPickingLocation(false);
            scrollToReportsForm();
          }}
          onTogglePickLocation={() => setIsPickingLocation((prev) => !prev)}
          onUpdatePointStatus={(point, nextStatus) =>
            void handleUpdatePointStatus(point, nextStatus)
          }
        />

        {/* Problem Tree, Actors Matrix & Critical Points Table */}
        <DiagnosticPanel
          points={mergedPoints}
          activeCauseFilter={causeFilter}
          canEditStatus={Boolean(user)}
          isUpdatingPointId={isUpdatingPointId}
          onSelectCauseFilter={(cause) => setCauseFilter(cause)}
          onFocusPointOnMap={focusPointOnMap}
          onUpdatePointStatus={(point, nextStatus) =>
            void handleUpdatePointStatus(point, nextStatus)
          }
        />

        {/* Citizen Reporting Form & Community Feed */}
        <CitizenReportSection
          user={user}
          authReady={authReady}
          isAdmin={isAdmin}
          reports={mergedReports}
          isLoadingReports={isLoadingReports}
          isSubmitting={isSubmittingReport}
          pickedCoords={pickedCoords}
          onRequestMapPick={() => {
            setIsPickingLocation(true);
            document.getElementById('mapa')?.scrollIntoView({ behavior: 'smooth' });
          }}
          onSignIn={handleSignIn}
          onSubmitReport={handleSubmitReport}
          onUpdateReportStatus={handleUpdateReportStatus}
          onDeleteReport={handleDeleteReport}
          onFocusReportOnMap={focusReportOnMap}
        />
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-500">
          <span>
            Observatorio Hídrico Oeste · Ciudad de Santa Fe (Barranquitas, Villa del Parque, Santa Rosa de Lima, Chalet, San Lorenzo, Centenario, Las Flores y Yapeyú).
          </span>
          <span>
            Cartografía sujeta a los{' '}
            <a
              href="https://cloud.google.com/maps-platform/terms?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-slate-800"
            >
              Términos de Google Maps Platform
            </a>
            .
          </span>
        </div>
      </footer>
    </div>
  );
}
