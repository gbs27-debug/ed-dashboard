// Local data store. Holds the whole database in memory, persists to
// localStorage, and notifies React on change via useSyncExternalStore.
//
// This is the Phase 1 backend: it makes the app fully usable with no account.
// Every mutation that the blueprint says should have a side effect (logging an
// email stamps the contact, an action item mirrors into tasks, every write hits
// the audit log) happens here, in one place, so the Supabase version can mirror
// the same rules later.

import { useSyncExternalStore } from 'react'
import type {
  ActionItem,
  Contact,
  Database,
  Gift,
  Grant,
  GrantStage,
  Interaction,
  Organization,
  Task,
} from './types'
import { buildSeed } from './seed'

const STORAGE_KEY = 'ed-dashboard-db-v1'

interface AuditEntry {
  id: string
  user_id: string | null
  action: 'create' | 'update' | 'delete'
  table_name: string
  record_id: string
  timestamp: string
  detail: string
}

let db: Database = load()
let auditLog: AuditEntry[] = loadAudit()
let currentUserId: string | null = db.users[0]?.id ?? null
const listeners = new Set<() => void>()

function load(): Database {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw) as Database
  } catch {
    // fall through to seed
  }
  return buildSeed()
}

function loadAudit(): AuditEntry[] {
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY}-audit`)
    if (raw) return JSON.parse(raw) as AuditEntry[]
  } catch {
    /* ignore */
  }
  return []
}

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db))
    localStorage.setItem(`${STORAGE_KEY}-audit`, JSON.stringify(auditLog.slice(-500)))
  } catch {
    /* storage full or unavailable: keep working in memory */
  }
}

function emit() {
  persist()
  listeners.forEach((l) => l())
}

let counter = 0
function id(prefix: string): string {
  counter += 1
  return `${prefix}_${Date.now().toString(36)}${counter}`
}

function now(): string {
  return new Date().toISOString()
}

function audit(action: AuditEntry['action'], table: string, recordId: string, detail: string) {
  auditLog = [
    ...auditLog,
    { id: id('audit'), user_id: currentUserId, action, table_name: table, record_id: recordId, timestamp: now(), detail },
  ]
}

// --- Read access ------------------------------------------------------------

export function getDb(): Database {
  return db
}

export function getAuditLog(): AuditEntry[] {
  return [...auditLog].reverse()
}

export function getCurrentUser() {
  return db.users.find((u) => u.id === currentUserId) ?? db.users[0] ?? null
}

export function setCurrentUser(userId: string) {
  currentUserId = userId
  emit()
}

// --- Subscription for React -------------------------------------------------

export function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useDb(): Database {
  return useSyncExternalStore(subscribe, getDb)
}

// --- Mutations --------------------------------------------------------------

const base = () => ({ created_at: now(), updated_at: now() })

export function addOrganization(input: Partial<Organization> & { name: string }): Organization {
  const org: Organization = {
    id: id('o'),
    website: null,
    type: 'foundation',
    focus_areas: [],
    typical_grant_size_min: null,
    typical_grant_size_max: null,
    owner_id: currentUserId,
    notes: null,
    is_active: true,
    ...base(),
    ...input,
  }
  db = { ...db, organizations: [...db.organizations, org] }
  audit('create', 'organizations', org.id, org.name)
  emit()
  return org
}

export function addContact(input: Partial<Contact> & { first_name: string; last_name: string }): Contact {
  const contact: Contact = {
    id: id('c'),
    email: null,
    phone: null,
    title: null,
    organization_id: null,
    contact_type: 'other',
    do_not_contact: false,
    last_contacted_at: null,
    tags: [],
    is_active: true,
    ...base(),
    ...input,
  }
  db = { ...db, contacts: [...db.contacts, contact] }
  audit('create', 'contacts', contact.id, `${contact.first_name} ${contact.last_name}`)
  emit()
  return contact
}

export function updateContact(id_: string, patch: Partial<Contact>) {
  db = {
    ...db,
    contacts: db.contacts.map((c) => (c.id === id_ ? { ...c, ...patch, updated_at: now() } : c)),
  }
  audit('update', 'contacts', id_, Object.keys(patch).join(', '))
  emit()
}

export function addGrant(input: Partial<Grant> & { title: string }): Grant {
  const grant: Grant = {
    id: id('g'),
    organization_id: null,
    amount_requested: null,
    amount_awarded: null,
    stage: 'researching',
    deadline: null,
    report_due: null,
    decision_expected: null,
    restricted: false,
    owner_id: currentUserId,
    notes: null,
    is_active: true,
    ...base(),
    ...input,
  }
  db = { ...db, grants: [...db.grants, grant] }
  audit('create', 'grants', grant.id, grant.title)
  emit()
  return grant
}

export function updateGrant(id_: string, patch: Partial<Grant>) {
  db = {
    ...db,
    grants: db.grants.map((g) => (g.id === id_ ? { ...g, ...patch, updated_at: now() } : g)),
  }
  audit('update', 'grants', id_, Object.keys(patch).join(', '))
  emit()
}

export function moveGrantStage(id_: string, stage: GrantStage) {
  updateGrant(id_, { stage })
}

export function addGift(input: Partial<Gift> & { amount: number; received_at: string }): Gift {
  const gift: Gift = {
    id: id('gift'),
    contact_id: null,
    organization_id: null,
    campaign: null,
    restricted: false,
    acknowledgment_sent: false,
    ...base(),
    ...input,
  }
  db = { ...db, gifts: [...db.gifts, gift] }
  audit('create', 'gifts', gift.id, `$${gift.amount}`)
  emit()
  return gift
}

// Logging an interaction is the most important side effect: it stamps the
// contact's last_contacted_at in the same instant (the blueprint's database
// trigger, done here in app code).
export function logInteraction(input: Partial<Interaction> & { type: Interaction['type'] }): Interaction {
  const occurred = input.occurred_at ?? now()
  const interaction: Interaction = {
    id: id('i'),
    contact_id: null,
    organization_id: null,
    grant_id: null,
    direction: 'outbound',
    subject: null,
    body_or_summary: null,
    occurred_at: occurred,
    user_id: currentUserId,
    email_status: input.type === 'email' ? 'logged' : null,
    ...base(),
    ...input,
  }
  db = { ...db, interactions: [...db.interactions, interaction] }
  audit('create', 'interactions', interaction.id, interaction.subject ?? interaction.type)

  // Side effect: stamp the contact as just contacted (only for outbound touches).
  if (interaction.contact_id && interaction.direction === 'outbound') {
    db = {
      ...db,
      contacts: db.contacts.map((c) =>
        c.id === interaction.contact_id ? { ...c, last_contacted_at: occurred, updated_at: now() } : c,
      ),
    }
  }
  emit()
  return interaction
}

export function addTask(input: Partial<Task> & { title: string }): Task {
  const task: Task = {
    id: id('t'),
    description: null,
    due_date: null,
    status: 'open',
    assigned_to: currentUserId,
    related_grant_id: null,
    related_contact_id: null,
    related_meeting_id: null,
    reminder_offset_days: null,
    snoozed_until: null,
    ...base(),
    ...input,
  }
  db = { ...db, tasks: [...db.tasks, task] }
  audit('create', 'tasks', task.id, task.title)
  emit()
  return task
}

export function updateTask(id_: string, patch: Partial<Task>) {
  db = {
    ...db,
    tasks: db.tasks.map((t) => (t.id === id_ ? { ...t, ...patch, updated_at: now() } : t)),
  }
  audit('update', 'tasks', id_, Object.keys(patch).join(', '))
  emit()
}

export function toggleTask(id_: string) {
  const t = db.tasks.find((x) => x.id === id_)
  if (!t) return
  updateTask(id_, { status: t.status === 'open' ? 'done' : 'open' })
}

// Mirror an open action item into the task list so nothing falls off after a
// board meeting (blueprint section 4).
export function addActionItem(input: Partial<ActionItem> & { board_meeting_id: string; description: string }): ActionItem {
  const item: ActionItem = {
    id: id('a'),
    owner_id: currentUserId,
    due_date: null,
    status: 'open',
    ...base(),
    ...input,
  }
  db = { ...db, action_items: [...db.action_items, item] }
  audit('create', 'action_items', item.id, item.description)
  emit()
  if (item.status === 'open') {
    addTask({
      title: item.description,
      due_date: item.due_date,
      assigned_to: item.owner_id,
      related_meeting_id: item.board_meeting_id,
    })
  }
  return item
}

export function markGiftAcknowledged(id_: string) {
  db = {
    ...db,
    gifts: db.gifts.map((g) => (g.id === id_ ? { ...g, acknowledgment_sent: true, updated_at: now() } : g)),
  }
  audit('update', 'gifts', id_, 'acknowledgment_sent')
  emit()
}

// Soft delete: mark inactive rather than removing (blueprint design fix 13).
export function softDeleteContact(id_: string) {
  updateContact(id_, { is_active: false })
}

export function resetToSeed() {
  db = buildSeed()
  auditLog = []
  currentUserId = db.users[0]?.id ?? null
  emit()
}

// Export the whole database as JSON (the "never locked in" safety net).
export function exportJSON(): string {
  return JSON.stringify(db, null, 2)
}
