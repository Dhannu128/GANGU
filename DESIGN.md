# GANGU design language

GANGU: Geriatric Assistant for Networked Guidance and Utility. A voice-first grocery helper for Indian families, used by older people who may not be comfortable with apps.

The order screen sets the look. Every other screen follows it.

## Theme

Calm, friendly, clear. White cards on a cool page, one teal lead colour, and seven illustrated agents who show who is working.

Do not bring back: the navy and yellow theme, the handwritten "parchi" slip, or the steel spice tin.

## Colour

Tokens are CSS variables in `frontend/styles/globals.css`. `tailwind.config.js` gives them Tailwind names. Never write a raw hex value in a component (illustrations and the logo are the exception).

| Token | Value | Use |
|---|---|---|
| `--page` | #F3F7FB | Page background |
| `--surface` | #FFFFFF | Cards, rail, dialogs |
| `--surface-sunken` | #EAF2F7 | Chips, waiting agents, quiet boxes |
| `--brand` | #0F766E | Mic, main buttons, done, live price |
| `--brand-strong` | #115E59 | Button hover |
| `--brand-deep` | #0A4F4A | Full-width bands, text on teal tint, focus ring |
| `--brand-soft`, `--brand-line` | #DDF3F0, #9ED7D0 | Selected items, reasons |
| `--ink`, `--ink-muted` | #102033, #4F6072 | Text |
| `--line`, `--line-strong` | #D4DEE8, #75899C | Card edges, field and button edges |
| `--amber`, `--amber-ink`, `--amber-soft` | #F2A81D, #8A3F08, #FEF1DA | The working agent, where the person must act, and estimated prices |
| `--danger`, `--danger-soft` | #A8261A, #FDECEA | Errors, stop, delete |

Amber means "look here": the agent that is working now, or "your turn". Do not use it as decoration.

## Type

- Headings: Plus Jakarta Sans 800, tracking -0.025em.
- Text: Inter.
- Hindi: Poppins Devanagari, loaded as the next font in both stacks. Mark Hindi with `lang="hi"`, which removes tight tracking and adds line height.
- The root size is 18px, or 21px with Larger text. Scale: `--step--1` .875rem to `--step-5` 3.25rem. Nothing goes below 12px, and running text never goes below `--step--1`.
- Sentence case everywhere. No all-caps labels.

## Shape

Cards 20px (`--radius-card`), buttons and fields 13px (`--radius-control`), small parts 10px. Cards use `--shadow-card`; dialogs, toasts and the save bar use `--shadow-float`.

## Components

| Component | Where | Notes |
|---|---|---|
| `AgentFace` | `components/agents/AgentFace.tsx` | Seven characters. States: idle, waiting (eyes closed), working (moves), done. Decorative, so always write the name beside it |
| `AGENTS`, `FULL_NAME` | `lib/agents.ts` | One source for agent names, jobs and backend step keys |
| Request progress | `AgentTimeline.tsx` | All seven agents, always on the right on desktop. Waiting is plain, Working is an amber card, Done is a teal-tint card with a tick, Your turn and Stopped also carry a label. While it works, a red "Cancel order" button sits at the top |
| Live demo | `landing/PipelineDemo.tsx` | Agents stand around one spoken request. Stops at Purchase until the visitor says yes. Has a pause button |
| Buttons | `.btn-primary`, `.btn-secondary`, `.btn-speak`, `.btn-example` | 48px minimum, 56 to 60px for the main action |
| Mic | `.mic-button`, `VoiceInput.tsx` | 116px, teal; red while listening. States: Tap and speak, Opening the microphone, Listening. A 2.5 second pause ends the request |
| Cards | `.surface-card` with `.panel` | |
| Options | `.options-list` | The suggestion has a teal edge and a reason |
| Pills | `.pill`, `.data-source` | Status is a word and a colour, never colour alone |
| Empty state | `.empty` | A face, one line on what goes here, one button |

## Logo

The talking bag: a shopping bag, a speech bubble and a smile in one shape. `components/Logo.tsx` draws it. `app/icon.svg` and `app/apple-icon.png` are the browser and phone icons.

- Write "GANGU" beside it, with the full form in small text where there is room.
- On teal or dark backgrounds, use the white bag with teal eyes and smile.
- Keep it at least 16px tall. Do not recolour, tilt or outline it.

## Words

Product names, headings, buttons and results are in English: "White chickpeas", not "Kabuli chana". Hindi and Hinglish appear only as examples of what a person might say.


Short and spoken. "Tap and speak", "Is this right?", "Done! Your order is placed". Put the amount on the button that spends money. Say "your yes", not "authorisation". Never call a price live unless its source is `live_zepto_mcp`.

## Access

- Text contrast is at least 4.5:1, field edges at least 3:1.
- Every control is at least 48 by 48px and has a visible focus ring.
- Higher contrast changes the tokens only, under `html.gangu-high-contrast`.
- With reduced motion, the demo goes straight to the "your yes" step.

## Layout

Rail 264px from 1024px up, bottom tabs below that. Order screen: main column and a 384px progress column from 1100px; one column below. Account pages are at most 64rem wide.
