'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Mic, Plus, Trash2, X } from 'lucide-react'
import AgentFace from '@/components/agents/AgentFace'
import { useGANGUStore, type SavedList } from '@/lib/store'

export default function ListsPage() {
  const router = useRouter()
  const { savedLists, addSavedList, removeSavedList } = useGANGUStore()

  const [creating, setCreating] = useState(false)
  const [draftName, setDraftName] = useState('')
  const [draftItem, setDraftItem] = useState('')
  const [draftItems, setDraftItems] = useState<string[]>([])

  const closeForm = () => {
    setCreating(false)
    setDraftName('')
    setDraftItems([])
    setDraftItem('')
  }

  const addItem = () => {
    if (!draftItem.trim()) return
    setDraftItems((items) => [...items, draftItem.trim()])
    setDraftItem('')
  }

  const handleCreate = () => {
    if (!draftName.trim() || draftItems.length === 0) return
    addSavedList({ id: `list-${Date.now()}`, name: draftName.trim(), items: draftItems })
    closeForm()
  }

  // The order screen picks this up and puts it in the request field.
  const handleDispatch = (list: SavedList) => {
    sessionStorage.setItem('gangu-prefill', `Order ${list.items.join(', ')}`)
    router.push('/app')
  }

  return (
    <main className="account-page">
      <header className="account-head">
        <div>
          <h1>Saved lists</h1>
          <p>Keep the things you buy often in one list, and ask for all of them together.</p>
        </div>
        {!creating && savedLists.length > 0 && (
          <button type="button" onClick={() => setCreating(true)} className="btn-primary"><Plus aria-hidden /> New list</button>
        )}
      </header>

      {creating && (
        <section className="surface-card panel animate-rise" aria-labelledby="new-list-title">
          <div className="panel-head">
            <h2 id="new-list-title">New list</h2>
            <button type="button" onClick={closeForm} className="icon-button" aria-label="Close without saving"><X aria-hidden /></button>
          </div>

          <div className="field">
            <label htmlFor="list-name" className="field-label">List name</label>
            <input id="list-name" type="text" value={draftName} onChange={(e) => setDraftName(e.target.value)} placeholder="Weekly basics" className="input-base" autoFocus />
          </div>

          <div className="field">
            <label htmlFor="list-item" className="field-label">Add an item</label>
            <div className="field-row">
              <input
                id="list-item"
                type="text"
                value={draftItem}
                onChange={(e) => setDraftItem(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') addItem() }}
                placeholder="Atta 5 kg"
                className="input-base"
              />
              <button type="button" onClick={addItem} className="btn-secondary"><Plus aria-hidden /> Add</button>
            </div>
          </div>

          {draftItems.length > 0 && (
            <ul className="item-chips" aria-label="Items in this list">
              {draftItems.map((item, i) => (
                <li key={`${item}-${i}`}>
                  {item}
                  <button type="button" onClick={() => setDraftItems((items) => items.filter((_, j) => j !== i))} aria-label={`Remove ${item}`}><X aria-hidden /></button>
                </li>
              ))}
            </ul>
          )}

          <div className="form-actions">
            <button type="button" onClick={handleCreate} disabled={!draftName.trim() || draftItems.length === 0} className="btn-primary btn-large">Save list</button>
          </div>
        </section>
      )}

      {savedLists.length === 0 && !creating && (
        <section className="surface-card empty">
          <AgentFace agent="plan" />
          <h2>No lists yet</h2>
          <p>Make one for the weekly basics, like atta, doodh and chai patti. It is saved on this device.</p>
          <button type="button" onClick={() => setCreating(true)} className="btn-primary"><Plus aria-hidden /> Make a list</button>
        </section>
      )}

      {savedLists.length > 0 && (
        <div className="card-grid" style={creating ? { marginTop: '1.1rem' } : undefined}>
          {savedLists.map((list) => (
            <article key={list.id} className="surface-card panel">
              <div className="panel-head">
                <div>
                  <h2>{list.name}</h2>
                  <p>{list.items.length} {list.items.length === 1 ? 'item' : 'items'}{list.lastUsed ? `, last used ${list.lastUsed}` : ''}</p>
                </div>
                <button type="button" onClick={() => removeSavedList(list.id)} className="icon-button is-danger" aria-label={`Delete ${list.name}`}><Trash2 aria-hidden /></button>
              </div>
              <ul className="item-chips">
                {list.items.map((item, i) => <li key={`${item}-${i}`} className="is-plain">{item}</li>)}
              </ul>
              <button type="button" onClick={() => handleDispatch(list)} className="btn-primary"><Mic aria-hidden /> Use this list</button>
            </article>
          ))}
        </div>
      )}
    </main>
  )
}
