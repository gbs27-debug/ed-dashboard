// The quick add bar's modal. One place to capture a contact, a logged email or
// call, a task, a grant, or a gift, with only one or two required fields and
// smart defaults (date is today, owner is you). Reachable from any screen.

import { useState } from 'react'
import { Modal } from './ui'
import {
  addContact,
  addGift,
  addGrant,
  addTask,
  logInteraction,
  useDb,
} from '../data/store'
import { todayISO, fullName } from '../lib/format'
import type { ContactType, InteractionType } from '../data/types'

type Tab = 'contact' | 'log' | 'task' | 'grant' | 'gift'

const TABS: { id: Tab; label: string }[] = [
  { id: 'log', label: 'Log email / call' },
  { id: 'task', label: 'Task' },
  { id: 'contact', label: 'Contact' },
  { id: 'grant', label: 'Grant' },
  { id: 'gift', label: 'Gift' },
]

export default function QuickAdd({ initialTab = 'log', onClose }: { initialTab?: Tab; onClose: () => void }) {
  const [tab, setTab] = useState<Tab>(initialTab)
  return (
    <Modal title="Quick add" onClose={onClose}>
      <div className="mb-4 flex flex-wrap gap-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
              tab === t.id ? 'bg-brand-500 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === 'contact' && <ContactForm onDone={onClose} />}
      {tab === 'log' && <LogForm onDone={onClose} />}
      {tab === 'task' && <TaskForm onDone={onClose} />}
      {tab === 'grant' && <GrantForm onDone={onClose} />}
      {tab === 'gift' && <GiftForm onDone={onClose} />}
    </Modal>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
    </label>
  )
}

function ContactPicker({ value, onChange, label = 'Contact' }: { value: string; onChange: (v: string) => void; label?: string }) {
  const db = useDb()
  return (
    <Field label={label}>
      <select className="input" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">— none —</option>
        {db.contacts
          .filter((c) => c.is_active)
          .map((c) => (
            <option key={c.id} value={c.id}>
              {fullName(c)}
            </option>
          ))}
      </select>
    </Field>
  )
}

function GrantPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const db = useDb()
  return (
    <Field label="Related grant (optional)">
      <select className="input" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">— none —</option>
        {db.grants.map((g) => (
          <option key={g.id} value={g.id}>
            {g.title}
          </option>
        ))}
      </select>
    </Field>
  )
}

function ContactForm({ onDone }: { onDone: () => void }) {
  const [first, setFirst] = useState('')
  const [last, setLast] = useState('')
  const [email, setEmail] = useState('')
  const [type, setType] = useState<ContactType>('donor')
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault()
        if (!first.trim()) return
        addContact({ first_name: first.trim(), last_name: last.trim(), email: email.trim() || null, contact_type: type })
        onDone()
      }}
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label="First name *">
          <input className="input" value={first} onChange={(e) => setFirst(e.target.value)} autoFocus />
        </Field>
        <Field label="Last name">
          <input className="input" value={last} onChange={(e) => setLast(e.target.value)} />
        </Field>
      </div>
      <Field label="Email">
        <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label="Type">
        <select className="input" value={type} onChange={(e) => setType(e.target.value as ContactType)}>
          <option value="donor">Donor</option>
          <option value="program officer">Program officer</option>
          <option value="board member">Board member</option>
          <option value="partner">Partner</option>
          <option value="other">Other</option>
        </select>
      </Field>
      <Actions label="Add contact" />
    </form>
  )
}

function LogForm({ onDone }: { onDone: () => void }) {
  const [type, setType] = useState<InteractionType>('email')
  const [contactId, setContactId] = useState('')
  const [grantId, setGrantId] = useState('')
  const [subject, setSubject] = useState('')
  const [summary, setSummary] = useState('')
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault()
        if (!contactId && !subject.trim()) return
        logInteraction({
          type,
          contact_id: contactId || null,
          grant_id: grantId || null,
          subject: subject.trim() || null,
          body_or_summary: summary.trim() || null,
          direction: 'outbound',
        })
        onDone()
      }}
    >
      <div className="flex gap-1">
        {(['email', 'call', 'meeting', 'note'] as InteractionType[]).map((t) => (
          <button
            type="button"
            key={t}
            onClick={() => setType(t)}
            className={`rounded-lg px-3 py-1.5 text-sm capitalize ${type === t ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600'}`}
          >
            {t}
          </button>
        ))}
      </div>
      <ContactPicker value={contactId} onChange={setContactId} label="Who (logs against their timeline)" />
      <Field label="Subject">
        <input className="input" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Short summary" autoFocus />
      </Field>
      <Field label="Notes (optional)">
        <textarea className="input" rows={2} value={summary} onChange={(e) => setSummary(e.target.value)} />
      </Field>
      <GrantPicker value={grantId} onChange={setGrantId} />
      <p className="text-xs text-slate-400">Logging an outbound touch updates the contact's last contacted date.</p>
      <Actions label={`Log ${type}`} />
    </form>
  )
}

function TaskForm({ onDone }: { onDone: () => void }) {
  const [title, setTitle] = useState('')
  const [due, setDue] = useState(todayISO())
  const [grantId, setGrantId] = useState('')
  const [contactId, setContactId] = useState('')
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault()
        if (!title.trim()) return
        addTask({ title: title.trim(), due_date: due || null, related_grant_id: grantId || null, related_contact_id: contactId || null })
        onDone()
      }}
    >
      <Field label="Task *">
        <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus />
      </Field>
      <Field label="Due date">
        <input className="input" type="date" value={due} onChange={(e) => setDue(e.target.value)} />
      </Field>
      <GrantPicker value={grantId} onChange={setGrantId} />
      <ContactPicker value={contactId} onChange={setContactId} label="Related contact (optional)" />
      <Actions label="Add task" />
    </form>
  )
}

function GrantForm({ onDone }: { onDone: () => void }) {
  const db = useDb()
  const [title, setTitle] = useState('')
  const [orgId, setOrgId] = useState('')
  const [amount, setAmount] = useState('')
  const [deadline, setDeadline] = useState('')
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault()
        if (!title.trim()) return
        addGrant({
          title: title.trim(),
          organization_id: orgId || null,
          amount_requested: amount ? Number(amount) : null,
          deadline: deadline || null,
        })
        onDone()
      }}
    >
      <Field label="Grant title *">
        <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus />
      </Field>
      <Field label="Funder">
        <select className="input" value={orgId} onChange={(e) => setOrgId(e.target.value)}>
          <option value="">— none —</option>
          {db.organizations.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Amount requested">
          <input className="input" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>
        <Field label="Application deadline">
          <input className="input" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
        </Field>
      </div>
      <Actions label="Add grant" />
    </form>
  )
}

function GiftForm({ onDone }: { onDone: () => void }) {
  const [contactId, setContactId] = useState('')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(todayISO())
  const [campaign, setCampaign] = useState('')
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault()
        if (!amount) return
        addGift({ contact_id: contactId || null, amount: Number(amount), received_at: date, campaign: campaign.trim() || null })
        onDone()
      }}
    >
      <ContactPicker value={contactId} onChange={setContactId} label="Donor" />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Amount *">
          <input className="input" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus />
        </Field>
        <Field label="Date received">
          <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
      </div>
      <Field label="Campaign (optional)">
        <input className="input" value={campaign} onChange={(e) => setCampaign(e.target.value)} />
      </Field>
      <Actions label="Log gift" />
    </form>
  )
}

function Actions({ label }: { label: string }) {
  return (
    <div className="flex justify-end pt-1">
      <button type="submit" className="btn-primary">
        {label}
      </button>
    </div>
  )
}
