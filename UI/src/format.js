// "2026-09-19" -> "Sat, Sep 19, 2026" (built from parts so the date never shifts a day).
export function formatDate(value) {
  if (!value) return "—";
  const [year, month, day] = String(value).slice(0, 10).split("-").map(Number);
  if (!year || !month || !day) return String(value);
  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

// "19:30:00" -> "7:30 PM ET" (kickoff times are stored in Eastern time).
export function formatTime(value) {
  if (!value) return "TBA";
  const [hours, minutes] = String(value).split(":").map(Number);
  if (Number.isNaN(hours)) return String(value);
  const date = new Date(2000, 0, 1, hours, minutes || 0);
  return `${date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })} ET`;
}

const pluralRules = new Intl.PluralRules("en-US");
export function plural(count, one, other = `${one}s`) {
  return `${count} ${pluralRules.select(count) === "one" ? one : other}`;
}

export function seasonOf(value) {
  const [year, month] = String(value).split("-").map(Number);
  return month >= 7 ? year : year - 1;
}
