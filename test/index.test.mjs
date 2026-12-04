import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseImperialMeasurement,
  calculateBoardFeet,
  planLinearStockCuts,
  calculateWholeRollYield,
  calculateWallpaperRolls,
  hoursMinutesToDecimal,
  calculateShiftDuration,
  calculateGarlandLength,
} from '../src/index.mjs';

// --- parseImperialMeasurement (6 tests) ---
test('1. parses whole numbers and decimals', () => {
  assert.equal(parseImperialMeasurement('12'), 12);
  assert.equal(parseImperialMeasurement('6.25'), 6.25);
  assert.equal(parseImperialMeasurement('.5'), 0.5);
  assert.equal(parseImperialMeasurement(8.75), 8.75);
});

test('2. parses mixed US fractions with space or hyphen', () => {
  assert.equal(parseImperialMeasurement('8 1/4'), 8.25);
  assert.equal(parseImperialMeasurement('14-1/4'), 14.25);
  assert.equal(parseImperialMeasurement('60 3/8'), 60.375);
});

test('3. parses simple improper and proper fractions', () => {
  assert.equal(parseImperialMeasurement('5/4'), 1.25);
  assert.equal(parseImperialMeasurement('3/8'), 0.375);
  assert.equal(parseImperialMeasurement('1/16'), 0.0625);
});

test('4. allows zero only when allowZero is true', () => {
  assert.equal(parseImperialMeasurement('0'), null);
  assert.equal(parseImperialMeasurement(0), null);
  assert.equal(parseImperialMeasurement('0', { allowZero: true }), 0);
  assert.equal(parseImperialMeasurement(0, { allowZero: true }), 0);
});

test('5. rejects negative values, zero denominators, and text garbage', () => {
  assert.equal(parseImperialMeasurement('-4'), null);
  assert.equal(parseImperialMeasurement('1/0'), null);
  assert.equal(parseImperialMeasurement('8 1/0'), null);
  assert.equal(parseImperialMeasurement('12 in'), null);
  assert.equal(parseImperialMeasurement(''), null);
  assert.equal(parseImperialMeasurement(null), null);
});

test('6. rejects non-finite numbers and overflow values', () => {
  assert.equal(parseImperialMeasurement(Infinity), null);
  assert.equal(parseImperialMeasurement(NaN), null);
  assert.equal(parseImperialMeasurement(1e9), null);
});

// --- calculateBoardFeet (4 tests) ---
test('7. calculates standard five-board example with allowance and cost', () => {
  const r = calculateBoardFeet({
    groups: [{ thicknessIn: '1', widthIn: '6', lengthFt: '8', quantity: 5 }],
    allowancePercent: 10,
    pricePerBF: 7,
  });
  assert.equal(r.baseBoardFeet, 20);
  assert.equal(r.allowanceBoardFeet, 2);
  assert.equal(r.totalBoardFeet, 22);
  assert.equal(r.baseCost, 140);
  assert.equal(r.totalCost, 154);
});

test('8. handles mixed quarter-sawn fractions across multiple board groups', () => {
  const r = calculateBoardFeet({
    groups: [
      { thicknessIn: '5/4', widthIn: '8', lengthFt: '8', quantity: 3 },
      { thicknessIn: '8/4', widthIn: '6', lengthFt: '10', quantity: 2 },
    ],
    allowancePercent: 0,
    pricePerBF: null,
  });
  assert.equal(r.totalBoards, 5);
  assert.equal(r.baseBoardFeet, 40);
  assert.equal(r.baseCost, null);
});

test('9. keeps zero price distinct from omitted price', () => {
  const r = calculateBoardFeet({
    groups: [{ thicknessIn: 1, widthIn: 12, lengthFt: 1, quantity: 1 }],
    pricePerBF: 0,
  });
  assert.equal(r.baseBoardFeet, 1);
  assert.equal(r.baseCost, 0);
});

test('10. rejects empty groups, fractional quantities, and invalid allowance', () => {
  assert.equal(calculateBoardFeet({ groups: [] }), null);
  assert.equal(calculateBoardFeet({ groups: [{ thicknessIn: 1, widthIn: 6, lengthFt: 8, quantity: 1.5 }] }), null);
  assert.equal(calculateBoardFeet({ groups: [{ thicknessIn: 1, widthIn: 6, lengthFt: 8, quantity: 1 }], allowancePercent: 120 }), null);
  assert.equal(calculateBoardFeet({ groups: [{ thicknessIn: 1, widthIn: 6, lengthFt: 8, quantity: 1 }], pricePerBF: -1 }), null);
});

// --- planLinearStockCuts (4 tests) ---
test('11. packs baseboard cuts into whole stock lengths with saw kerf', () => {
  const r = planLinearStockCuts({
    requiredPiecesIn: [48, 48, 30, 30, 30],
    stockLengthIn: 96,
    kerfIn: 0.125,
  });
  assert.equal(r.boardsNeeded, 3);
  assert.equal(r.totalRequiredIn, 186);
  assert.equal(r.totalStockIn, 288);
});

test('12. exact fit with zero kerf fits two 48-inch pieces on one 96-inch board', () => {
  const r = planLinearStockCuts({
    requiredPiecesIn: [48, 48],
    stockLengthIn: 96,
    kerfIn: 0,
  });
  assert.equal(r.boardsNeeded, 1);
  assert.equal(r.totalOffcutIn, 0);
});

test('13. kerf pushes exact-sum pieces onto a second board', () => {
  const r = planLinearStockCuts({
    requiredPiecesIn: [48, 48],
    stockLengthIn: 96,
    kerfIn: 0.125,
  });
  assert.equal(r.boardsNeeded, 2);
});

test('14. rejects a cut longer than stock length or empty list', () => {
  assert.equal(planLinearStockCuts({ requiredPiecesIn: [100], stockLengthIn: 96 }), null);
  assert.equal(planLinearStockCuts({ requiredPiecesIn: [], stockLengthIn: 96 }), null);
});

// --- calculateWholeRollYield (4 tests) ---
test('15. calculates whole shelf liner cuts without joining offcuts', () => {
  const r = calculateWholeRollYield({
    surfaceWidthIn: 18,
    surfaceLengthIn: 30,
    surfaceCount: 5,
    rollWidthIn: 20,
    rollLengthIn: 84,
  });
  assert.equal(r.fits, true);
  assert.equal(r.piecesPerRoll, 2);
  assert.equal(r.rollsNeeded, 3);
  assert.equal(r.leftoverPerFullRollIn, 24);
  assert.equal(r.lastRollLeftoverIn, 54);
});

test('16. detects when a roll is too narrow for seamless coverage', () => {
  const r = calculateWholeRollYield({
    surfaceWidthIn: 18,
    surfaceLengthIn: 30,
    surfaceCount: 4,
    rollWidthIn: 12,
    rollLengthIn: 240,
  });
  assert.equal(r.fits, false);
  assert.equal(r.rollsNeeded, 0);
});

test('17. rotates surface automatically to maximize whole cuts per roll', () => {
  const r = calculateWholeRollYield({
    surfaceWidthIn: 12,
    surfaceLengthIn: 16,
    surfaceCount: 6,
    rollWidthIn: 18,
    rollLengthIn: 72,
  });
  assert.equal(r.fits, true);
  assert.equal(r.cutLengthIn, 12);
  assert.equal(r.piecesPerRoll, 6);
  assert.equal(r.rollsNeeded, 1);
});

test('18. rejects invalid surface count in roll yield', () => {
  assert.equal(calculateWholeRollYield({ surfaceWidthIn: 12, surfaceLengthIn: 24, surfaceCount: 0, rollWidthIn: 20, rollLengthIn: 144 }), null);
});

// --- calculateWallpaperRolls (3 tests) ---
test('19. counts full wallpaper strips without pattern repeat', () => {
  const r = calculateWallpaperRolls({
    wallWidthIn: 108,
    wallHeightIn: 96,
    rollWidthIn: 20.5,
    rollLengthFt: 16.5,
    patternRepeatIn: 0,
    trimIn: 4,
  });
  assert.equal(r.stripsNeeded, 6);
  assert.equal(r.cutLengthIn, 100);
  assert.equal(r.stripsPerRoll, 1);
  assert.equal(r.rollsNeeded, 6);
});

test('20. accounts for straight-match pattern repeat and lead reserve', () => {
  const r = calculateWallpaperRolls({
    wallWidthIn: 108,
    wallHeightIn: 96,
    rollWidthIn: 20.5,
    rollLengthFt: 27,
    patternRepeatIn: 12,
    trimIn: 4,
  });
  assert.equal(r.cutLengthIn, 108);
  assert.equal(r.stripsPerRoll, 2);
  assert.equal(r.rollsNeeded, 3);
});

test('21. returns null when roll is too short for one wall strip', () => {
  assert.equal(calculateWallpaperRolls({ wallWidthIn: 108, wallHeightIn: 120, rollWidthIn: 20.5, rollLengthFt: 8, patternRepeatIn: 0 }), null);
});

// --- hoursMinutesToDecimal & calculateShiftDuration (4 tests) ---
test('22. converts hours and minutes to exact decimal hours without losing time', () => {
  const r = hoursMinutesToDecimal(7, 45);
  assert.equal(r.totalMinutes, 465);
  assert.equal(r.exactDecimal, 7.75);
  assert.equal(r.decimal2, 7.75);

  const repeating = hoursMinutesToDecimal(7, 23);
  assert.equal(repeating.decimal4, 7.3833);
  assert.equal(repeating.decimal2, 7.38);
});

test('23. rejects out-of-range minutes or negative hours', () => {
  assert.equal(hoursMinutesToDecimal(8, 60), null);
  assert.equal(hoursMinutesToDecimal(-1, 15), null);
  assert.equal(hoursMinutesToDecimal(4, 15.5), null);
});

test('24. calculates overnight shift duration across midnight minus unpaid break', () => {
  const r = calculateShiftDuration({ startHHMM: '22:00', endHHMM: '06:00', unpaidBreakMinutes: 30 });
  assert.equal(r.crossesMidnight, true);
  assert.equal(r.elapsedMinutes, 480);
  assert.equal(r.netMinutes, 450);
  assert.equal(r.hours, 7);
  assert.equal(r.minutes, 30);
  assert.equal(r.decimal2, 7.5);
});

test('25. rejects identical start/end shift times or break exceeding shift length', () => {
  assert.equal(calculateShiftDuration({ startHHMM: '09:00', endHHMM: '09:00', unpaidBreakMinutes: 0 }), null);
  assert.equal(calculateShiftDuration({ startHHMM: '09:00', endHHMM: '10:00', unpaidBreakMinutes: 90 }), null);
  assert.equal(calculateShiftDuration({ startHHMM: '25:00', endHHMM: '06:00', unpaidBreakMinutes: 0 }), null);
});

// --- calculateGarlandLength (2 tests) ---
test('26. calculates mantel garland length and 6 ft / 9 ft strand counts', () => {
  const r = calculateGarlandLength({ spanIn: '60', sideDropIn: '18', swagMultiplier: 1.15 });
  assert.equal(r.totalInches, 105);
  assert.equal(r.totalFeet, 8.75);
  assert.equal(r.sections9Ft, 1);
  assert.equal(r.sections6Ft, 2);
});

test('27. rejects invalid garland multiplier or nonpositive span', () => {
  assert.equal(calculateGarlandLength({ spanIn: '0', sideDropIn: '12', swagMultiplier: 1.15 }), null);
  assert.equal(calculateGarlandLength({ spanIn: '60', sideDropIn: '12', swagMultiplier: 0.5 }), null);
});
