'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Check, ChevronDown, Eye, LockKeyhole, Menu, Mic, ShieldCheck, ShoppingBasket, ListChecks, Type, X } from 'lucide-react'
import Logo from '@/components/Logo'
import { useGANGUStore } from '@/lib/store'

const SAMPLES = [
  {
    label: 'Morning basics',
    request: 'Do kilo atta aur ek litre doodh',
    items: [{ name: 'Atta, whole wheat', qty: '2 kg' }, { name: 'Milk, toned', qty: '1 litre' }],
    note: 'Quantities kept exactly as you said them',
  },
  {
    label: 'Breakfast help',
    request: 'Papa ke liye sugar-free nashta',
    items: [{ name: 'Oats, no added sugar', qty: '1 pack' }, { name: 'Multigrain bread', qty: '1 loaf' }],
    note: 'Your preference stays on the list',
  },
  {
    label: 'Weekly repeat',
    request: 'Pichhle hafte wali list repeat karo',
    items: [{ name: 'Saved list, 6 items', qty: 'edit first' }, { name: 'Tea leaves', qty: '250 g' }],
    note: 'Nothing is ordered until you check it',
  },
] as const

const STEPS = [
  { title: 'Say or type your list', copy: 'Use everyday words in Hindi, English or Hinglish. No commands to learn.', example: 'aadha kilo dal aur chai patti' },
  { title: 'GANGU writes it down', copy: 'Your words become a clear list with quantities, so you can spot a mistake early.', example: 'Toor dal 500 g, tea 250 g' },
  { title: 'Stores are compared', copy: 'Price, delivery time and whether the data is live or estimated, side by side.', example: 'Zepto ₹119 live, 12 min' },
  { title: 'You say yes, or not', copy: 'Item, address, payment and total on one screen. Nothing is bought before you confirm.', example: 'Confirm order, ₹119' },
] as const

const STATUS = [
  { icon: LockKeyhole, title: 'Secure sign-in', copy: 'Google or Indian mobile OTP through Firebase. Every request is checked on the server.', state: 'Working now', tone: 'ok' },
  { icon: ShieldCheck, title: 'Review before ordering', copy: 'Item, price, address, payment and data source appear together before you confirm.', state: 'Working now', tone: 'ok' },
  { icon: ListChecks, title: 'Lists, family and preferences', copy: 'Saved in this browser for now. Syncing across devices is planned.', state: 'This device only', tone: 'local' },
  { icon: ShoppingBasket, title: 'Swiggy Instamart', copy: 'Builders Club approval received. Connection and credentials are being set up, so Swiggy checkout is not live yet.', state: 'Being connected', tone: 'pending' },
] as const

const FAQS = [
  ['Does GANGU order things on its own?', 'No. Every option goes to a review screen first, and real purchasing stays switched off unless the backend safety settings and live store data are both enabled.'],
  ['Are prices and stock live?', 'Only when a connected store returns live data, and then it says "Live price". Estimated and demo results are labelled so you never mistake them for current stock.'],
  ['Which languages can I use?', 'Hindi, English or a mix of both. How well speech is recognised depends on your browser and microphone.'],
  ['Can I use it without speaking?', 'Yes. Typing always works, including when the microphone is blocked or the browser has no voice support.'],
  ['How does sign-in work?', 'With Google or a one-time code sent to an Indian mobile number. GANGU will never ask you for that code by phone or chat.'],
  ['Is Swiggy connected?', 'Not yet. Approval has come through and the connection is being set up. GANGU will say clearly when Swiggy checkout is live.'],
] as const

export default function Home() {
  const auth = useGANGUStore((state) => state.auth)
  const settings = useGANGUStore((state) => state.settings)
  const updateSettings = useGANGUStore((state) => state.updateSettings)
  const [active, setActive] = useState(0)
  const [menuOpen, setMenuOpen] = useState(false)
  const destination = auth.isAuthenticated ? '/app' : '/signup'
  const actionLabel = auth.isAuthenticated ? 'Open your list' : 'Start your list'
  const sample = SAMPLES[active]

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
        <Link href="/" className="site-brand" aria-label="GANGU home">
          <Logo size={40} />
          <span><strong>GANGU</strong><small>grocery help by voice</small></span>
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
            <h1 id="hero-title">Say your list the way you&apos;d tell the kirana bhaiya.</h1>
            <p className="hero-lede">
              Speak or type in Hindi, English or Hinglish. GANGU writes it down, compares stores, and waits for your yes before anything is ordered.
            </p>
            <div className="hero-actions">
              <Link href={destination} className="btn-speak"><Mic aria-hidden /> {actionLabel}</Link>
              <a href="#how" className="btn-secondary">See how it works</a>
            </div>
            <p className="hero-promise"><ShieldCheck aria-hidden /> Nothing is bought without your confirmation.</p>
          </div>

          <figure className="hero-preview" aria-labelledby="sample-caption">
            <div className="sample-tabs" role="tablist" aria-label="Sample requests">
              {SAMPLES.map((s, index) => (
                <button
                  key={s.label}
                  role="tab"
                  id={`sample-tab-${index}`}
                  aria-selected={active === index}
                  aria-controls="sample-panel"
                  tabIndex={active === index ? 0 : -1}
                  onClick={() => setActive(index)}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                      const next = (index + (e.key === 'ArrowRight' ? 1 : SAMPLES.length - 1)) % SAMPLES.length
                      setActive(next)
                      document.getElementById(`sample-tab-${next}`)?.focus()
                    }
                  }}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <div id="sample-panel" role="tabpanel" aria-labelledby={`sample-tab-${active}`} className="preview-card" key={active}>
              <div className="preview-said">
                <span className="preview-mic" aria-hidden><Mic /></span>
                <div><p className="preview-label">You say</p><p className="preview-request">&ldquo;{sample.request}&rdquo;</p></div>
              </div>
              <ol className="preview-agents" aria-label="Agents">
                {['Intent agent', 'Search agent', 'Comparison agent'].map((name, i) => (
                  <li key={name} style={{ animationDelay: `${0.3 + i * 0.3}s` }}><Check aria-hidden strokeWidth={3} />{name}</li>
                ))}
              </ol>
              <p className="preview-label">GANGU understood</p>
              <ul className="preview-items">
                {sample.items.map((item, i) => (
                  <li key={item.name} style={{ animationDelay: `${1.2 + i * 0.2}s` }}>
                    <span>{item.name}</span>
                    <strong>{item.qty}</strong>
                  </li>
                ))}
              </ul>
              <p className="preview-note" style={{ animationDelay: '1.7s' }}><ShieldCheck aria-hidden /> {sample.note}</p>
            </div>
            <figcaption id="sample-caption">A sample of how GANGU reads a request. It uses no live store data.</figcaption>
          </figure>
        </section>

        <section id="how" className="band how" aria-labelledby="how-title">
          <div className="band-inner">
            <h2 id="how-title">From your words to your doorstep, in four steps</h2>
            <ol className="how-steps">
              {STEPS.map((step, index) => (
                <li key={step.title}>
                  <span className="how-number" aria-hidden>{index + 1}</span>
                  <h3>{step.title}</h3>
                  <p>{step.copy}</p>
                  <p className="how-example">{step.example}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="comfort" className="band comfort" aria-labelledby="comfort-title">
          <div className="band-inner comfort-grid">
            <div className="comfort-copy">
              <h2 id="comfort-title">Made for parents and grandparents, and the family helping them</h2>
              <p>Big buttons, readable text and plain words. If reading is hard, make the text larger or the contrast stronger. GANGU remembers your choice on this device.</p>
              <ul className="comfort-list">
                <li><Mic aria-hidden /><span><strong>One big button to speak.</strong> Typing is always there too.</span></li>
                <li><Type aria-hidden /><span><strong>Text you can read without glasses.</strong> 18px to start, larger if you like.</span></li>
                <li><Eye aria-hidden /><span><strong>Clear status at every step.</strong> No spinning wheel with no explanation.</span></li>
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
                <p>Tap and speak your list</p>
                <p className="comfort-preview-input">ek packet namak</p>
              </div>
            </div>
          </div>
        </section>

        <section id="status" className="band status" aria-labelledby="status-title">
          <div className="band-inner">
            <h2 id="status-title">What works today, and what is still being built</h2>
            <p className="band-lede">GANGU is honest about its limits, so you always know what will happen.</p>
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
            <h2 id="closing-title">Start with one sentence.</h2>
            <p>Sign in with Google or your mobile number, then say what you need.</p>
            <Link href={destination} className="btn-speak"><Mic aria-hidden /> {actionLabel}</Link>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="site-brand"><Logo size={32} /><span><strong>GANGU</strong><small>Built in India for calmer grocery shopping</small></span></div>
        <nav aria-label="Footer">
          <a href="#how">How it works</a><a href="#comfort">Comfort</a><a href="#status">What works today</a><a href="#questions">Questions</a>
        </nav>
        <p>Real purchasing stays off until live store access and safety checks are complete.</p>
      </footer>
    </div>
  )
}
