# GANGU design language

GANGU: Geriatric Assistant for Networked Guidance and Utility. A voice-first grocery helper for Indian families, used by older people who may not be comfortable with apps.

The order screen sets the look. Every other screen follows it.

## Theme

Daylight with Emerald: a white page, quiet grey-green cards, fresh vegetables, and one deep emerald panel where the person speaks. Seven illustrated agents show who is working.

The emerald panel is the one bold thing on a screen. Keep everything around it plain.

Do not bring back: the navy and yellow theme, the handwritten "parchi" slip, or the steel spice tin.

## Colour

Tokens are CSS variables in `frontend/styles/globals.css`. `tailwind.config.js` gives them Tailwind names. Never write a raw hex value in a component (illustrations and the logo are the exception).

| Token | Value | Use |
|---|---|---|
| `--page` | #FFFFFF | Page background |
| `--card` | #F3F6F3 | Cards, rail boxes, quiet landing bands |
| `--card-line` | transparent | Card edge. Drawn only in Higher contrast |
| `--surface` | #FFFFFF | Fields, dialogs, the suggested option |
| `--surface-sunken` | #E7EEE9 | Chips, waiting agents, quiet boxes |
| `--brand` | #0A6B62 | Done, live price, links, selected edges |
| `--brand-strong` | #07524B | Button hover |
| `--brand-deep` | #063F3A | Text on green tint, focus ring |
| `--brand-soft`, `--brand-line` | #DDF0EA, #8FCBBF | Selected items, reasons |
| `--panel`, `--panel-band` | emerald gradients | The speak panel, full-width bands, the current page in the rail |
| `--on-panel` | #D8F1EC | Second-level text on emerald. First-level text is white |
| `--button` | emerald gradient | Main buttons |
| `--ink`, `--ink-muted` | #0D1A18, #4B5C58 | Text |
| `--line`, `--line-strong` | #DDE5DF, #73867F | Dividers, field and button edges |
| `--amber`, `--amber-ink`, `--amber-soft` | #F2A81D, #8A3F08, #FEF1DA | The working agent, where the person must act, and estimated prices |
| `--danger`, `--danger-soft` | #A8261A, #FDECEA | Errors, stop, delete |

Amber means "look here": the agent that is working now, or "your turn". Do not use it as decoration.

## Type

- Headings and text: Schibsted Grotesk. Headings are 800 with tight tracking.
- Hindi: Poppins Devanagari, loaded as the next font in the stack. Mark Hindi with `lang="hi"`, which removes tight tracking and adds line height.
- The root size is 18px, or 21px with Larger text. Scale: `--step--1` .875rem to `--step-5` 3.25rem. Nothing goes below 12px, and running text never goes below `--step--1`.
- Sentence case everywhere. No all-caps labels.

## Shape

Speak panel 32px, cards 28px (`--radius-card`), buttons and fields 16px (`--radius-control`), small parts 12px (`--radius-small`). Cards have no shadow and no edge: the grey-green fill separates them from the page. `--shadow-panel` is for the speak panel, `--shadow-button` for main buttons, `--shadow-float` for dialogs, toasts and the save bar.

## Pictures

Photos are in `frontend/public/produce`. The cut-out vegetables appear in two places only: on the speak panel and in the landing hero. They are decoration, so they have no text alternative, and text never runs over them. Photos on `Shelf` show the item that the tile orders.

All five come from Pexels, whose licence allows free commercial use without credit: photos 17236203 (flour), 4324359 (milk), 35797059 (tea), 7090131 (chickpeas) and 40581877 (vegetables).

## Components

| Component | Where | Notes |
|---|---|---|
| `AgentFace` | `components/agents/AgentFace.tsx` | Seven characters. States: idle, waiting (eyes closed), working (moves), done. Decorative, so always write the name beside it |
| `AGENTS`, `FULL_NAME` | `lib/agents.ts` | One source for agent names, jobs and backend step keys |
| Request progress | `AgentTimeline.tsx` | All seven agents, always on the right on desktop. Waiting is plain, Working is an amber card, Done is a green-tint card with a tick, Your turn and Stopped also carry a label. While it works, a red "Cancel order" button sits at the top |
| Live demo | `landing/PipelineDemo.tsx` | Agents stand around one spoken request. Stops at Purchase until the visitor says yes. Has a pause button |
| Speak panel | `.speak-panel` | Greeting, mic and typing field. After a request it becomes `.is-compact`: a small mic beside the person's own words, so the results move up |
| Shelf | `components/app/Shelf.tsx` | Four everyday items to tap. Hidden while the agents work and while there are options to choose from |
| Buttons | `.btn-primary`, `.btn-secondary`, `.btn-speak` | 48px minimum, 56 to 60px for the main action |
| Mic | `.mic-button`, `VoiceInput.tsx` | 132px, white on the emerald panel (84px when compact); red while listening. States: Tap and speak, Opening the microphone, Listening. A 2.5 second pause ends the request |
| Cards | `.surface-card` with `.panel` | Today shows only after an order today |
| Options | `.options-list` | The suggestion is white with a green edge and a reason; the others are plain cards |
| Pills | `.pill`, `.data-source` | Status is a word and a colour, never colour alone |
| Empty state | `.empty` | A face, one line on what goes here, one button |

## Logo

The talking bag: a shopping bag, a speech bubble and a smile in one shape. `components/Logo.tsx` draws it. `app/icon.svg` and `app/apple-icon.png` are the browser and phone icons.

- Write "GANGU" beside it, with the full form in small text where there is room.
- On emerald or dark backgrounds, use the white bag with green eyes and smile.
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

Rail 264px from 1024px up, bottom tabs below that. Order screen: main column and a 384px progress column from 1100px; one column below. On phones the vegetables sit above the greeting. Account pages are at most 64rem wide.
