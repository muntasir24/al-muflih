export type BaseMapCode = "M1" | "M2" | "M3" | "M4" | "M5" | "M6" | "M7";

export type OverlayCode = "O1" | "O2" | "O3" | "O4" | "O5" | "O6";

export type MapTemplateCode = BaseMapCode | OverlayCode;

export type MapSessionMode = "daily_15m" | "emergency_5m" | "exam_sim_15m";

export type MapAttemptKind =
  | "cold_warmup"
  | "target_drill"
  | "interleaved_gauntlet"
  | "neon_photo_audit"
  | "exam_prompt_sim";

export type MapScaffoldKind =
  | "grid_crosshair"
  | "four_dots"
  | "blank_paper"
  | "direct_ink"
  | "exam_box_labels"
  | "cold_prompt";

export type MapLabelLanguage = "bn" | "en";

/**
 * Cepeda et al. (2008) 5-Slot Physical Leitner Envelope lags (days):
 * Slot 1 = +2d, Slot 2 = +4d, Slot 3 = +7d, Slot 4 = +14d, Slot 5 = +21d steady-state.
 */
export const CEPEDA_LEITNER_SLOTS = [2, 4, 7, 14, 21] as const;

export interface MapPhaseSpec {
  phaseNumber: 1 | 2 | 3 | 4 | 5;
  titleEn: string;
  titleBn: string;
  monthsLabel: string;
  daysLabel: string;
  startDay: number;
  endDay: number;
  motorStageEn: string;
  motorStageBn: string;
  mapsAndOverlaysEn: string;
  mapsAndOverlaysBn: string;
  scaffoldRuleEn: string;
  scaffoldRuleBn: string;
  krFrequencyLabelEn: string;
  krFrequencyLabelBn: string;
  /** 1 = every draw, 2 = every 2nd, 4 = every 4th, 0 = bandwidth self-audit only */
  krCheckEveryN: number;
  targetSpeedSecs: number;
  drawsPerDay: number;
  phaseTotalDraws: number;
  interleavePct: number;
  graduationBenchmarkEn: string;
  graduationBenchmarkBn: string;
}

export interface MapStrokeStep {
  strokeNumber: number;
  secondsBudget: number;
  instructionEn: string;
  instructionBn: string;
}

export interface BaseMapSpec {
  code: BaseMapCode;
  introDay: number;
  tier: 1 | 2;
  orientation: "portrait_6x8" | "landscape_8x6";
  boxSizeCm: string;
  nameEn: string;
  nameBn: string;
  paperFitEn: string;
  paperFitBn: string;
  relationToUploadsEn: string;
  relationToUploadsBn: string;
  referenceImageUrl: string;
  referenceCaptionEn: string;
  referenceCaptionBn: string;
  secondaryImageUrl?: string;
  secondaryImageLabelEn?: string;
  secondaryImageLabelBn?: string;
  targetExamSpeedLabel: string;
  targetExamMinSecs: number;
  targetExamMaxSecs: number;
  mustShowAnchorsEn: readonly string[];
  mustShowAnchorsBn: readonly string[];
  antiTverskyTrapsEn: readonly string[];
  antiTverskyTrapsBn: readonly string[];
  lockedStrokes: readonly MapStrokeStep[];
  examLabelsEn: readonly string[];
  examLabelsBn: readonly string[];
  analyticalCaptionEn: string;
  analyticalCaptionBn: string;
  proseAnchorEn: string;
  proseAnchorBn: string;
  auditCheckpoints: readonly string[];
}

export interface OverlaySpec {
  code: OverlayCode;
  introDay: number;
  compatibleBases: readonly BaseMapCode[];
  nameEn: string;
  nameBn: string;
  targetOverlaySecs: number;
  drawStepsEn: readonly string[];
  drawStepsBn: readonly string[];
  keyFactsEn: readonly string[];
  keyFactsBn: readonly string[];
}

export interface BangladeshAnchorPoint {
  id: string;
  nameEn: string;
  nameBn: string;
  xPct: number;
  yPct: number;
  geodetic: string;
  isConcavity: boolean;
  eastOf92E: boolean;
  drawingRoleEn: string;
  drawingRoleBn: string;
}

export interface CadreAuditDefectSpec {
  id: string;
  imageLabel: string;
  upgradesTo: string;
  scopeEn: string;
  strengthsEn: string;
  errorsToFixEn: string;
  errorsToFixBn: string;
  upgrade30sEn: string;
  upgrade30sBn: string;
}

export interface ColdBcsPromptSpec {
  id: string;
  paper: "BA_10" | "IA_15" | "IA_4";
  marks: number;
  timeBudgetLabel: string;
  shouldDrawMap: boolean;
  recommendedBase: BaseMapCode | null;
  recommendedOverlay: OverlayCode | null;
  promptEn: string;
  promptBn: string;
  modelProseAnchorEn: string;
  modelProseAnchorBn: string;
  returnOnTimeNoteEn: string;
  returnOnTimeNoteBn: string;
}

export interface ExamTimeEconomicsRow {
  labelEn: string;
  labelBn: string;
  budgetDescEn: string;
  freehandPct: number;
  gridPct: number;
}

// ============================================================================
// RUNTIME DATABASE & API DTO TYPES
// ============================================================================

export interface MapUserProgressDTO {
  setupTransparentOverlaysDone: boolean;
  setupBlankSheetsPenDone: boolean;
  setupLeitnerEnvelopeDone: boolean;
  cadreAuditFixesReviewed: Record<string, boolean>;
  phaseGraduationsPassed: Record<string, boolean>;
  preferredLabelLanguage: MapLabelLanguage;
}

export interface MapCardDTO {
  id: string;
  templateCode: MapTemplateCode;
  templateKind: "base" | "overlay";
  unlocked: boolean;
  unlockedLogDate: string | null;
  acquisitionDaysDone: number;
  leitnerSlot: number;
  nextDueLogDate: string;
  totalDraws: number;
  passedDraws: number;
  bestTimeSecs: number | null;
  lastTimeSecs: number | null;
  lastPracticedDate: string | null;
  overlayReady: boolean;
  lastDriftNote: string | null;
}

export interface MapDailyLogDTO {
  logDate: string;
  sessionMode: MapSessionMode;
  activePhaseNumber: 1 | 2 | 3 | 4 | 5;
  targetMapCode: BaseMapCode;
  targetOverlayCode: OverlayCode | null;
  coldDueMapsAttempted: number;
  coldDueMapsPassed: number;
  block1Done: boolean;
  targetDrawsCount: number;
  krChecksCount: number;
  bendDrillRepeated5x: boolean;
  noTracingHonored: boolean;
  block2Done: boolean;
  gauntletMapCodes: MapTemplateCode[];
  gauntletTimesSecs: number[];
  block3Done: boolean;
  oneLineErrorLog: string | null;
  tomorrowFixNote: string | null;
  neonAuditDone: boolean;
  block4Done: boolean;
  emergencyColdDueDone: boolean;
  emergencyQuickM1Done: boolean;
}

export interface MapAttemptDTO {
  id: string;
  logDate: string;
  templateCode: MapTemplateCode;
  overlayCode: OverlayCode | null;
  attemptKind: MapAttemptKind;
  phaseNumber: number;
  durationSecs: number;
  targetCeilingSecs: number;
  passedSpeed: boolean;
  passedAccuracy: boolean;
  krChecked: boolean;
  scaffoldUsed: MapScaffoldKind;
  proportionScore4: number | null;
  factualScore4: number | null;
  presentationScore4: number | null;
  totalScore12: number | null;
  tverskyWarnings: string[];
  factualFixes: string[];
  oneLineErrorLog: string | null;
  tomorrowBendDrill: string | null;
  promptTitle: string | null;
  source: "manual" | "neon_paste";
  createdAt: string;
}

export interface MapCampaignInfo {
  isPreCampaign: boolean;
  daysUntilStart: number;
  campaignDay: number;
  phase: MapPhaseSpec;
}

export interface MapStatsDTO {
  totalDraws: number;
  targetTotalDraws: number;
  estimatedHours: number;
  targetTotalHours: number;
  unlockedBaseCount: number;
  unlockedOverlayCount: number;
  dueCardsCount: number;
  slot5MasteredCount: number;
  sub30MapsCount: number;
  avgDurationSecs: number | null;
  physicalOverlaysReadyCount: number;
  cadreAuditReviewedCount: number;
  activeDaysCount: number;
}

export interface MapGeoLine {
  id: string;
  axis: "lat" | "lon";
  posPct: number;
  labelEn: string;
  labelBn: string;
  kind: "grid" | "tropic" | "equator" | "meridian";
}

export interface MapGeoPoint {
  id: string;
  xPct: number;
  yPct: number;
  labelEn: string;
  labelBn: string;
}

export interface MapGeoGuideSpec {
  extentLatEn: string;
  extentLonEn: string;
  lines: readonly MapGeoLine[];
  points: readonly MapGeoPoint[];
  notesEn: readonly string[];
  notesBn: readonly string[];
}

export interface ScheduledDailyMapTarget {
  mapCode: BaseMapCode;
  overlayCode: OverlayCode | null;
  reasonEn: string;
  reasonBn: string;
  scheduleBadge: string;
  nextScheduledEn: string | null;
  nextScheduledBn: string | null;
}

export interface MapWorkspacePayload {
  todayLogical: string;
  campaignStartDate: string;
  campaign: MapCampaignInfo;
  scheduledTarget: ScheduledDailyMapTarget;
  userProgress: MapUserProgressDTO;
  dailyLog: MapDailyLogDTO;
  baseCards: MapCardDTO[];
  overlayCards: MapCardDTO[];
  dueCards: MapCardDTO[];
  recentAttempts: MapAttemptDTO[];
  stats: MapStatsDTO;
}

export interface ParsedNeonMapAudit {
  mapCode: BaseMapCode;
  overlayCode: OverlayCode | null;
  durationSecs: number;
  proportionScore4: number;
  factualScore4: number;
  presentationScore4: number;
  totalScore12: number;
  passedSpeed: boolean;
  passedAccuracy: boolean;
  recommendedAction: "advance" | "reset_slot1";
  tverskyWarnings: string[];
  factualFixes: string[];
  praiseBn: string;
  oneLineErrorLog: string;
  tomorrowBendDrill: string;
  rawSummary: string;
  parseSource: "marker" | "fence" | "pipe";
}
