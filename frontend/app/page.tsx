'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Check, ChevronDown, Eye, LockKeyhole, Menu, Mic, ShieldCheck, ShoppingBasket, ListChecks, Type, X } from 'lucide-react'
import Logo from '@/components/Logo'
import AgentFace from '@/components/agents/AgentFace'
import PipelineDemo from '@/components/landing/PipelineDemo'
import { AGENTS, FULL_NAME, type AgentId } from '@/lib/agents'
import { useGANGUStore } from '@/lib/store'

const NAME = [
  { letter: 'G', word: 'Geriatric', copy: 'Made first for our parents and grandparents.' },
  { letter: 'A', word: 'Assistant', copy: 'Listens to you and does the running around.' },
  { letter: 'N', word: 'Networked', copy: 'Seven agents that work together with your stores.' },
  { letter: 'G', word: 'Guidance', copy: 'Shows every step and says why it chose.' },
  { letter: 'U', word: 'Utility', copy: 'Gets the everyday shopping done.' },
] as const

const STAGES: { title: string; copy: string; agents: AgentId[] }[] = [
  { title: 'Your list', copy: 'Your words become a clear list, with quantities.', agents: ['intent', 'plan'] },
  { title: 'The prices', copy: 'Each item is found and compared for you.', agents: ['search', 'compare', 'decide'] },
  { title: 'Your yes', copy: 'Everyone stops and waits. You check four things on one screen.', agents: [] },
  { title: 'The order', copy: 'Only now does the order go to the store.', agents: ['buy', 'notify'] },
]

const YOU_CHECK = ['The item', 'The total price', 'Your address', 'How you pay']

const EXAMPLE_OPTIONS = [
  { name: 'White chickpeas, 1 kg', store: 'Zepto', eta: '12 min', price: 139, live: true },
  { name: 'White chickpeas, 500 g, two packs', store: 'Zepto', eta: '12 min', price: 146, live: true },
  { name: 'Premium white chickpeas, 1 kg', store: 'Swiggy Instamart', eta: '18 min', price: 152, live: false },
]

const agentById = (id: AgentId) => AGENTS.find((a) => a.id === id)!

const STATUS = [
  { icon: LockKeyhole, title: 'Secure sign-in', copy: 'Use Google or a one-time code on your Indian mobile number.', state: 'Working now', tone: 'ok' },
  { icon: ShieldCheck, title: 'Review before ordering', copy: 'Item, price, address and payment are shown together before you say yes.', state: 'Working now', tone: 'ok' },
  { icon: ListChecks, title: 'Lists, family and preferences', copy: 'Saved in this browser for now. Syncing across devices is planned.', state: 'This device only', tone: 'local' },
  { icon: ShoppingBasket, title: 'Swiggy Instamart', copy: 'Swiggy has approved GANGU. The connection is being set up, so you cannot order from Swiggy yet.', state: 'Being connected', tone: 'pending' },
] as const

const FAQS = [
  ['Does GANGU order things on its own?', 'No. You always see a review screen first and must tap to confirm. Real ordering also stays off until live store access and safety checks are ready.'],
  ['Are prices and stock live?', 'Only when a connected store sends them, and then you see "Live price". Everything else is marked "Estimated" or "Demo data".'],
  ['Which languages can I use?', 'Hindi, English or a mix of both. How well speech is recognised depends on your browser and microphone.'],
  ['Can I use it without speaking?', 'Yes. Typing always works, including when the microphone is blocked or the browser has no voice support.'],
  ['How does sign-in work?', 'With Google or a one-time code sent to an Indian mobile number. GANGU will never ask you for that code by phone or chat.'],
  ['Is Swiggy connected?', 'Not yet. Approval has come through and the connection is being set up. GANGU will say clearly when Swiggy checkout is live.'],
] as const

export default function Home() {
  const auth = useGANGUStore((state) => state.auth)
  const settings = useGANGUStore((state) => state.settings)
  const updateSettings = useGANGUStore((state) => state.updateSettings)
  const [menuOpen, setMenuOpen] = useState(false)
  const destination = auth.isAuthenticated ? '/app' : '/signup'
  const actionLabel = auth.isAuthenticated ? 'Open your list' : 'Start your list'

  useEffect(() => {
    document.documentElement.classList.toggle('gangu-large-text', settings.largerText)
    document.documentElement.classList.toggle('gangu-high-contrast', settings.higherContrast)
    return () => document.documentElement.classList.remove('gangu-large-text', 'gangu-high-contrast')
  }, [settings.largerText, settings.higherContrast])

  const closeMenu = () => setMenuOpen(false)

  return (
    <div className="site">
      <a href="#main" className="skip-link">Skip to content</a>
      <header className="site-header">
        <Link href="/" className="site-brand">
          <Logo size={48} />
          <span><strong>GANGU<span className="sr-only"> home</span></strong><small>{FULL_NAME}</small></span>
        </Link>
        <nav className="site-nav" aria-label="Main">
          <a href="#how">How it works</a>
          <a href="#comfort">Comfort</a>
          <a href="#status">What works today</a>
          <a href="#questions">Questions</a>
        </nav>
        <div className="site-actions">
          {!auth.isAuthenticated && <Link href="/signin" className="site-signin">Sign in</Link>}
          <Link href={destination} className="btn-primary">{auth.isAuthenticated ? 'Open GANGU' : 'Get started'}</Link>
          <button className="site-menu-button" aria-expanded={menuOpen} aria-controls="site-menu" onClick={() => setMenuOpen((o) => !o)}>
            {menuOpen ? <X aria-hidden /> : <Menu aria-hidden />}
            <span className="sr-only">{menuOpen ? 'Close menu' : 'Open menu'}</span>
          </button>
        </div>
        {menuOpen && (
          <nav id="site-menu" className="site-menu" aria-label="Mobile">
            <a href="#how" onClick={closeMenu}>How it works</a>
            <a href="#comfort" onClick={closeMenu}>Comfort</a>
            <a href="#status" onClick={closeMenu}>What works today</a>
            <a href="#questions" onClick={closeMenu}>Questions</a>
            {!auth.isAuthenticated && <Link href="/signin" onClick={closeMenu}>Sign in</Link>}
          </nav>
        )}
      </header>

      <main id="main">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <h1 id="hero-title">Just say what your kitchen needs</h1>
            <p className="hero-lede">
              Speak in Hindi, English or both. GANGU finds each item, compares the prices and suggests the best one. You only have to say yes.
            </p>
            <div className="hero-actions">
              <Link href={destination} className="btn-speak"><Mic aria-hidden /> {actionLabel}</Link>
              <a href="#how" className="btn-secondary">See how it works</a>
            </div>
            <p className="hero-promise"><ShieldCheck aria-hidden /> Nothing is ordered until you say yes.</p>
            <div className="hero-art" aria-hidden />
          </div>
          <PipelineDemo />
        </section>

        <section id="name" className="name-band" aria-labelledby="name-title">
          <div className="band-inner">
            <h2 id="name-title">What GANGU stands for</h2>
            <ol>
              {NAME.map((part) => (
                <li key={part.word}>
                  <span className="name-letter" aria-hidden>{part.letter}</span>
                  <h3>{part.word}</h3>
                  <p>{part.copy}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="how" className="band how" aria-labelledby="how-title">
          <div className="band-inner">
            <h2 id="how-title">One request, passed from agent to agent</h2>
            <p className="band-lede">Each agent has one job. The most important job is yours.</p>
            <ol className="stages">
              {STAGES.map((stage) => (
                <li key={stage.title} className={`surface-card${stage.agents.length === 0 ? ' is-you' : ''}`}>
                  <h3>{stage.title}</h3>
                  <p>{stage.copy}</p>
                  {stage.agents.length > 0 ? (
                    <ul className="stage-agents">
                      {stage.agents.map(agentById).map((agent) => (
                        <li key={agent.id}>
                          <AgentFace agent={agent.id} />
                          <div><strong>{agent.name}</strong><span>{agent.job}</span></div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <ul className="stage-yes">
                      {YOU_CHECK.map((item) => <li key={item}><Check aria-hidden strokeWidth={3} /> {item}</li>)}
                    </ul>
                  )}
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="prices" className="band prices" aria-labelledby="prices-title">
          <div className="band-inner prices-grid">
            <div>
              <h2 id="prices-title">You see every choice, and the reason</h2>
              <p className="band-lede">GANGU suggests one option and says why. You can pick another. A price is called live only when the store sent it just now.</p>
            </div>
            <div>
              <ol className="options-list" aria-label="Example options for white chickpeas">
                {EXAMPLE_OPTIONS.map((option, i) => (
                  <li key={option.name} className={i === 0 ? 'is-suggested' : ''}>
                    {i === 0 && <p className="options-stamp"><AgentFace agent="decide" /> GANGU suggests this one</p>}
                    <div className="option-row">
                      <div className="option-main">
                        <h3>{option.name}</h3>
                        <p className="option-meta">
                          <span className="option-store">{option.store}</span>
                          <span className={`data-source is-${option.live ? 'live' : 'estimate'}`}>{option.live ? 'Live price' : 'Estimated'}</span>
                          <span>{option.eta}</span>
                        </p>
                      </div>
                      <div className="option-price"><strong>₹{option.price}</strong></div>
                    </div>
                    {i === 0 && <p className="option-reason"><strong>Why:</strong> lowest live price, and it arrives first.</p>}
                  </li>
                ))}
              </ol>
              <p className="demo-caption">An example, not live prices.</p>
            </div>
          </div>
        </section>

        <section id="comfort" className="band comfort" aria-labelledby="comfort-title">
          <div className="band-inner comfort-grid">
            <div className="comfort-copy">
              <h2 id="comfort-title">Made for parents, grandparents and the family helping them</h2>
              <p>Big buttons, clear text and simple words. Make the text larger or the contrast stronger, and GANGU remembers it on this device.</p>
              <ul className="comfort-list">
                <li><Mic aria-hidden /><span><strong>One big button to speak.</strong> Typing is always there too.</span></li>
                <li><Type aria-hidden /><span><strong>Large text from the start.</strong> You can make it larger still.</span></li>
                <li><Eye aria-hidden /><span><strong>You always know who is working.</strong> Each agent shows what it is doing.</span></li>
              </ul>
            </div>
            <div className="comfort-try">
              <p className="comfort-try-title">Try it on this page</p>
              <div className="comfort-toggles" role="group" aria-label="Reading comfort">
                <button type="button" aria-pressed={settings.largerText} onClick={() => updateSettings({ largerText: !settings.largerText })}>
                  <span className="toggle-track" aria-hidden><span /></span> Larger text
                </button>
                <button type="button" aria-pressed={settings.higherContrast} onClick={() => updateSettings({ higherContrast: !settings.higherContrast })}>
                  <span className="toggle-track" aria-hidden><span /></span> Stronger contrast
                </button>
              </div>
              <div className="comfort-preview" aria-hidden>
                <span className="comfort-mic"><Mic /></span>
                <p>Tap and speak</p>
                <p className="comfort-preview-input">1 packet of salt</p>
              </div>
            </div>
          </div>
        </section>

        <section id="status" className="band status" aria-labelledby="status-title">
          <div className="band-inner">
            <h2 id="status-title">What works today, and what is still being built</h2>
            <p className="band-lede">So you always know what will happen when you tap a button.</p>
            <ul className="status-ledger">
              {STATUS.map((row) => (
                <li key={row.title}>
                  <row.icon aria-hidden />
                  <div><h3>{row.title}</h3><p>{row.copy}</p></div>
                  <span className={`status-tag is-${row.tone}`}>{row.state}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="questions" className="band faq" aria-labelledby="faq-title">
          <div className="band-inner faq-grid">
            <h2 id="faq-title">Questions people ask first</h2>
            <div className="faq-list">
              {FAQS.map(([q, a]) => (
                <details key={q}>
                  <summary><span>{q}</span><ChevronDown aria-hidden /></summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="closing" aria-labelledby="closing-title">
          <div className="band-inner closing-inner">
            <h2 id="closing-title">What has run out in your kitchen?</h2>
            <p>Sign in, tap the mic and tell us.</p>
            <Link href={destination} className="btn-speak"><Mic aria-hidden /> {actionLabel}</Link>
          </div>
          <div className="closing-crew" aria-hidden>
            {AGENTS.map((agent) => <AgentFace key={agent.id} agent={agent.id} />)}
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="site-brand"><Logo size={32} /><span><strong>GANGU</strong><small>{FULL_NAME}</small></span></div>
        <nav aria-label="Footer">
          <a href="#how">How it works</a><a href="#comfort">Comfort</a><a href="#status">What works today</a><a href="#questions">Questions</a>
        </nav>
        <p>Real ordering stays off until live store access and safety checks are ready.</p>
      </footer>
    </div>
  )
}
