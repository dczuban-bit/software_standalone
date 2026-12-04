const DECIMAL_PATTERN =
  /^([+-]?)(\d+)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/;
const MAX_DECIMAL_DIGITS = 1000;
const MAX_DECIMAL_SCALE = 1000;

interface ParsedDecimal {
  coefficient: bigint;
  scale: number;
}

function parseDecimal(value: string | number): ParsedDecimal {
  if (typeof value === "number" && !Number.isFinite(value)) {
    throw new Error("Financial values must be finite decimals.");
  }

  const text = String(value).trim();
  const match = DECIMAL_PATTERN.exec(text);

  if (!match) {
    throw new Error(`Invalid financial decimal: ${text}`);
  }

  const sign = match[1] === "-" ? -1n : 1n;
  const integerPart = match[2];
  const fractionalPart = match[3] ?? "";
  const exponent = Number(match[4] ?? "0");

  if (
    !Number.isSafeInteger(exponent) ||
    Math.abs(exponent) > MAX_DECIMAL_SCALE
  ) {
    throw new Error("Financial decimal exponent is out of range.");
  }

  let digits = `${integerPart}${fractionalPart}`;
  let scale = fractionalPart.length - exponent;

  if (digits.length > MAX_DECIMAL_DIGITS) {
    throw new Error("Financial decimal has too many digits.");
  }

  if (scale < 0) {
    digits += "0".repeat(-scale);
    scale = 0;
  }

  if (scale > MAX_DECIMAL_SCALE) {
    throw new Error("Financial decimal scale is out of range.");
  }

  let coefficient = sign * BigInt(digits);

  while (scale > 0 && coefficient % 10n === 0n) {
    coefficient /= 10n;
    scale--;
  }

  return { coefficient, scale };
}

function formatDecimal({ coefficient, scale }: ParsedDecimal): string {
  if (coefficient === 0n) return "0";

  const negative = coefficient < 0n;
  let digits = (negative ? -coefficient : coefficient).toString();

  if (scale > 0) {
    digits = digits.padStart(scale + 1, "0");
    const decimalIndex = digits.length - scale;
    digits = `${digits.slice(0, decimalIndex)}.${digits.slice(decimalIndex)}`;
  }

  return `${negative ? "-" : ""}${digits}`;
}

export function canonicalizeDecimal(value: string | number): string {
  return formatDecimal(parseDecimal(value));
}

export function subtractDecimals(
  minuend: string,
  subtrahend: string,
): string {
  const left = parseDecimal(minuend);
  const right = parseDecimal(subtrahend);
  const scale = Math.max(left.scale, right.scale);
  const leftCoefficient =
    left.coefficient * 10n ** BigInt(scale - left.scale);
  const rightCoefficient =
    right.coefficient * 10n ** BigInt(scale - right.scale);

  return formatDecimal({
    coefficient: leftCoefficient - rightCoefficient,
    scale,
  });
}

export function decimalToNumber(value: string): number {
  const result = Number(value);

  if (!Number.isFinite(result)) {
    throw new Error(`Financial decimal is outside numeric range: ${value}`);
  }

  return result;
}
