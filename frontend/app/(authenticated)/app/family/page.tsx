'use client'

import { useState } from 'react'
import { Check, Phone, Trash2, UserPlus, X } from 'lucide-react'
import AgentFace from '@/components/agents/AgentFace'
import { useGANGUStore, type FamilyMember } from '@/lib/store'

type Permission = FamilyMember['permissions'][number]

const PERMISSION_LABEL: Record<Permission, string> = {
  view: 'Checks the list',
  order: 'Helps to order',
  pay: 'Helps with payment',
}

const initialsOf = (name: string) =>
  name.split(' ').map((s) => s[0]).filter(Boolean).slice(0, 2).join('').toUpperCase()

export default function FamilyPage() {
  const { familyMembers, inviteFamilyMember, removeFamilyMember } = useGANGUStore()

  const [inviting, setInviting] = useState(false)
  const [draftName, setDraftName] = useState('')
  const [draftRel, setDraftRel] = useState('')
  const [draftPhone, setDraftPhone] = useState('')
  const [draftPerms, setDraftPerms] = useState<Permission[]>(['view', 'order'])

  const togglePerm = (p: Permission) => {
    setDraftPerms((arr) => (arr.includes(p) ? arr.filter((x) => x !== p) : [...arr, p]))
  }

  const handleInvite = () => {
    if (!draftName.trim() || !draftPhone.trim()) return
    inviteFamilyMember({
      id: `fam-${Date.now()}`,
      name: draftName.trim(),
      relationship: draftRel.trim() || 'Family',
      phone: draftPhone.trim(),
      lastActive: 'Saved on this device',
      permissions: draftPerms,
    })
    setInviting(false)
    setDraftName('')
    setDraftRel('')
    setDraftPhone('')
    setDraftPerms(['view', 'order'])
  }

  return (
    <main className="account-page">
      <header className="account-head">
        <div>
          <h1>Family</h1>
          <p>Keep the numbers of people who help you shop. They are saved on this device only. GANGU does not message them or give them access.</p>
        </div>
        {!inviting && familyMembers.length > 0 && (
          <button type="button" onClick={() => setInviting(true)} className="btn-primary"><UserPlus aria-hidden /> Add a person</button>
        )}
      </header>

      {inviting && (
        <section className="surface-card panel animate-rise" aria-labelledby="new-person-title">
          <div className="panel-head">
            <h2 id="new-person-title">Add a person</h2>
            <button type="button" onClick={() => setInviting(false)} className="icon-button" aria-label="Close without saving"><X aria-hidden /></button>
          </div>
          <div className="field">
            <label htmlFor="person-name" className="field-label">Name</label>
            <input id="person-name" type="text" value={draftName} onChange={(e) => setDraftName(e.target.value)} placeholder="Aarav" className="input-base" autoFocus />
          </div>
          <div className="field">
            <label htmlFor="person-relation" className="field-label">Who are they to you?</label>
            <input id="person-relation" type="text" value={draftRel} onChange={(e) => setDraftRel(e.target.value)} placeholder="Grandson" className="input-base" />
          </div>
          <div className="field">
            <label htmlFor="person-phone" className="field-label">Phone number</label>
            <input id="person-phone" type="tel" value={draftPhone} onChange={(e) => setDraftPhone(e.target.value)} placeholder="+91 98765 43210" className="input-base" />
          </div>
          <div className="field" role="group" aria-labelledby="person-help">
            <span id="person-help" className="field-label">How do they help?</span>
            <div className="choice-row">
              {(['view', 'order', 'pay'] as const).map((p) => (
                <button key={p} type="button" onClick={() => togglePerm(p)} aria-pressed={draftPerms.includes(p)} className="choice-button">
                  {draftPerms.includes(p) && <Check aria-hidden strokeWidth={3} />}{PERMISSION_LABEL[p]}
                </button>
              ))}
            </div>
            <small>This is only a note for you. It does not change what they can do.</small>
          </div>
          <div className="form-actions">
            <button type="button" onClick={handleInvite} disabled={!draftName.trim() || !draftPhone.trim()} className="btn-primary btn-large">Save person</button>
          </div>
        </section>
      )}

      {familyMembers.length === 0 && !inviting && (
        <section className="surface-card empty">
          <AgentFace agent="search" />
          <h2>Who helps you shop?</h2>
          <p>Add a son, daughter or neighbour, so their number is one tap away.</p>
          <button type="button" onClick={() => setInviting(true)} className="btn-primary"><UserPlus aria-hidden /> Add a person</button>
        </section>
      )}

      {familyMembers.length > 0 && (
        <div className="card-grid" style={inviting ? { marginTop: '1.1rem' } : undefined}>
          {familyMembers.map((m) => (
            <article key={m.id} className="surface-card panel">
              <div className="person">
                <span className="person-avatar" aria-hidden>{initialsOf(m.name)}</span>
                <div>
                  <h2>{m.name}</h2>
                  <p>{m.relationship}</p>
                  <a href={`tel:${m.phone.replace(/[^+\d]/g, '')}`}><Phone aria-hidden /> {m.phone}</a>
                </div>
                <button type="button" onClick={() => removeFamilyMember(m.id)} className="icon-button is-danger" aria-label={`Remove ${m.name}`}><Trash2 aria-hidden /></button>
              </div>
              {m.permissions.length > 0 && (
                <ul className="item-chips" style={{ marginBottom: 0 }}>
                  {m.permissions.map((p) => <li key={p} className="is-plain">{PERMISSION_LABEL[p]}</li>)}
                </ul>
              )}
            </article>
          ))}
        </div>
      )}
    </main>
  )
}
