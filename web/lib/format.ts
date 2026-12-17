export const pct = (value: number | null | undefined, digits = 1): string => {
  if (value === null || value === undefined || Number.isNaN(value)) return "n/a";
  return `${(value * 100).toFixed(digits)}%`;
};

export const pp = (value: number | null | undefined, digits = 1): string => {
  if (value === null || value === undefined || Number.isNaN(value)) return "n/a";
  return `${(value * 100).toFixed(digits)} pp`;
};

export const num = (value: number | null | undefined, digits = 0): string => {
  if (value === null || value === undefined || Number.isNaN(value)) return "n/a";
  return value.toLocaleString("en-US", { maximumFractionDigits: digits, minimumFractionDigits: digits });
};

export const ms = (value: number | null | undefined): string => {
  if (value === null || value === undefined || Number.isNaN(value)) return "n/a";
  return value >= 1000 ? `${(value / 1000).toFixed(2)} s` : `${Math.round(value)} ms`;
};

export const typeLabel: Record<string, string> = {
  number_or_version: "Số / phiên bản",
  negation: "Phủ định",
  temporal_supersession: "Thay thế theo thời gian",
  entity_change: "Đổi thực thể",
};

export const repoLabel: Record<string, string> = {
  click: "pallets/click",
  "giapha-os": "homielab/giapha-os",
};

export const languageLabel: Record<string, string> = {
  en: "English",
  vi: "Tiếng Việt",
};
