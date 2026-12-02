# CallEnvoy design system

For the console and the public pages in `client/`. Read this before any UI work. The tokens live in
`client/src/global.css`; this file says when to use them and what the product never does. When a design
choice is corrected, the rule goes here in the same change.

## The idea

An operator's console. CallEnvoy places a phone call and a person watches it, sometimes with seconds to
act, so the screen is quiet until something needs them. Cool neutrals, and the phone's own colours for
what a call can do: green answers and acts, amber waits for you, red hangs up.

Picked on 2026-12-02 over a refined version of the earlier warm look (cream page, blue accent, Bricolage
Grotesque and Instrument Sans). References used: the call views of ElevenLabs and Vapi (a side panel of
facts, mono timestamps), Dialpad and Lyssna (a transcript set as a script), Base44 (plain lists).

## Constraints

- One accent (green). Amber and red are states, not decoration.
- Two typefaces, two weights (400 and 600).
- One primary action per screen. Everything else is a secondary or a link. A filled green button is either
  that primary or the answer to something that waits for the user (Answer, Join now, Allow, Send answer).
  "New call" in the navigation is quiet for that reason.
- No box around content that is only read.
- Every colour, size and radius is a token. No hex value, no `[...]` value in a class name.

## Colour

Light is the default; dark follows the device (`prefers-color-scheme`). Values for light / dark.

| Token | Value | Use |
|---|---|---|
| `page` | `#FFFFFF` / `#0E1110` | The page |
| `surface` | `#FFFFFF` / `#151918` | Inputs, the menu, a sheet, a selected row |
| `sunken` | `#F3F5F4` / `#1B201E` | The side navigation, inset areas (code, the audio meter), hover |
| `line` | `#E2E6E3` / `#29302D` | Hairlines between things |
| `edge` | `#868E89` / `#717A75` | The border of a control (3:1 on the page) |
| `ink` | `#121614` / `#ECEFED` | Text |
| `ink-soft` | `#36403B` / `#C7CDC9` | Secondary text |
| `ink-muted` | `#5C6661` / `#98A29C` | Help text, the names of facts |
| `accent`, `on-accent` | `#0E7A4D` / `#3DD68C` | Primary buttons, the selected thing, links (`link`) |
| `accent-soft`, `accent-ink` | `#DDF3E7` / `#12301F` | A selected tab or choice, the transcript line that plays |
| `attn`, `on-attn`, `attn-soft`, `attn-ink` | `#B45309` / `#F0A23B` | Something waits for the user: the alert, a question, "Needs your OK" |
| `live`, `live-soft`, `live-line`, `live-ink` | `#0E7A4D` / `#3DD68C` | A call that is talking, the answer button, saved notes |
| `hold`, `hold-soft`, `hold-ink` | `#A16207` / `#E0B050` | On hold, warnings |
| `danger`, `danger-soft`, `danger-line`, `danger-ink`, `danger-deep` | `#C0362C` / `#EC7B6F` | Hang up, delete, errors |
| `info`, `info-soft`, `info-ink` | `#2F6FA8` / `#7DB7E8` | Dialing, in the menu, an incoming call |
| `control` | `#ECEFED` / `#252B28` | Secondary buttons |

Text pairs were chosen for WCAG AA. A new pair gets checked before it ships.

## Type

IBM Plex Sans for everything; IBM Plex Mono for call timers, transcript timestamps, code and keys. Both
are self-hosted in `client/public/fonts` (Open Font License). Other numbers that change use
`tabular-nums` in Plex Sans.

| Role | Class | Size | Use |
|---|---|---|---|
| Display | `text-display-sm md:text-display` | 34 px on phones, 52 px from 768 px | The product page's headline. Nowhere else. |
| Title | `text-title` | 22 px, 600 | One per page: the page's name, or the business that was called |
| Heading | `text-heading` | 16 px, 600 | A section's title |
| Body | `text-body` | 15 px | Running text, transcript lines, inputs |
| Small | `text-small` | 14 px | Labels, help text, table cells, buttons in dense rows |
| Caption | `text-caption` | 13 px | Status marks, timestamps. Nothing is smaller. |

Use `<T v="...">` from `ui.tsx` for text. Running text stays under about 75 characters a line
(`max-w-read`). Headings say what the area is ("Provider keys", "How it went").

## Space, shape, depth

- Tailwind's 4 px scale. Inside a group 4 to 12 px; between groups on a page 24 px (`gap-6`); a section's
  title sits closer to its own content than to the section above.
- Radius: `rounded-control` (6 px) for buttons, inputs and rows that react; `rounded-box` (8 px) for
  panels, the sheet and the menu; `rounded-inner` (2 px) for a part inside a padded control;
  `rounded-full` for dots and the avatar.
- Structure is drawn with hairlines (`border-line`). There are no shadows: the sheet and the menu, which
  float above the page, are set off by a hairline too (and the sheet by the scrim behind it).
- Hit areas: 44 px (`min-h-11`); 40 px (`min-h-10`) in dense desktop rows.

## Layout

- From 1024 px the console has its navigation in a column at the left (`max-w-nav`); below that, a bar
  at the top with the links in a second row on phones.
- A page is a left-aligned column of at most 1080 px (`Screen`). Forms and running text are narrower
  (`max-w-read`, 680 px). The public pages, which have no side navigation, centre the column.
- The call page is a workspace from 1024 px: the call in the middle, and a side panel (`max-w-side`) with
  what the user can do and the call's facts. Below that the controls come first, then the transcript.
- Breakpoints: `md` 768 px, `lg` 1024 px. Write the phone layout first and add `md:` and `lg:` classes;
  use `useWide()` or `useSideNav()` only when the structure of the page changes, not its styling.

## Components (`client/src/components/ui.tsx`)

| Part | Use |
|---|---|
| `Screen`, `PageHead` | A page and its title row |
| `Section` | A titled part of a page under a hairline. The default container. |
| `Card` | A boxed panel, only for something a person acts on as one unit (a live call in a list) |
| `Fact` | A name and its value, in lists of facts |
| `T` | Text in a type role |
| `Button` | `primary` once per screen; `secondary`; `go` to answer or join a call; `danger` on the button that hangs up or deletes (in a list, the row's button that opens the confirming sheet is `outline`); `outline`; `link` |
| `Pill` | A status mark: a dot and a word, in the tone of the state |
| `Note` | A message in place: `hint`, `warn`, `saved`, `errsum`, `blocked` |
| `Field`, `TextField`, `Segmented`, `Choices`, `Chips`, `SwitchRow` | Form controls. Every control has a visible label. The selected choice looks the same in all of them and in the navigation: `accent-soft` with `accent-ink` text. |
| `Sheet` | A dialog for a confirmation or a permission explainer |
| `Disclosure`, `CopyBlock`, `TableHead`, `StatusLine`, `AudioMeter`, `StepNumber`, `Steps` | As named. A `CopyBlock` never wraps its code: it scrolls sideways. |

Something that waits for the user is shown one way everywhere: an amber frame on `attn-soft`, a pulsing
dot, the question as the heading, then the controls (`NeedsYou` in `CallDetail.tsx`, `AlertBanner`).

The transcript is set as a script: time in mono, who, what was said. It scrolls inside its own area, with a
hairline above and below. Events (a key pressed, on hold) are
muted lines in the same column as the words.

## States

Every screen that loads data has four states, and each is designed: loading (`Loading`), empty (say what
goes here and give the way to start), error (what happened and a "Try again"), and signed out or expired.
A form keeps what was typed when a save fails, and shows the error next to the field it belongs to.

## Motion

Three motions, all off under `prefers-reduced-motion`:

1. `animate-waits`: the slow pulse on the dot of something that waits for the user. Only there.
2. `animate-rise`: 180 ms, ease-out, for the sheet and the menu as they open.
3. `transition-opacity duration-150` on a control under the pointer or a press.

Nothing animates on a key press, and nothing a person sees many times a day animates.

## Copy

Plain words, the product's own: call, goal, hold, hand over, protected detail. A helper line says a thing
once. Buttons name the action ("Hang up", "Send answer"). No invented numbers or quotes.

## Never

- A gradient, a glow, glass, a shadow, or a second accent colour.
- A card around text that is only read; a card inside a card; a row of three identical cards.
- A coloured stripe on one side of a rounded box.
- A label in tracked capitals, or a small label above a heading.
- A pill-shaped button, or a status shown as a filled pill.
- A pulsing dot on anything that does not wait for the user.
- Emoji or drawn icons as content.
- A raw colour value or a one-off `[...]` size in a component.
- More than one primary button on a screen.

## Checks

- `pnpm --dir client run typecheck`, `pnpm --dir client test`, `pnpm --dir client run build`.
- Tailwind's own palette, type scale and radii are switched off in `global.css`, so a class such as
  `bg-blue-500` or `rounded-2xl` produces no style. It fails without an error: look at the page.
- No one-off values: `grep -rnE '[a-z0-9]-\[[^]]+\]' client/src --include='*.tsx' --include='*.ts'` prints nothing (CI runs it).
- Look at a changed screen at 1440, 768 and 390 px, in light and dark: `client/dev/shot.sh` takes the
  picture from the mock (`node client/dev/mock-api.mjs`).
