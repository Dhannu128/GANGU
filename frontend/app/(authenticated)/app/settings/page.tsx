'use client'

import { useMemo, useState } from 'react'
import { useGANGUStore, type Language, type Settings } from '@/lib/store'
import SwiggyConnection from '@/components/app/SwiggyConnection'
import {
  ShoppingBasket,
  Settings as SettingsIcon,
  Globe2,
  MapPin,
  Wallet,
  Volume2,
  Eye,
  ShieldCheck,
} from 'lucide-react'

export default function SettingsPage() {
  const { settings, updateSettings, user, updateUser, pushToast } = useGANGUStore()

  const [draft, setDraft] = useState<Settings>(settings)
  const [draftName, setDraftName] = useState(user?.name ?? '')

  const isDirty = useMemo(() => {
    return (
      JSON.stringify(draft) !== JSON.stringify(settings) ||
      draftName !== (user?.name ?? '')
    )
  }, [draft, settings, draftName, user?.name])

  const patch = (p: Partial<Settings>) => setDraft((d) => ({ ...d, ...p }))

  const handleSave = () => {
    updateSettings(draft)
    updateUser({ language: draft.language, address: draft.address, name: draftName })
    pushToast({
      variant: 'success',
      title: 'Settings saved',
      description: 'They are saved on this device.',
    })
  }

  const handleDiscard = () => {
    setDraft(settings)
    setDraftName(user?.name ?? '')
    pushToast({ variant: 'info', title: 'Changes undone' })
  }

  return (
    <main className={`account-page is-narrow${isDirty ? ' has-savebar' : ''}`}>
      <header className="account-head">
        <div>
          <h1>Settings</h1>
          <p>Make GANGU comfortable for you. These choices are saved on this device.</p>
        </div>
      </header>

      <div>
          <Section icon={Globe2} title="Language" subtitle="For the greeting and for listening to you.">
            <div className="choice-row">
              {(
                [
                  { v: 'hi', label: 'हिंदी' },
                  { v: 'en', label: 'English' },
                  { v: 'hinglish', label: 'Hinglish' },
                ] as { v: Language; label: string }[]
              ).map((opt) => (
                <Choice
                  key={opt.v}
                  label={opt.label}
                  active={draft.language === opt.v}
                  onClick={() => patch({ language: opt.v })}
                />
              ))}
            </div>
          </Section>

          <Section icon={MapPin} title="Delivery address" subtitle="GANGU needs this before you can order.">
            <input
              type="text"
              value={draft.address}
              onChange={(e) => patch({ address: e.target.value })}
              placeholder="House, street, city and PIN code"
              aria-label="Delivery address"
              autoComplete="street-address"
              className="input-base"
            />
          </Section>

          <Section icon={ShoppingBasket} title="Swiggy Instamart" subtitle="Search live prices with your own Swiggy account.">
            <SwiggyConnection />
          </Section>

          <Section icon={Wallet} title="How you like to pay" subtitle="The store decides which ways to pay it can offer.">
            <div className="choice-row">
              {(
                [
                  { v: 'upi', label: 'UPI' },
                  { v: 'cod', label: 'Cash on delivery' },
                  { v: 'card', label: 'Card' },
                ] as const
              ).map((opt) => (
                <Choice
                  key={opt.v}
                  label={opt.label}
                  active={draft.paymentMethod === opt.v}
                  onClick={() => patch({ paymentMethod: opt.v })}
                />
              ))}
            </div>
          </Section>

          <Section icon={Volume2} title="Voice speed" subtitle="How fast GANGU should speak to you.">
            <div className="choice-row">
              {(['slow', 'normal', 'fast'] as const).map((v) => (
                <Choice
                  key={v}
                  label={v.charAt(0).toUpperCase() + v.slice(1)}
                  active={draft.voiceSpeed === v}
                  onClick={() => patch({ voiceSpeed: v })}
                />
              ))}
            </div>
          </Section>

          <Section icon={Eye} title="Easier to read" subtitle="Try these if the screen is hard to see.">
            <div>
              <Toggle
                label="Larger text"
                value={draft.largerText}
                onChange={(v) => patch({ largerText: v })}
              />
              <Toggle
                label="Higher contrast"
                value={draft.higherContrast}
                onChange={(v) => patch({ higherContrast: v })}
              />
            </div>
          </Section>

          <Section icon={ShieldCheck} title="Your data" subtitle="Your lists, family contacts, orders and settings are kept on this device.">
            <p>
              You can&apos;t download or delete your account from here yet. Please don&apos;t enter card or bank details in GANGU.
            </p>
          </Section>

          {user && (
            <Section icon={SettingsIcon} title="Your details" subtitle="The name GANGU greets you with.">
              <div>
                <div className="field">
                  <label htmlFor="settings-name" className="field-label">
                    Name
                  </label>
                  <input
                    id="settings-name"
                    type="text"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    className="input-base"
                  />
                </div>
                <Field label="Phone" value={user.phone} />
              </div>
            </Section>
          )}
      </div>

      {isDirty && (
        <div className="savebar">
          <div className="animate-rise" role="region" aria-label="Unsaved changes">
            <p>Save your changes?</p>
            <span>
              <button type="button" onClick={handleDiscard} className="btn-secondary">Undo</button>
              <button type="button" onClick={handleSave} className="btn-primary">Save</button>
            </span>
          </div>
        </div>
      )}
    </main>
  )
}

function Section({
  icon: Icon,
  title,
  subtitle,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  subtitle?: string
  children: React.ReactNode
}) {
  return (
    <section className="surface-card panel settings-group">
      <span className="section-icon" aria-hidden><Icon /></span>
      <div>
        <h2 className="section-title">{title}</h2>
        {subtitle && <p className="section-subtitle">{subtitle}</p>}
      </div>
      <div className="group-body">{children}</div>
    </section>
  )
}

function Choice({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className="choice-button">
      {label}
    </button>
  )
}

function Toggle({
  label,
  value,
  onChange,
}: {
  label: string
  value: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <button type="button" onClick={() => onChange(!value)} aria-pressed={value} className="toggle-row">
      <span>{label}</span>
      <span className="toggle-end" aria-hidden>{value ? 'On' : 'Off'}</span>
      <span className="toggle-track" aria-hidden><span /></span>
    </button>
  )
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="field">
      <span className="field-label">{label}</span>
      <span>{value || 'Not added'}</span>
    </div>
  )
}
