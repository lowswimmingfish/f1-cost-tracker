export function formatUSD(amount: number, compact = false): string {
  if (compact) {
    if (amount >= 1_000_000) return `$${(amount / 1_000_000).toFixed(1)}M`;
    if (amount >= 1_000)     return `$${(amount / 1_000).toFixed(0)}K`;
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

export const CATEGORY_LABEL: Record<string, string> = {
  race_operations: "레이스 운영비",
  crash_damage:    "충돌/손상",
  power_unit:      "파워유닛",
  aero_development:"공력 개발",
  logistics:       "물류",
  personnel:       "인건비",
};

export const CATEGORY_COLOR: Record<string, string> = {
  race_operations: "#6b7280",
  crash_damage:    "#ef4444",
  power_unit:      "#f97316",
  aero_development:"#3b82f6",
  logistics:       "#8b5cf6",
  personnel:       "#10b981",
};

export const SOURCE_LABEL: Record<string, string> = {
  official:  "공식",
  reported:  "보도",
  estimated: "추정",
};

export const SOURCE_COLOR: Record<string, string> = {
  official:  "bg-green-500/20 text-green-400",
  reported:  "bg-blue-500/20 text-blue-400",
  estimated: "bg-gray-500/20 text-gray-400",
};

export function countryFlag(iso2: string): string {
  return iso2
    .toUpperCase()
    .split("")
    .map((c) => String.fromCodePoint(0x1f1e6 - 65 + c.charCodeAt(0)))
    .join("");
}
