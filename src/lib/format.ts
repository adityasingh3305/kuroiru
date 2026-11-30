const FORMAT_LABELS: Record<string, string> = {
  TV: "TV",
  TV_SHORT: "TV Short",
  MOVIE: "Movie",
  SPECIAL: "Special",
  OVA: "OVA",
  ONA: "ONA",
  MUSIC: "Music",
};

export function titleCase(s: string | null | undefined) {
  if (!s) return "";
  return s
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function formatLabel(f: string | null) {
  return f ? (FORMAT_LABELS[f] ?? titleCase(f)) : "";
}

export function airStatusColor(status: string | null) {
  switch (status) {
    case "RELEASING":
      return "#00ff00";
    case "FINISHED":
      return "#9d9d9d";
    case "NOT_YET_RELEASED":
      return "#ffd0ad";
    case "CANCELLED":
      return "#ff7a6d";
    default:
      return "#bbdbdf";
  }
}

export function countdown(targetMs: number, now = Date.now()) {
  const diff = targetMs - now;
  if (diff <= 0) return "Airing now";
  const totalMins = Math.floor(diff / 60000);
  if (totalMins < 1) return "< 1m";
  const d = Math.floor(totalMins / 1440);
  const h = Math.floor((totalMins % 1440) / 60);
  const m = totalMins % 60;
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export function timeAgo(ms: number) {
  const s = Math.floor((Date.now() - ms) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}
