# Kicktipp Auswertung

## Design Context

Register: **product** (App-UI, kein Marketing). Siehe `PRODUCT.md` und
`DESIGN.md` für die vollständige Produkt-/Design-Spezifikation.

North Star: **"Der Ruhige Kontoauszug" in Apple-Optik** — Systemschrift,
Systemgrau, weiße Karten auf hellgrauem Grund, klare Zahlen, eine einzige
Akzentfarbe (`--color-primary`, admin-konfigurierbar), keine Marketing-/
SaaS-Ästhetik.

Kernregeln:
- `slate-*` ist in `src/index.css` auf Apple-Systemgrau gemappt – Grautöne
  immer über `slate-*`, keine eigenen Werte.
- Primärfarbe nur auf Primär-Buttons, aktiver Navigation und als Tint von
  Checkboxen/Radios.
- Karten immer `rounded-xl border border-slate-200 bg-white p-4`.
- Seitentitel: `text-[1.75rem] leading-tight font-bold` (Large Title).
- Buttons über `Button` (Pille), Popups über `Modal` (Sheet), Auf-/Zuklappen
  über `CollapsibleSection`/`Chevron`.
- Statusfarben (Grün/Amber/Rot) nur für Geld-Zustände, nie dekorativ.
- Kein zweiter Schriftschnitt, keine Schatten als Standard, Material/
  Unschärfe nur für schwebende Navigation.
- Bewegung: Transitions mit `starting:` und `--ease-out`/`--ease-drawer`,
  nur `transform`/`opacity`, nie aus `scale(0)`.
