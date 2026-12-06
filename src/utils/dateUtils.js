/** Small date helpers (no external date library needed). */

/** "2026-12-03" in the user's LOCAL time zone. */
export function toDateKey(dateInput) {
  const d = new Date(dateInput);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isToday(dateInput) {
  return toDateKey(dateInput) === toDateKey(new Date());
}

/** "Dec 3, 2026, 7:05 PM" */
export function formatDateTime(dateInput) {
  return new Date(dateInput).toLocaleString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/** "7:05 PM" */
export function formatTime(dateInput) {
  return new Date(dateInput).toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' });
}

/** Returns the last `days` dates (oldest first) as Date objects. */
export function lastNDays(days) {
  const result = [];
  const today = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    result.push(d);
  }
  return result;
}
