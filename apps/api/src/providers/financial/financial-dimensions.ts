type DimensionValue =
  | string
  | number
  | boolean
  | null
  | DimensionValue[]
  | { [key: string]: DimensionValue };

function normalizeValue(value: unknown): DimensionValue {
  if (typeof value === "string") {
    return value.normalize("NFKC").trim().toLowerCase();
  }

  if (
    value === null ||
    typeof value === "boolean" ||
    typeof value === "number"
  ) {
    if (typeof value === "number" && !Number.isFinite(value)) {
      throw new Error("Dimension values must be finite.");
    }

    return Object.is(value, -0) ? 0 : value;
  }

  if (Array.isArray(value)) {
    return value.map(normalizeValue);
  }

  if (typeof value !== "object") {
    throw new Error("Unsupported financial metric dimension value.");
  }

  const normalized: Record<string, DimensionValue> = {};

  for (const [key, nestedValue] of Object.entries(value)) {
    const normalizedKey = key.normalize("NFKC").trim().toLowerCase();

    if (!normalizedKey || normalizedKey in normalized) {
      throw new Error("Financial metric dimensions contain duplicate keys.");
    }

    normalized[normalizedKey] = normalizeValue(nestedValue);
  }

  return Object.fromEntries(
    Object.entries(normalized).sort(([left], [right]) =>
      left.localeCompare(right),
    ),
  );
}

export function canonicalizeDimensions(
  dimensions: unknown = {},
): string {
  const parsed =
    typeof dimensions === "string"
      ? JSON.parse(dimensions) as unknown
      : dimensions;

  if (
    parsed === null ||
    typeof parsed !== "object" ||
    Array.isArray(parsed)
  ) {
    throw new Error("Financial metric dimensions must be a JSON object.");
  }

  return JSON.stringify(normalizeValue(parsed));
}
