export const NEIGHBORHOODS = [
  'Barranquitas',
  'Villa del Parque',
  'Santa Rosa de Lima',
  'Chalet',
  'San Lorenzo',
  'Centenario',
  'Las Flores',
  'Yapeyú',
] as const;

export type Neighborhood = (typeof NEIGHBORHOODS)[number];

export type PointCategory =
  | 'boca_tormenta'
  | 'anegamiento'
  | 'estacion_bombeo'
  | 'desague_pluvial';

export type PointStatus =
  | 'operativa'
  | 'obstruida'
  | 'critica'
  | 'en_mantenimiento';

export type SeverityLevel = 'baja' | 'media' | 'alta' | 'critica';

export type HydroCause =
  | 'residuos_solidos'
  | 'lluvia_intensa'
  | 'crecida_salado'
  | 'infraestructura';

export type ReportCategory =
  | 'boca_tormenta_obstruida'
  | 'calle_anegada'
  | 'desborde_desague'
  | 'corte_transito_servicios';

export type BlockedServiceId =
  | 'peatones'
  | 'transito_particular'
  | 'recoleccion_residuos'
  | 'transporte_mercaderias'
  | 'comercios_vecinos';

export type ReportStatus = 'pendiente' | 'verificado' | 'resuelto';

export interface CriticalPoint {
  id: string;
  title: string;
  neighborhood: Neighborhood;
  category: PointCategory;
  status: PointStatus;
  severity: SeverityLevel;
  cause: HydroCause;
  lat: number;
  lng: number;
  description: string;
  affectedActors: string;
  visibility: 'public';
  updatedByUid: string;
  createdAtMs: number;
  updatedAtMs: number;
  isBaselineSeed?: boolean;
}

export interface CitizenReport {
  id: string;
  authorUid: string;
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
  status: ReportStatus;
  visibility: 'public';
  createdAtMs: number;
  updatedAtMs: number;
  isBaselineSeed?: boolean;
}

export const CATEGORY_LABELS: Record<PointCategory, string> = {
  boca_tormenta: 'Boca de tormenta',
  anegamiento: 'Punto de anegamiento',
  estacion_bombeo: 'Estación de bombeo / reservorio',
  desague_pluvial: 'Desagüe pluvial',
};

export const STATUS_LABELS: Record<PointStatus, string> = {
  operativa: 'Operativa',
  obstruida: 'Obstruida',
  critica: 'Crítica',
  en_mantenimiento: 'En mantenimiento',
};

export const SEVERITY_LABELS: Record<SeverityLevel, string> = {
  baja: 'Baja',
  media: 'Media',
  alta: 'Alta',
  critica: 'Crítica',
};

export const CAUSE_LABELS: Record<HydroCause, string> = {
  residuos_solidos: 'Obstrucción por residuos sólidos',
  lluvia_intensa: 'Precipitación de gran intensidad',
  crecida_salado: 'Crecida del río Salado',
  infraestructura: 'Capacidad de desagüe insuficiente',
};

export const REPORT_CATEGORY_LABELS: Record<ReportCategory, string> = {
  boca_tormenta_obstruida: 'Boca de tormenta obstruida',
  calle_anegada: 'Calle / vereda anegada',
  desborde_desague: 'Desborde de desagüe pluvial',
  corte_transito_servicios: 'Interrupción de tránsito o servicios',
};

export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  pendiente: 'Pendiente',
  verificado: 'Verificado',
  resuelto: 'Resuelto',
};

export const BLOCKED_SERVICE_LABELS: Record<BlockedServiceId, string> = {
  peatones: 'Circulación peatonal',
  transito_particular: 'Tránsito particular',
  recoleccion_residuos: 'Camiones recolectores',
  transporte_mercaderias: 'Transporte de mercaderías',
  comercios_vecinos: 'Comercios y frentistas',
};

export const SANTA_FE_WEST_BOUNDS = {
  minLat: -31.72,
  maxLat: -31.55,
  minLng: -60.82,
  maxLng: -60.65,
} as const;
