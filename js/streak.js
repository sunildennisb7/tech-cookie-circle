// Daily streaks. One missed day is forgiven in each week (Monday to Sunday).
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const dayNumber = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
const weekOf = (d) => Math.floor((dayNumber(d) + 3) / 7); // 1 January 1970 was a Thursday

export function streak(days, today = new Date()) {
  const have = new Set(days);
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!have.has(dayKey(d))) d.setDate(d.getDate() - 1); // today is still open
  const forgiven = new Set();
  let count = 0;
  for (let i = 0; i < 1000; i += 1) {
    if (have.has(dayKey(d))) count += 1;
    else if (count === 0 && i > 0) return 0;
    else if (forgiven.has(weekOf(d))) return count;
    else forgiven.add(weekOf(d));
    d.setDate(d.getDate() - 1);
  }
  return count;
}
