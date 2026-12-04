// Zero-dependency US imperial, building, home-fit, and shift duration math.

function roundTo(n, decimals = 4) {
  const f = 10 ** decimals;
  return Math.round((n + Number.EPSILON) * f) / f;
}

/**
 * Parse positive whole numbers, decimals, simple fractions ("5/4"), and mixed imperial fractions ("8 1/4", "8-1/4").
 * Returns null for invalid, negative, zero, non-finite, or zero-denominator values.
 */
export function parseImperialMeasurement(input, { allowZero = false, max = 1e7 } = {}) {
  if (typeof input === 'number') {
    if (!Number.isFinite(input) || input > max) return null;
    return (allowZero ? input >= 0 : input > 0) ? input : null;
  }
  if (typeof input !== 'string') return null;
  const text = input.trim();
  if (!text) return null;

  let value = null;
  if (/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) {
    value = Number(text);
  } else {
    const mixed = text.match(/^(\d+)(?:\s+|\s*-\s*)(\d+)\s*\/\s*(\d+)$/);
    const frac = text.match(/^(\d+)\s*\/\s*(\d+)$/);
    if (mixed && Number(mixed[3]) > 0) {
      value = Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]);
    } else if (frac && Number(frac[2]) > 0) {
      value = Number(frac[1]) / Number(frac[2]);
    }
  }

  if (value === null || !Number.isFinite(value) || value > max) return null;
  return (allowZero ? value >= 0 : value > 0) ? value : null;
}

/**
 * Calculate board feet for one or more lumber groups with optional percentage allowance and unit price.
 * Each group: { thicknessIn, widthIn, lengthFt, quantity } (numbers or imperial strings).
 */
export function calculateBoardFeet({ groups, allowancePercent = 0, pricePerBF = null }) {
  if (!Array.isArray(groups) || groups.length === 0 || groups.length > 500) return null;
  if (!Number.isFinite(allowancePercent) || allowancePercent < 0 || allowancePercent > 100) return null;
  if (pricePerBF !== null && (!Number.isFinite(pricePerBF) || pricePerBF < 0)) return null;

  const details = [];
  let baseBoardFeet = 0;
  let totalBoards = 0;

  for (const g of groups) {
    if (!g || typeof g !== 'object') return null;
    const t = parseImperialMeasurement(g.thicknessIn);
    const w = parseImperialMeasurement(g.widthIn);
    const l = parseImperialMeasurement(g.lengthFt);
    const q = g.quantity;
    if (t === null || w === null || l === null || !Number.isSafeInteger(q) || q < 1 || q > 100000) return null;
    const eachBF = (t * w * l) / 12;
    const groupBF = eachBF * q;
    if (!Number.isFinite(eachBF) || !Number.isFinite(groupBF)) return null;
    baseBoardFeet += groupBF;
    totalBoards += q;
    if (!Number.isFinite(baseBoardFeet) || !Number.isSafeInteger(totalBoards)) return null;
    details.push({ eachBF: roundTo(eachBF, 4), groupBF: roundTo(groupBF, 4), quantity: q });
  }

  const allowanceBoardFeet = baseBoardFeet * (allowancePercent / 100);
  const totalBoardFeet = baseBoardFeet + allowanceBoardFeet;
  if (!Number.isFinite(totalBoardFeet)) return null;

  let baseCost = null;
  let totalCost = null;
  if (pricePerBF !== null) {
    baseCost = baseBoardFeet * pricePerBF;
    totalCost = totalBoardFeet * pricePerBF;
    if (!Number.isFinite(baseCost) || !Number.isFinite(totalCost)) return null;
    baseCost = roundTo(baseCost, 2);
    totalCost = roundTo(totalCost, 2);
  }

  return {
    details,
    totalBoards,
    baseBoardFeet: roundTo(baseBoardFeet, 4),
    allowanceBoardFeet: roundTo(allowanceBoardFeet, 4),
    totalBoardFeet: roundTo(totalBoardFeet, 4),
    baseCost,
    totalCost,
  };
}

/**
 * First-Fit Decreasing packing of linear trim/baseboard pieces into whole stock boards, accounting for saw kerf.
 */
export function planLinearStockCuts({ requiredPiecesIn, stockLengthIn, kerfIn = 0.125 }) {
  if (!Array.isArray(requiredPiecesIn) || requiredPiecesIn.length === 0 || requiredPiecesIn.length > 1000) return null;
  const stock = parseImperialMeasurement(stockLengthIn);
  const kerf = parseImperialMeasurement(kerfIn, { allowZero: true, max: 2 });
  if (stock === null || kerf === null) return null;

  const pieces = [];
  for (const raw of requiredPiecesIn) {
    const p = parseImperialMeasurement(raw);
    if (p === null || p > stock) return null;
    pieces.push(p);
  }
  pieces.sort((a, b) => b - a);

  const boards = [];
  for (const piece of pieces) {
    let placed = false;
    for (const board of boards) {
      const needed = piece + (board.cuts.length > 0 ? kerf : 0);
      if (needed <= board.remaining + 1e-9) {
        board.cuts.push(roundTo(piece, 4));
        board.remaining = Math.max(0, roundTo(board.remaining - needed, 4));
        placed = true;
        break;
      }
    }
    if (!placed) {
      boards.push({
        cuts: [roundTo(piece, 4)],
        remaining: Math.max(0, roundTo(stock - piece, 4)),
      });
    }
  }

  const totalRequiredIn = roundTo(pieces.reduce((s, v) => s + v, 0), 4);
  const totalStockIn = roundTo(boards.length * stock, 4);
  const totalOffcutIn = roundTo(boards.reduce((s, b) => s + b.remaining, 0), 4);

  return {
    boardsNeeded: boards.length,
    stockLengthIn: stock,
    kerfIn: kerf,
    totalRequiredIn,
    totalStockIn,
    totalOffcutIn,
    boards,
  };
}

/**
 * Calculate whole-piece seamless roll yield for identical rectangular shelves or drawers.
 * Returns null for invalid input or { fits: false } when no single seamless piece fits the roll.
 */
export function calculateWholeRollYield({ surfaceWidthIn, surfaceLengthIn, surfaceCount, rollWidthIn, rollLengthIn }) {
  const sw = parseImperialMeasurement(surfaceWidthIn);
  const sl = parseImperialMeasurement(surfaceLengthIn);
  const rw = parseImperialMeasurement(rollWidthIn);
  const rl = parseImperialMeasurement(rollLengthIn);
  if (sw === null || sl === null || rw === null || rl === null) return null;
  if (!Number.isSafeInteger(surfaceCount) || surfaceCount < 1 || surfaceCount > 10000) return null;

  const candidates = [];
  if (rw >= sw && rl >= sl) candidates.push({ acrossIn: sw, cutIn: sl });
  if (rw >= sl && rl >= sw) candidates.push({ acrossIn: sl, cutIn: sw });

  if (candidates.length === 0) {
    return {
      fits: false,
      rollsNeeded: 0,
      piecesPerRoll: 0,
      cutLengthIn: 0,
      acrossWidthIn: 0,
      leftoverPerFullRollIn: rl,
      lastRollLeftoverIn: rl,
    };
  }

  const best = candidates
    .map(c => ({
      ...c,
      piecesPerRoll: Math.floor((rl + 1e-9) / c.cutIn),
    }))
    .sort((a, b) => b.piecesPerRoll - a.piecesPerRoll || a.cutIn - b.cutIn)[0];

  const rollsNeeded = Math.ceil(surfaceCount / best.piecesPerRoll);
  const fullRollLeftover = roundTo(rl - best.piecesPerRoll * best.cutIn, 4);
  const piecesOnLastRoll = surfaceCount - (rollsNeeded - 1) * best.piecesPerRoll;
  const lastRollLeftover = roundTo(rl - piecesOnLastRoll * best.cutIn, 4);

  return {
    fits: true,
    rollsNeeded,
    piecesPerRoll: best.piecesPerRoll,
    cutLengthIn: best.cutIn,
    acrossWidthIn: best.acrossIn,
    leftoverPerFullRollIn: fullRollLeftover,
    lastRollLeftoverIn: lastRollLeftover,
  };
}

/**
 * Estimate wallpaper rolls for a rectangular wall using full-height strips and straight-match pattern repeat.
 */
export function calculateWallpaperRolls({
  wallWidthIn,
  wallHeightIn,
  rollWidthIn,
  rollLengthFt,
  patternRepeatIn = 0,
  trimIn = 4,
}) {
  const ww = parseImperialMeasurement(wallWidthIn);
  const wh = parseImperialMeasurement(wallHeightIn);
  const rw = parseImperialMeasurement(rollWidthIn);
  const rlFt = parseImperialMeasurement(rollLengthFt);
  const repeat = parseImperialMeasurement(patternRepeatIn, { allowZero: true });
  const trim = parseImperialMeasurement(trimIn, { allowZero: true });
  if (ww === null || wh === null || rw === null || rlFt === null || repeat === null || trim === null) return null;

  const minCutIn = wh + trim;
  const cutLengthIn = repeat > 0 ? Math.ceil(minCutIn / repeat - 1e-10) * repeat : minCutIn;
  const usableRollIn = rlFt * 12 - repeat;
  if (usableRollIn < cutLengthIn) return null;

  const stripsPerRoll = Math.floor(usableRollIn / cutLengthIn + 1e-10);
  const stripsNeeded = Math.ceil(ww / rw - 1e-10);
  const rollsNeeded = Math.ceil(stripsNeeded / stripsPerRoll);

  return {
    stripsNeeded,
    cutLengthIn: roundTo(cutLengthIn, 4),
    stripsPerRoll,
    rollsNeeded,
  };
}

/**
 * Convert nonnegative whole hours and 0–59 whole minutes into exact decimal hours without premature rounding.
 */
export function hoursMinutesToDecimal(hours, minutes) {
  if (!Number.isSafeInteger(hours) || hours < 0 || hours > 100000) return null;
  if (!Number.isSafeInteger(minutes) || minutes < 0 || minutes > 59) return null;
  const totalMinutes = hours * 60 + minutes;
  const exactDecimal = totalMinutes / 60;
  return {
    totalMinutes,
    exactDecimal,
    decimal4: roundTo(exactDecimal, 4),
    decimal2: roundTo(exactDecimal, 2),
  };
}

/**
 * Calculate shift duration across same-day or overnight shifts (HH:MM 24-hour format) minus unpaid break minutes.
 */
export function calculateShiftDuration({ startHHMM, endHHMM, unpaidBreakMinutes = 0 }) {
  const timeRe = /^([01]\d|2[0-3]):([0-5]\d)$/;
  if (typeof startHHMM !== 'string' || typeof endHHMM !== 'string') return null;
  const sm = startHHMM.trim().match(timeRe);
  const em = endHHMM.trim().match(timeRe);
  if (!sm || !em) return null;
  if (!Number.isSafeInteger(unpaidBreakMinutes) || unpaidBreakMinutes < 0) return null;

  const startMin = Number(sm[1]) * 60 + Number(sm[2]);
  const endMin = Number(em[1]) * 60 + Number(em[2]);
  if (startMin === endMin) return null;

  const crossesMidnight = endMin < startMin;
  const elapsedMinutes = endMin - startMin + (crossesMidnight ? 1440 : 0);
  if (unpaidBreakMinutes > elapsedMinutes) return null;

  const netMinutes = elapsedMinutes - unpaidBreakMinutes;
  return {
    crossesMidnight,
    elapsedMinutes,
    unpaidBreakMinutes,
    netMinutes,
    hours: Math.floor(netMinutes / 60),
    minutes: netMinutes % 60,
    decimal4: roundTo(netMinutes / 60, 4),
    decimal2: roundTo(netMinutes / 60, 2),
  };
}

/**
 * Calculate decorative garland length and standard US 6 ft / 9 ft section counts.
 */
export function calculateGarlandLength({ spanIn, sideDropIn = 0, swagMultiplier = 1.15 }) {
  const span = parseImperialMeasurement(spanIn);
  const drop = parseImperialMeasurement(sideDropIn, { allowZero: true });
  if (span === null || drop === null) return null;
  if (!Number.isFinite(swagMultiplier) || swagMultiplier < 1 || swagMultiplier > 3) return null;

  const totalInches = Math.round(span * swagMultiplier + 2 * drop);
  const totalFeet = roundTo(totalInches / 12, 2);
  const sections9Ft = Math.ceil(totalFeet / 9);
  const sections6Ft = Math.ceil(totalFeet / 6);

  return {
    totalInches,
    totalFeet,
    sections9Ft,
    sections6Ft,
  };
}
