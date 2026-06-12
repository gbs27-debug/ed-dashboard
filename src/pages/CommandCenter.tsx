// The default screen for the ED: one glance at the health of the org and the
// few things that need action today. Every number here is derived live from the
// store, nothing is stored pre-computed.

import { useDb, toggleTask, addTask, updateContact, markGiftAcknowledged } from '../data/store'
import { useAuth } from '../auth/AuthContext'
import {
  cashRunwayMonths,
  raisedYearToDate,
  annualGoal,
  pipelineValue,
  weightedPipeline,
  grantWinRate,
  progressToGoal,
  deriveFollowups,
  upcomingDeadlines,
  tasksDueToday,
  type Followup,
} from '../lib/derive'
import { usd, pct, formatDate, relativeDate, todayISO } from '../lib/format'
import { SectionTitle, EmptyState, DeadlineChip, TypeTag } from '../components/ui'

export default function CommandCenter() {
  const db = useDb()
  const { user } = useAuth()

  const runway = cashRunwayMonths(db)
  const raised = raisedYearToDate(db)
  const goal = annualGoal(db)
  const progress = progressToGoal(db)
  const followups = deriveFollowups(db)
  const deadlines = upcomingDeadlines(db, 45)
  const today = tasksDueToday(db)

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">
          {greeting}, {user?.name.split(' ')[0]}
        </h1>
        <p className="text-sm text-slate-500">
          {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} ·{' '}
          {followups.length} item{followups.length === 1 ? '' : 's'} need your attention
        </p>
      </div>

      {/* KPI tiles */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi
          label="Cash runway"
          value={runway === null ? '—' : `${runway.toFixed(1)} mo`}
          sub={runway !== null && runway < 4 ? 'below 4 month floor' : 'derived from cash ÷ burn'}
          tone={runway !== null && runway < 4 ? 'warn' : 'normal'}
        />
        <Kpi
          label="Raised year to date"
          value={usd(raised, true)}
          sub={goal ? `${pct(progress)} of ${usd(goal, true)} goal` : 'set an annual goal'}
          tone="normal"
        />
        <Kpi label="Pipeline value" value={usd(pipelineValue(db), true)} sub={`weighted ${usd(weightedPipeline(db), true)}`} tone="normal" />
        <Kpi label="Grant win rate" value={pct(grantWinRate(db))} sub="awarded ÷ decided" tone="normal" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Needs attention spans two columns */}
        <section className="card p-4 lg:col-span-2">
          <SectionTitle action={<span className="text-xs text-slate-400">derived from your records</span>}>
            Needs your attention
          </SectionTitle>
          {followups.length === 0 ? (
            <EmptyState title="All clear" hint="No follow ups owed right now." />
          ) : (
            <ul className="space-y-2">
              {followups.slice(0, 8).map((f) => (
                <FollowupRow key={f.id} f={f} />
              ))}
            </ul>
          )}
        </section>

        {/* Today */}
        <section className="card p-4">
          <SectionTitle>Today</SectionTitle>
          {today.length === 0 ? (
            <EmptyState title="Nothing due today" />
          ) : (
            <ul className="space-y-2">
              {today.map((t) => (
                <li key={t.id} className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={t.status === 'done'}
                    onChange={() => toggleTask(t.id)}
                  />
                  <div className="min-w-0">
                    <p className={`text-sm ${t.status === 'done' ? 'text-slate-400 line-through' : 'text-ink'}`}>{t.title}</p>
                    {t.due_date && t.due_date < todayISO() && <span className="text-xs text-danger">overdue</span>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Deadlines */}
        <section className="card p-4 lg:col-span-2">
          <SectionTitle>Upcoming deadlines</SectionTitle>
          {deadlines.length === 0 ? (
            <EmptyState title="No deadlines in the next 45 days" />
          ) : (
            <ul className="divide-y divide-slate-100">
              {deadlines.slice(0, 8).map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-2 py-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <TypeTag type={d.type} />
                    <span className="truncate text-sm text-ink">{d.label}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-xs text-slate-400">{formatDate(d.date)}</span>
                    <DeadlineChip daysOut={d.daysOut} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Goals */}
        <section className="card p-4">
          <SectionTitle>Annual goals</SectionTitle>
          <ul className="space-y-3">
            {db.goals.map((g) => {
              const cur = g.target_metric === 'dollars' ? raised : g.current_value ?? 0
              const tgt = g.target_value ?? 0
              const p = tgt ? Math.min(1, cur / tgt) : 0
              return (
                <li key={g.id}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="text-ink">{g.title}</span>
                    <span className="text-slate-400">{pct(p)}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className={`h-full ${p >= 0.75 ? 'bg-good' : p >= 0.4 ? 'bg-brand-500' : 'bg-warn'}`} style={{ width: `${p * 100}%` }} />
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      </div>

      {/* Activity feed */}
      <section className="card p-4">
        <SectionTitle>Recent activity</SectionTitle>
        <ActivityFeed />
      </section>
    </div>
  )
}

function Kpi({ label, value, sub, tone }: { label: string; value: string; sub: string; tone: 'normal' | 'warn' }) {
  return (
    <div className="card p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${tone === 'warn' ? 'text-warn' : 'text-ink'}`}>{value}</p>
      <p className="mt-0.5 text-xs text-slate-400">{sub}</p>
    </div>
  )
}

function FollowupRow({ f }: { f: Followup }) {
  const sev = { high: 'border-l-danger', medium: 'border-l-warn', low: 'border-l-slate-300' }[f.severity]
  const onAction = () => handleFollowupAction(f)
  return (
    <li className={`rounded-lg border border-slate-100 border-l-4 ${sev} bg-slate-50 px-3 py-2`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-ink">{f.title}</p>
          <p className="text-xs text-slate-500">{f.reason}</p>
        </div>
        <button onClick={onAction} className="btn-outline shrink-0 px-2.5 py-1 text-xs">
          {f.action}
        </button>
      </div>
    </li>
  )
}

// One-click action for each derived followup. Keeps it a person-driven step:
// most actions just create a task so the work lands in the list. The followup
// itself disappears once the underlying fact changes (a task gets created,
// a gift gets acknowledged), because the panel is derived, not a stored list.
function handleFollowupAction(f: Followup) {
  switch (f.kind) {
    case 'report_approaching':
      addTask({ title: f.title, related_grant_id: f.relatedGrantId ?? null, due_date: todayISO() })
      break
    case 'decision_overdue':
      addTask({ title: `Check in: ${f.title}`, related_grant_id: f.relatedGrantId ?? null, due_date: todayISO() })
      break
    case 'donor_lapsing':
    case 'contact_cooling':
    case 'funder_silent':
      addTask({ title: f.title, related_contact_id: f.relatedContactId ?? null, due_date: todayISO() })
      break
    case 'gift_unacknowledged': {
      // id is `ack_<giftId>`; mark the gift acknowledged so it stops surfacing.
      const giftId = f.id.replace(/^ack_/, '')
      markGiftAcknowledged(giftId)
      if (f.relatedContactId) updateContact(f.relatedContactId, { last_contacted_at: new Date().toISOString() })
      break
    }
    case 'task_overdue':
      addTask({ title: `Reschedule: ${f.title.replace('Overdue: ', '')}`, due_date: todayISO() })
      break
  }
}

function ActivityFeed() {
  const db = useDb()
  const events = [
    ...db.interactions.map((i) => ({ at: i.occurred_at, text: `${i.type} logged${i.subject ? `: ${i.subject}` : ''}` })),
    ...db.gifts.map((g) => ({ at: g.created_at, text: `Gift logged: $${g.amount.toLocaleString()}` })),
    ...db.grants.map((g) => ({ at: g.updated_at, text: `Grant updated: ${g.title}` })),
  ]
    .sort((a, b) => (a.at < b.at ? 1 : -1))
    .slice(0, 8)

  if (events.length === 0) return <EmptyState title="No activity yet" />
  return (
    <ul className="space-y-1.5">
      {events.map((e, i) => (
        <li key={i} className="flex items-center justify-between text-sm">
          <span className="text-slate-600">{e.text}</span>
          <span className="text-xs text-slate-400">{relativeDate(e.at.slice(0, 10))}</span>
        </li>
      ))}
    </ul>
  )
}
