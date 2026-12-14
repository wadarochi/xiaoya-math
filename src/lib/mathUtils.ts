export function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

export function lcm(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return Math.abs(Math.round((a * b) / gcd(a, b)));
}

export function formatFraction(num: number, den: number): string {
  if (den === 0) return '0';
  const sign = num * den < 0 ? '-' : '';
  const n = Math.abs(num);
  const d = Math.abs(den);
  const g = gcd(n, d);
  const sn = n / g;
  const sd = d / g;
  if (sd === 1) return `${sign}${sn}`;
  return `${sign}${sn}/${sd}`;
}

export function formatDecimal(val: number, maxDecimals = 4): string {
  const fixed = val.toFixed(maxDecimals);
  return fixed.replace(/\.?0+$/, '') || '0';
}

function normalizeRemainder(raw: string): string | null {
  const cleaned = raw
    .trim()
    .replace(/\s+/g, '')
    .replace(/……/g, '...')
    .replace(/\.{2,}/g, '...')
    .replace(/余|r|R/g, '...');
  const m = cleaned.match(/^(-?\d+)\.\.\.(\d+)$/);
  if (!m) return null;
  return `${parseInt(m[1], 10)}...${parseInt(m[2], 10)}`;
}

function parseNumericValue(raw: string): number | null {
  const cleaned = raw.trim().replace(/\s+/g, '');
  if (!cleaned) return null;
  // Percentage
  if (cleaned.endsWith('%')) {
    const v = Number(cleaned.slice(0, -1));
    return Number.isFinite(v) ? v / 100 : null;
  }
  // Fraction a/b
  const frac = cleaned.match(/^(-?\d+)\/(-?\d+)$/);
  if (frac) {
    const d = Number(frac[2]);
    if (d === 0) return null;
    return Number(frac[1]) / d;
  }
  // Ratio a:b -> not pure number unless expected is ratio
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function stripTrailingUnits(raw: string): string {
  return raw
    .trim()
    .replace(
      /(平方厘米|平方米|立方厘米|立方米|千米\/时|米\/分|米\/秒|千米|公里|厘米|分米|毫米|小时|分钟|秒|千克|公斤|克|元|角|分|只|个|棵|本|人|辆|条|块|天|岁|种|次|段|页|根|枚|面|米|升|套|份|倍|度|°)$/g,
      '',
    )
    .trim();
}

export function isAnswerEquivalent(userInput: string, expectedAnswer: string): boolean {
  const uRaw = userInput.trim();
  const eRaw = expectedAnswer.trim();
  if (!uRaw) return false;

  // Direct exact match
  if (uRaw === eRaw) return true;

  // Remainder answers like "7余2" or "7...2"
  const eRem = normalizeRemainder(eRaw);
  if (eRem) {
    const uRem = normalizeRemainder(uRaw);
    if (uRem && uRem === eRem) return true;
    // Also accept quotient when remainder is 0
    if (eRem.endsWith('...0') && uRaw === eRem.split('...')[0]) return true;
    return false;
  }

  // Strip optional trailing Chinese units
  const uStripped = stripTrailingUnits(uRaw).replace(/：/g, ':').replace(/／/g, '/');
  const eStripped = stripTrailingUnits(eRaw).replace(/：/g, ':').replace(/／/g, '/');

  if (uStripped === eStripped) return true;

  // Ratio answers like "3:4"
  if (eStripped.includes(':')) {
    const eParts = eStripped.split(':').map((s) => Number(s.trim()));
    const uParts = uStripped.split(':').map((s) => Number(s.trim()));
    if (
      eParts.length === 2 &&
      uParts.length === 2 &&
      eParts.every(Number.isFinite) &&
      uParts.every(Number.isFinite) &&
      eParts[1] !== 0 &&
      uParts[1] !== 0
    ) {
      return Math.abs(eParts[0] / eParts[1] - uParts[0] / uParts[1]) < 1e-6;
    }
    return false;
  }

  // Percentage vs exact percent number (e.g. expected "25%", user enters "25%" or "0.25")
  if (eStripped.endsWith('%')) {
    const eNum = parseNumericValue(eStripped);
    const uNum = parseNumericValue(uStripped);
    if (eNum !== null && uNum !== null && Math.abs(eNum - uNum) < 1e-5) {
      return true;
    }
    // Also if question asked "等于百分之几" and expected is "25%"
    const ePlain = Number(eStripped.slice(0, -1));
    const uPlain = Number(uStripped);
    if (Number.isFinite(ePlain) && Number.isFinite(uPlain) && Math.abs(ePlain - uPlain) < 1e-5) {
      return true;
    }
    return false;
  }

  // General numeric or fraction comparison
  const eVal = parseNumericValue(eStripped);
  const uVal = parseNumericValue(uStripped);
  if (eVal !== null && uVal !== null) {
    return Math.abs(eVal - uVal) < 1e-4;
  }

  return false;
}

export function uid(prefix = 'q'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
