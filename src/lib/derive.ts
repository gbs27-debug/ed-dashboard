// The derived layer. Every number here is computed from raw facts in the
// database, never stored. This is the blueprint's "never store a number you can
// calculate" rule made concrete. Change an input and everything here moves.

import type {
  CadenceSetting,
  Contact,
  Database,
  Grant,
  StageConfig,
} from '../data/types'
import { daysFromToday, fullName, todayISO } from './format'

const ACTIVE_STAGES = ['researching', 'contacted', 'in_conversation', 'drafting', 'submitted']

function kpiValue(db: Database, name: string): number | null {
  const k = db.kpis.find((x) => x.name === name)
  return k?.value ?? null
}

// --- Money in ---------------------------------------------------------------

export function raisedYearToDate(db: Database, year = new Date().getFullYear()): number {
  return db.gifts
    .filter((g) => g.received_at.slice(0, 4) === String(year))
    .reduce((sum, g) => sum + g.amount, 0)
}

export function annualGoal(db: Database): number | null {
  // Goal can live as a KPI tile or a goals row; prefer the explicit goal.
  const goal = db.goals.find((g) => g.target_metric === 'dollars')
  return goal?.target_value ?? kpiValue(db, 'Annual revenue goal')
}

// --- Cash and runway --------------------------------------------------------

export function cashRunwayMonths(db: Database): number | null {
  const cash = kpiValue(db, 'Cash on hand')
  const burn = kpiValue(db, 'Avg monthly expenses')
  if (cash === null || !burn) return null
  return cash / burn
}

export function progressToGoal(db: Database): number | null {
  const goal = annualGoal(db)
  if (!goal) return null
  return raisedYearToDate(db) / goal
}

// --- Pipeline ---------------------------------------------------------------

export function activeGrants(db: Database): Grant[] {
  return db.grants.filter((g) => g.is_active && ACTIVE_STAGES.includes(g.stage))
}

export function pipelineValue(db: Database): number {
  return activeGrants(db).reduce((sum, g) => sum + (g.amount_requested ?? 0), 0)
}

export function weightedPipeline(db: Database): number {
  const probByStage = new Map(db.stage_config.map((s) => [s.stage, s.probability]))
  return activeGrants(db).reduce(
    (sum, g) => sum + (g.amount_requested ?? 0) * (probByStage.get(g.stage) ?? 0),
    0,
  )
}

export function grantWinRate(db: Database): number | null {
  const decided = db.grants.filter((g) => g.stage === 'awarded' || g.stage === 'declined' || g.stage === 'reporting')
  const won = decided.filter((g) => g.stage === 'awarded' || g.stage === 'reporting')
  if (decided.length === 0) return null
  return won.length / decided.length
}

export function orderedStages(db: Database): StageConfig[] {
  return [...db.stage_config].sort((a, b) => a.order - b.order)
}

// --- Relationship warmth ----------------------------------------------------

export type Warmth = 'warm' | 'cooling' | 'cold'

export function warmth(contact: Contact, cadence: CadenceSetting[]): Warmth {
  if (!contact.last_contacted_at) return 'cold'
  const days = -daysFromToday(contact.last_contacted_at.slice(0, 10))
  const window = cadence.find((c) => c.contact_type === contact.contact_type)?.followup_days ?? 30
  if (days <= window) return 'warm'
  if (days <= window * 3) return 'cooling'
  return 'cold'
}

// --- Derived followups (the "Needs your attention" panel) -------------------

export type FollowupKind =
  | 'funder_silent'
  | 'decision_overdue'
  | 'report_approaching'
  | 'donor_lapsing'
  | 'contact_cooling'
  | 'task_overdue'
  | 'gift_unacknowledged'

export interface Followup {
  id: string
  kind: FollowupKind
  title: string
  reason: string
  action: string
  severity: 'high' | 'medium' | 'low'
  relatedContactId?: string
  relatedGrantId?: string
  relatedTaskId?: string
}

export function deriveFollowups(db: Database): Followup[] {
  const out: Followup[] = []
  const today = todayISO()
  const year = new Date().getFullYear()
  const cadence = db.cadence_settings

  // 1. Funder/donor contacted with no reply within their cadence window.
  for (const c of db.contacts) {
    if (c.do_not_contact || !c.is_active) continue
    if (c.contact_type === 'board member') continue
    if (!c.last_contacted_at) continue
    const days = -daysFromToday(c.last_contacted_at.slice(0, 10))
    const window = cadence.find((x) => x.contact_type === c.contact_type)?.followup_days ?? 30
    // Treat "no inbound since last outbound" loosely: surface when past window.
    if (days > window && days <= window * 3) {
      out.push({
        id: `silent_${c.id}`,
        kind: 'funder_silent',
        title: `${fullName(c)} is due for follow up`,
        reason: `No contact in ${days} days (cadence is ${window} for ${c.contact_type}).`,
        action: 'Draft a follow up email',
        severity: 'medium',
        relatedContactId: c.id,
      })
    }
  }

  // 2. Grant submitted, past expected decision date.
  for (const g of db.grants) {
    if (g.stage === 'submitted' && g.decision_expected && daysFromToday(g.decision_expected) < 0) {
      out.push({
        id: `decision_${g.id}`,
        kind: 'decision_overdue',
        title: `${g.title}: decision overdue`,
        reason: `Expected by ${g.decision_expected}, no decision logged.`,
        action: 'Log a check in with the funder',
        severity: 'high',
        relatedGrantId: g.id,
      })
    }
  }

  // 3. Awarded grant with a reporting date approaching (within 30 days).
  for (const g of db.grants) {
    if ((g.stage === 'awarded' || g.stage === 'reporting') && g.report_due) {
      const d = daysFromToday(g.report_due)
      if (d >= 0 && d <= 30) {
        out.push({
          id: `report_${g.id}`,
          kind: 'report_approaching',
          title: `${g.title}: report due in ${d} days`,
          reason: `Reporting deadline ${g.report_due}. Missing this damages the funder relationship.`,
          action: 'Create a reporting task',
          severity: d <= 14 ? 'high' : 'medium',
          relatedGrantId: g.id,
        })
      }
    }
  }

  // 4. Donor who gave last year but not this year (lapsing).
  const gaveThisYear = new Set(db.gifts.filter((g) => g.received_at.slice(0, 4) === String(year)).map((g) => g.contact_id))
  const gaveLastYear = db.gifts.filter((g) => g.received_at.slice(0, 4) === String(year - 1))
  const seenLapsing = new Set<string>()
  for (const g of gaveLastYear) {
    if (!g.contact_id || gaveThisYear.has(g.contact_id) || seenLapsing.has(g.contact_id)) continue
    const c = db.contacts.find((x) => x.id === g.contact_id)
    if (!c || c.do_not_contact) continue
    seenLapsing.add(g.contact_id)
    out.push({
      id: `lapsing_${c.id}`,
      kind: 'donor_lapsing',
      title: `${fullName(c)} may be lapsing`,
      reason: `Gave in ${year - 1} but nothing yet in ${year}.`,
      action: 'Create a reconnect task',
      severity: 'medium',
      relatedContactId: c.id,
    })
  }

  // 5. Contact with no interaction in 90 days (cooling), excluding the above.
  for (const c of db.contacts) {
    if (c.do_not_contact || !c.is_active || !c.last_contacted_at) continue
    const days = -daysFromToday(c.last_contacted_at.slice(0, 10))
    if (days > 90 && !out.some((f) => f.relatedContactId === c.id)) {
      out.push({
        id: `cooling_${c.id}`,
        kind: 'contact_cooling',
        title: `${fullName(c)} has gone cold`,
        reason: `No interaction in ${days} days.`,
        action: 'Schedule a touch',
        severity: 'low',
        relatedContactId: c.id,
      })
    }
  }

  // 6. Task past its due date (overdue).
  for (const t of db.tasks) {
    if (t.status === 'open' && t.due_date && t.due_date < today && (!t.snoozed_until || t.snoozed_until < today)) {
      out.push({
        id: `task_${t.id}`,
        kind: 'task_overdue',
        title: `Overdue: ${t.title}`,
        reason: `Due ${t.due_date}.`,
        action: 'Reschedule or complete',
        severity: 'high',
        relatedTaskId: t.id,
      })
    }
  }

  // 7. Gift received but acknowledgment not sent.
  for (const g of db.gifts) {
    if (!g.acknowledgment_sent) {
      const c = g.contact_id ? db.contacts.find((x) => x.id === g.contact_id) : null
      out.push({
        id: `ack_${g.id}`,
        kind: 'gift_unacknowledged',
        title: `Thank ${c ? fullName(c) : 'a donor'} for their gift`,
        reason: `Gift of $${g.amount.toLocaleString()} on ${g.received_at} not yet acknowledged.`,
        action: 'Send acknowledgment',
        severity: 'medium',
        relatedContactId: g.contact_id ?? undefined,
      })
    }
  }

  const rank = { high: 0, medium: 1, low: 2 }
  return out.sort((a, b) => rank[a.severity] - rank[b.severity])
}

// --- Deadlines (mixed: grants, board, compliance, tasks) --------------------

export interface Deadline {
  id: string
  label: string
  date: string
  type: 'grant' | 'report' | 'board' | 'compliance' | 'task'
  daysOut: number
}

export function upcomingDeadlines(db: Database, withinDays = 60): Deadline[] {
  const out: Deadline[] = []
  const push = (id: string, label: string, date: string | null, type: Deadline['type']) => {
    if (!date) return
    const d = daysFromToday(date)
    if (d >= -7 && d <= withinDays) out.push({ id, label, date, type, daysOut: d })
  }

  for (const g of db.grants) {
    if (g.stage === 'drafting' || g.stage === 'submitted') push(`gd_${g.id}`, `${g.title} application`, g.deadline, 'grant')
    if (g.report_due && (g.stage === 'awarded' || g.stage === 'reporting')) push(`gr_${g.id}`, `${g.title} report`, g.report_due, 'report')
  }
  for (const m of db.board_meetings) {
    if (m.status === 'scheduled') push(`bm_${m.id}`, m.title, m.meeting_date, 'board')
  }
  for (const c of db.compliance_items) {
    if (c.status === 'open') push(`ci_${c.id}`, c.name, c.due_date, 'compliance')
  }
  for (const t of db.tasks) {
    if (t.status === 'open') push(`tk_${t.id}`, t.title, t.due_date, 'task')
  }

  return out.sort((a, b) => a.daysOut - b.daysOut)
}

export function tasksDueToday(db: Database) {
  const today = todayISO()
  return db.tasks.filter((t) => t.status === 'open' && t.due_date && t.due_date <= today)
}
