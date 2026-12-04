export interface ImperialParseOptions {
  allowZero?: boolean;
  max?: number;
}

export function parseImperialMeasurement(
  input: string | number,
  options?: ImperialParseOptions
): number | null;

export interface LumberGroupInput {
  thicknessIn: number | string;
  widthIn: number | string;
  lengthFt: number | string;
  quantity: number;
}

export interface BoardFootResult {
  details: Array<{ eachBF: number; groupBF: number; quantity: number }>;
  totalBoards: number;
  baseBoardFeet: number;
  allowanceBoardFeet: number;
  totalBoardFeet: number;
  baseCost: number | null;
  totalCost: number | null;
}

export function calculateBoardFeet(params: {
  groups: LumberGroupInput[];
  allowancePercent?: number;
  pricePerBF?: number | null;
}): BoardFootResult | null;

export interface LinearStockPlanResult {
  boardsNeeded: number;
  stockLengthIn: number;
  kerfIn: number;
  totalRequiredIn: number;
  totalStockIn: number;
  totalOffcutIn: number;
  boards: Array<{ cuts: number[]; remaining: number }>;
}

export function planLinearStockCuts(params: {
  requiredPiecesIn: Array<number | string>;
  stockLengthIn: number | string;
  kerfIn?: number | string;
}): LinearStockPlanResult | null;

export interface WholeRollYieldResult {
  fits: boolean;
  rollsNeeded: number;
  piecesPerRoll: number;
  cutLengthIn: number;
  acrossWidthIn: number;
  leftoverPerFullRollIn: number;
  lastRollLeftoverIn: number;
}

export function calculateWholeRollYield(params: {
  surfaceWidthIn: number | string;
  surfaceLengthIn: number | string;
  surfaceCount: number;
  rollWidthIn: number | string;
  rollLengthIn: number | string;
}): WholeRollYieldResult | null;

export interface WallpaperRollsResult {
  stripsNeeded: number;
  cutLengthIn: number;
  stripsPerRoll: number;
  rollsNeeded: number;
}

export function calculateWallpaperRolls(params: {
  wallWidthIn: number | string;
  wallHeightIn: number | string;
  rollWidthIn: number | string;
  rollLengthFt: number | string;
  patternRepeatIn?: number | string;
  trimIn?: number | string;
}): WallpaperRollsResult | null;

export interface DecimalHoursResult {
  totalMinutes: number;
  exactDecimal: number;
  decimal4: number;
  decimal2: number;
}

export function hoursMinutesToDecimal(
  hours: number,
  minutes: number
): DecimalHoursResult | null;

export interface ShiftDurationResult {
  crossesMidnight: boolean;
  elapsedMinutes: number;
  unpaidBreakMinutes: number;
  netMinutes: number;
  hours: number;
  minutes: number;
  decimal4: number;
  decimal2: number;
}

export function calculateShiftDuration(params: {
  startHHMM: string;
  endHHMM: string;
  unpaidBreakMinutes?: number;
}): ShiftDurationResult | null;

export interface GarlandLengthResult {
  totalInches: number;
  totalFeet: number;
  sections9Ft: number;
  sections6Ft: number;
}

export function calculateGarlandLength(params: {
  spanIn: number | string;
  sideDropIn?: number | string;
  swagMultiplier?: number;
}): GarlandLengthResult | null;
