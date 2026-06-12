// Small formatting helpers. No dependencies.

export function usd(n: number | null | undefined, compact = false): string {
  if (n === null || n === undefined) return '—'
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
    notation: compact ? 'compact' : 'standard',
  }).format(n)
}

export function pct(n: number | null | undefined): string {
  if (n === null || n === undefined) return '—'
  return `${Math.round(n * 100)}%`
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10)
}

export function parseDate(d: string): Date {
  // Treat date-only strings as local midday to avoid timezone drift.
  if (d.length === 10) return new Date(`${d}T12:00:00`)
  return new Date(d)
}

export function daysBetween(a: string, b: string): number {
  const ms = parseDate(a).getTime() - parseDate(b).getTime()
  return Math.round(ms / (1000 * 60 * 60 * 24))
}

// Days from today. Negative = in the past.
export function daysFromToday(d: string): number {
  return daysBetween(d, todayISO())
}

export function relativeDate(d: string | null): string {
  if (!d) return '—'
  const n = daysFromToday(d)
  if (n === 0) return 'today'
  if (n === 1) return 'tomorrow'
  if (n === -1) return 'yesterday'
  if (n < 0) return `${Math.abs(n)} days ago`
  return `in ${n} days`
}

export function formatDate(d: string | null): string {
  if (!d) return '—'
  return parseDate(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export function fullName(c: { first_name: string; last_name: string }): string {
  return `${c.first_name} ${c.last_name}`.trim()
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('')
}
