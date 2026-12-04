# everyday-building-math

Zero-dependency JavaScript/ESM library (with TypeScript declarations) for US imperial fraction parsing, lumber board-foot lists, linear stock cut packing, seamless roll-yield planning, wallpaper strip counting with pattern repeat, overnight shift duration math, and holiday garland sizing.

## Install

```bash
npm install everyday-building-math
```

## Quick Examples

```js
import {
  parseImperialMeasurement,
  calculateBoardFeet,
  planLinearStockCuts,
  calculateWholeRollYield,
  calculateWallpaperRolls,
  hoursMinutesToDecimal,
  calculateShiftDuration,
  calculateGarlandLength,
} from 'everyday-building-math';

// 1. Parse US imperial measurements and mixed fractions
parseImperialMeasurement('8 1/4'); // 8.25
parseImperialMeasurement('5/4');   // 1.25

// 2. Lumber board feet with separate allowance and unit cost
calculateBoardFeet({
  groups: [{ thicknessIn: '1', widthIn: '6', lengthFt: '8', quantity: 5 }],
  allowancePercent: 10,
  pricePerBF: 7,
});
// -> { baseBoardFeet: 20, allowanceBoardFeet: 2, totalBoardFeet: 22, baseCost: 140, totalCost: 154, ... }

// 3. Linear trim/baseboard packing into whole stock boards with kerf
planLinearStockCuts({
  requiredPiecesIn: [48, 48, 30, 30, 30],
  stockLengthIn: 96,
  kerfIn: 0.125,
});
// -> { boardsNeeded: 3, totalRequiredIn: 186, totalStockIn: 288, ... }

// 4. Whole-piece seamless roll yield (shelf liner / drawer liner)
calculateWholeRollYield({
  surfaceWidthIn: 18,
  surfaceLengthIn: 30,
  surfaceCount: 5,
  rollWidthIn: 20,
  rollLengthIn: 84,
});
// -> { fits: true, rollsNeeded: 3, piecesPerRoll: 2, leftoverPerFullRollIn: 24, ... }

// 5. Wallpaper rolls with straight-match pattern repeat
calculateWallpaperRolls({
  wallWidthIn: 108,
  wallHeightIn: 96,
  rollWidthIn: 20.5,
  rollLengthFt: 27,
  patternRepeatIn: 12,
});
// -> { stripsNeeded: 6, cutLengthIn: 108, stripsPerRoll: 2, rollsNeeded: 3 }

// 6. Decimal hours and overnight shift durations
hoursMinutesToDecimal(7, 45);
// -> { totalMinutes: 465, exactDecimal: 7.75, decimal4: 7.75, decimal2: 7.75 }

calculateShiftDuration({ startHHMM: '22:00', endHHMM: '06:00', unpaidBreakMinutes: 30 });
// -> { crossesMidnight: true, netMinutes: 450, hours: 7, minutes: 30, decimal2: 7.5, ... }

// 7. Decorative garland length and US 6 ft / 9 ft strand counts
calculateGarlandLength({ spanIn: '60', sideDropIn: '18', swagMultiplier: 1.15 });
// -> { totalInches: 105, totalFeet: 8.75, sections9Ft: 1, sections6Ft: 2 }
```

## Interactive Web Calculators (Live Demos)

Each formula in this package powers a free, browser-based calculator and worked guide on **Alex Everyday Finds**:

| Function | Interactive Web Calculator |
| --- | --- |
| `calculateBoardFeet` | [Board Foot Calculator: Lumber List & Cost](https://alexeverydayfinds.com/diy/board-foot-calculator/) |
| `planLinearStockCuts` | [Baseboard Stock-Length Cut Planner](https://alexeverydayfinds.com/diy/baseboard-stock-length-planner/) |
| `calculateWholeRollYield` | [Shelf Liner Roll & Whole-Cut Calculator](https://alexeverydayfinds.com/home/how-much-shelf-liner-to-buy/) |
| `calculateWallpaperRolls` | [Wallpaper Roll & Pattern Repeat Calculator](https://alexeverydayfinds.com/diy/wallpaper-roll-calculator-pattern-repeat/) |
| `hoursMinutesToDecimal` | [Hours and Minutes to Decimal Hours Chart](https://alexeverydayfinds.com/digital/hours-minutes-to-decimal-hours/) |
| `calculateShiftDuration` | [Free Work Time Report Template & PDF Builder](https://alexeverydayfinds.com/digital/free-time-report-template-pdf/) |
| `calculateGarlandLength` | [Fireplace Mantel Garland Length Calculator](https://alexeverydayfinds.com/gifts/mantel-garland-length-guide/) |

## Running Tests

```bash
npm test
```

## License

MIT © 2026 [Alex Everyday Finds](https://alexeverydayfinds.com/diy/)
