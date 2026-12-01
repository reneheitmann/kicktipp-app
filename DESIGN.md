---
name: Kicktipp Auswertung
description: Ruhiges Verwaltungstool für eine private Kicktipp-Tipprunde — Einsätze, Gewinne, Konten, in Apple-Optik
colors:
  primary: "#b51a00"
  primary-hover: "#9f1700"
  ink: "#1d1d1f"
  ink-muted: "#6e6e73"
  border: "#e0e0e5"
  input-border: "#d1d1d6"
  surface: "#ffffff"
  background: "#f2f2f7"
  fill: "#e9e9ee"
  positive: "#059669"
  positive-small: "#047857"
  positive-bg: "#ecfdf5"
  warning: "#b45309"
  warning-bg: "#fffbeb"
  negative: "#b91c1c"
  negative-bg: "#fef2f2"
typography:
  largeTitle:
    fontFamily: "-apple-system, BlinkMacSystemFont, system-ui, 'Segoe UI', Roboto, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.021em"
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, system-ui, 'Segoe UI', Roboto, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  bodySmall:
    fontFamily: "-apple-system, BlinkMacSystemFont, system-ui, 'Segoe UI', Roboto, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "-apple-system, BlinkMacSystemFont, system-ui, 'Segoe UI', Roboto, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.4
rounded:
  lg: "10px"
  xl: "14px"
  2xl: "20px"
  full: "9999px"
spacing:
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
motion:
  ease-out: "cubic-bezier(0.23, 1, 0.32, 1)"
  ease-drawer: "cubic-bezier(0.32, 0.72, 0, 1)"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "#ffffff"
    rounded: "{rounded.full}"
    padding: "10px 20px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-secondary:
    backgroundColor: "{colors.fill}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: "10px 20px"
  button-danger:
    backgroundColor: "{colors.negative-bg}"
    textColor: "{colors.negative}"
    rounded: "{rounded.full}"
    padding: "10px 20px"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.xl}"
    padding: "16px"
  badge:
    rounded: "{rounded.full}"
    padding: "4px 10px"
---

# Design System: Kicktipp Auswertung

## 1. Overview

**Creative North Star: "Der Ruhige Kontoauszug" – in Apple-Optik**

Die App soll wirken wie ein gut gemachter Kontoauszug in einer Apple-App:
nichts lenkt von den Zahlen ab, jede Fläche hat einen klaren Zweck, und die
einzige Farbe, die Aufmerksamkeit bekommt, ist die Primärfarbe. Die Formensprache
folgt iOS/macOS (Systemschrift, Systemgrau, gruppierte weiße Karten auf
hellgrauem Grund, durchscheinende Navigation, Sheets von unten), die Haltung
bleibt die eines seriösen Finanzwerkzeugs. Für eine private Tippgemeinschaft
mit gemischt technikaffinen Nutzern (auch Eltern, auch am Handy) muss die
Oberfläche auf den ersten Blick verständlich sein, nicht beeindruckend.

Abgelehnt bleibt, was PRODUCT.md als Anti-Referenz nennt: SaaS-Marketing-
Design (Gradient-Hero, große Claims, Feature-Grids) und ein verspielter
Consumer-Look. Apple-Optik heißt hier Zurückhaltung und Präzision, nicht
Effekte.

**Key Characteristics:**
- Eine einzige Akzentfarbe, sparsam eingesetzt
- Weiße Karten auf systemgrauem Grund, abgegrenzt über Fläche statt Schatten
- Ein Schriftschnitt (Systemschrift), Hierarchie über Größe, Gewicht und Tracking
- Durchscheinendes Material nur für schwebende Chrome (Kopfzeile, Seitenleiste, Menü)
- Bewegung nur mit Zweck: Druck-Feedback, Sheets, Menüs vom Auslöser aus
- Statusfarben (Grün/Amber/Rot) ausschließlich für Geld-Zustände

## 2. Colors

Die Tailwind-`slate`-Palette ist in `src/index.css` (`@theme`) zentral auf
Apples neutrale Systemgrautöne umgebogen. Im Code steht deshalb weiter
`slate-*`, gerendert wird Systemgrau – neue Komponenten nutzen ebenfalls
`slate-*`, keine eigenen Grauwerte.

### Primary
- **Gedecktes Ziegelrot** (`#b51a00`): Primär-Buttons, aktive Navigation.
  Zur Laufzeit unter Admin → Erscheinungsbild konfigurierbar
  (`--color-primary` / `--color-primary-hover`, siehe `src/index.css` und
  `AppBrandingProvider`); der hier dokumentierte Wert ist der aktuell
  eingestellte, nicht der Code-Default (`#0f172a`).
- **Gedecktes Ziegelrot, dunkel** (`#9f1700`): Hover-Zustand.

### Neutral (Systemgrau, gemappt auf `slate-*`)
| Token | Wert | Einsatz |
| --- | --- | --- |
| `slate-50` | `#f2f2f7` | Seitenhintergrund (systemGroupedBackground), Hover auf Zeilen |
| `slate-100` | `#e9e9ee` | Sekundär-Buttons, Füllflächen |
| `slate-200` | `#e0e0e5` | Kartenrand, Trennlinien |
| `slate-300` | `#d1d1d6` | Rand von Eingabefeldern |
| `slate-400` | `#aeaeb2` | nur Nicht-Text (Icons, Linien) – nie für Text |
| `slate-500` | `#6e6e73` | gedämpfter Text (5,1:1 auf Weiß, 4,5:1 auf `slate-50`) |
| `slate-600`–`700` | `#545458` / `#3a3a3c` | Sekundärtext mit mehr Gewicht |
| `slate-900` | `#1d1d1f` | Haupttext, Überschriften, Fokusrand |

### Status (nur für Geld-/Zustandsanzeigen)
- **Guthaben-Grün** (`#059669`, `emerald-600`): nur große, fette Beträge
  (`text-lg`+ und `font-semibold`).
- **Guthaben-Grün, klein** (`#047857`, `emerald-700`): dieselbe Bedeutung bei
  normaler Textgröße. Faustregel: groß+fett → `emerald-600`, sonst `emerald-700`.
- **Offen-Amber** (`#b45309` / `#fffbeb`): offene Beträge, Warnungen.
- **Fehler-Rot** (`#b91c1c` / `#fef2f2`): Löschen-Aktionen, Fehlermeldungen.

Apples knallige Systemfarben (`systemGreen` usw.) werden bewusst nicht
übernommen – sie verfehlen auf Weiß den Kontrast für Text.

### Named Rules
**The One Accent Rule.** Die Primärfarbe erscheint auf Primär-Buttons, der
aktiven Navigation und – als System-Tint wie bei Apple – auf Checkboxen/
Radiobuttons (`accent-color`). Nirgendwo sonst: keine farbigen Icons,
Überschriften oder Deko-Ränder.

**The Focus-Stays-Neutral Rule.** Eingabefelder fokussieren mit
`focus:border-slate-900`, nicht mit der konfigurierbaren Primärfarbe – das
hält Formulare lesbar, egal welche Primärfarbe ein Admin wählt.

**The 4.5:1 Rule.** Jede Textfarbe muss gegen ihren Hintergrund WCAG AA
erreichen: 4,5:1 bei normaler Größe, 3:1 erst ab `text-lg` + `font-semibold`.
Vor jeder neuen Textfarbe den Kontrast rechnen, nicht schätzen – auch gegen
`slate-50`, den grauen Seitenhintergrund.

## 3. Typography

**Schrift:** `-apple-system, BlinkMacSystemFont, system-ui, …` – auf Apple-
Geräten SF Pro mit optischer Größenanpassung, sonst die jeweilige
Systemschrift. Ein einziger Schriftschnitt, kein zweiter für Überschriften.

### Hierarchy
- **Large Title** (700, 1.75rem/28px, `leading-tight`, Tracking −0.021em):
  Seitenüberschrift (`h1`). Klassen: `text-[1.75rem] leading-tight font-bold`.
- **Section** (600, 1rem): Abschnittsüberschriften (`h2`/`h3`, Tracking −0.012em).
- **Body** (400, 1rem): Eingaben, Fließtext.
- **Body Small** (400, 0.875rem): Tabellenzellen, Sekundärtext – häufigster Stil.
- **Label** (500, 0.75rem): Badges, Formular-Labels, Hilfstexte.

### Named Rules
**Size-Specific Tracking.** Große Schrift läuft enger (h1 −0.021em, h2/h3
−0.012em, global im `base`-Layer gesetzt), kleine bleibt bei 0. Keine feste
`letter-spacing` für alle Größen.

**Large Title, kein Hero.** Der Seitentitel ist Apples „Large Title“, nicht
mehr. Keine größeren Display-Größen, keine Marketing-Typografie.

**Tabular Numbers.** Tabellen nutzen `tabular-nums` (global), damit Beträge
und Platzierungen bündig untereinanderstehen.

## 4. Elevation & Materials

Flach im Ruhezustand: Karten grenzen sich als weiße Fläche gegen den
systemgrauen Hintergrund ab (plus `slate-200`-Rand), nicht über Schatten.

### Materials
Durchscheinendes Material (`bg-white/70–90` + `backdrop-blur-xl`, Klasse
`material`) ist schwebender Chrome vorbehalten: mobile Kopfzeile (Inhalt
scrollt darunter), Desktop-Seitenleiste, Handy-Menü. Nie auf Karten oder
Inhalt, nie zwei helle Materialien übereinander.

**Wichtig:** `backdrop-filter` macht ein Element zum Bezugsrahmen für
`position: fixed`-Kinder. Material deshalb als eigene, leere Hintergrund-
ebene (`absolute inset-0 -z-10`) einziehen, wenn das Element fixed-Kinder
hat (siehe mobile Kopfzeile in `AppShell.tsx`).

`prefers-reduced-transparency: reduce` macht alle `.material`-Flächen
deckend weiß.

### Shadow Vocabulary
- **Overlay** (`shadow-xl`): Modal/Sheet.
- **Menü** (`shadow-lg`): Handy-Menü.
- **Betont** (`shadow-md`): einzig die „Mein Konto“-Karte auf dem Dashboard.

## 5. Motion

Bewegung nur mit Zweck (Rückmeldung, räumlicher Zusammenhang, Vermeidung
harter Sprünge). Häufig genutzte, tastaturgesteuerte Aktionen animieren nicht.

| Element | Umsetzung |
| --- | --- |
| Druck-Feedback Button | `active:scale-[0.97]`, 150ms `--ease-out` |
| Druck-Feedback Link | `opacity: 0.6` auf `:active`, 150ms (global) |
| Sheet (Modal, Handy) | von unten, `starting:translate-y-full`, 400ms `--ease-drawer` |
| Modal (Desktop) | `starting:scale-95 starting:opacity-0`, 200ms `--ease-out`, mittig |
| Menü | wächst vom Auslöser (`origin-top-left`, `starting:scale-95`), 200ms |
| Chevron auf-/zuklappen | `rotate-90`, 200ms `--ease-out` |

### Named Rules
**Transitions + `@starting-style`, keine Keyframes.** Eintritte über
Tailwinds `starting:`-Variante, damit alles unterbrechbar bleibt und kein JS
nötig ist.

**Nie aus `scale(0)`.** Eintritte starten bei `scale-95` + `opacity-0`.

**Nur `transform`/`opacity` animieren** (inkl. `translate`/`scale`), nie
Layout-Eigenschaften; `transition-[…]` mit expliziten Eigenschaften statt `all`.

**Reduced Motion.** `prefers-reduced-motion: reduce` verkürzt alle
Übergänge global auf 1ms.

Bekannte Lücke: Modals blenden nicht aus (der Aufrufer entfernt sie sofort),
und Sheets lassen sich nicht per Wischen schließen – deshalb auch kein Griff.

## 6. Components

### Buttons (`src/components/ui/Button.tsx`)
- **Shape:** Pille (`rounded-full`), `px-5 py-2.5`, `text-sm font-medium`.
- **Primary:** `bg-[var(--color-primary)]` / Weiß.
- **Secondary:** `bg-slate-100` / `slate-900`.
- **Danger:** `bg-red-50` / `red-700`.
- **States:** Hover nur über Tailwinds `hover:` (in v4 automatisch auf
  Hover-fähige Geräte beschränkt), `active:scale-[0.97]`, `disabled:opacity-50`.

### Cards / Containers
`rounded-xl border border-slate-200 bg-white p-4` – weiterhin das eine
Kartenmuster der App. Durch die gemappten Tokens ergibt das 14px Radius und
einen kaum sichtbaren Rand auf grauem Grund.

### Inputs / Fields
- `rounded-lg border border-slate-300 px-3 py-2`, weißer Hintergrund (global
  im `base`-Layer, sonst verschwinden Felder auf dem grauen Grund).
- Fokus: `focus:border-slate-900 focus:outline-none`.
- Auswahllisten: `appearance: none` mit eigenem Chevron (global in `index.css`).
- Auf Touch-Geräten mindestens 16px Schrift (sonst zoomt iOS hinein).
- Passende Tastatur: `inputMode="decimal"` für Beträge, `type="email"` usw.

### Badges
`rounded-full px-2.5 py-1 text-xs font-medium`, Töne `neutral`/`positive`/
`warning`/`negative` – nur für Status, nie dekorativ.

### Chevrons
`Chevron` aus `CollapsibleSection.tsx` (SF-Symbols-artig) statt ▶/▼-Glyphen
für Auf-/Zuklappen.

### Modal / Sheet (`src/components/ui/Modal.tsx`)
Handy: Sheet von unten mit `rounded-t-2xl`, Safe-Area-Abstand unten,
`overscroll-contain`. Desktop: mittig, `rounded-2xl`. Runder grauer
Schließen-Knopf (sichtbar 28px, Trefferfläche 44px).

### Navigation
- **Desktop:** Seitenleiste aus Material, aktiver Eintrag
  `bg-[var(--color-primary)] text-white`.
- **Mobile:** durchscheinende, mitlaufende Kopfzeile; Hamburger öffnet ein
  Menü, das aus der Ecke heraus wächst (kein Bottom-Sheet).

### Touch & Mobile (global in `src/index.css`)
- Alle interaktiven Elemente mind. 44px hoch **und breit**.
- Kein Tap-Highlight, `touch-action: manipulation`, kein Markieren von
  Button-Text, kein Pull-to-Refresh der ganzen Seite.
- `theme-color` = Seitenhintergrund (`#f2f2f7`).
- Zoom wird nie gesperrt.

## 7. Do's and Don'ts

### Do:
- **Do** neue Grautöne über `slate-*` nehmen – sie sind bereits Systemgrau.
- **Do** jede Karte als `rounded-xl border border-slate-200 bg-white p-4` bauen.
- **Do** Seitentitel als Large Title (`text-[1.75rem] leading-tight font-bold`).
- **Do** Buttons über die `Button`-Komponente (Pille), nicht mit eigenen Klassen.
- **Do** Popups über `Modal`, Auf-/Zuklappen über `CollapsibleSection`/`Chevron`.
- **Do** Eintritte mit `starting:` + `--ease-out`/`--ease-drawer`.
- **Do** vor jeder neuen Textfarbe den Kontrast rechnen (auch gegen `slate-50`).
- **Do** mobile Änderungen am echten Gerät prüfen (Unschärfe, Tippgefühl,
  Safe-Areas, Tastatur lassen sich in der Emulation nicht beurteilen).

### Don't:
- **Don't** Gradient-Hero, Marketing-Claims, Feature-Grids, verspielte Effekte.
- **Don't** Material/Unschärfe auf Karten oder Inhalt.
- **Don't** `backdrop-filter` direkt auf ein Element mit `fixed`-Kindern.
- **Don't** Schatten als Standard-Zustand von Karten.
- **Don't** eine zweite Schriftart einführen.
- **Don't** `text-slate-400` für Text oder `text-emerald-600` bei normaler Größe.
- **Don't** Keyframes für UI-Übergänge, `transition: all`, Eintritt aus `scale(0)`.
- **Don't** `user-scalable=no`/`maximum-scale` – stattdessen 16px-Eingabefelder.
- **Don't** `border-left`/`border-right` > 1px als farbigen Akzent.
