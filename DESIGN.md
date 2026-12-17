# DESIGN.md - Petualangan 3D Damar Kurung Gresik

## Design Read
Reading this as: Interactive 3D cultural education web app for Indonesian elementary school students (SD), in a warm Gresik storybook lantern-night visual language, dial **ENERGY 2 / RHYTHM 2 / MOTION 2**.

## Visual Identity & Motif
- **Identity Motif**: Traditional **tumpal** (triangular paper-cut border ornament) found along the upper and lower wooden frames of authentic Gresik Damar Kurung lanterns. Used consistently on both the 3D lantern texture frames and the 2D HUD header/drawer trim.
- **Focal Point**: The interactive 3D Damar Kurung lantern occupies the center viewport at all times; HUD panels stay compact along the edges so the 3D craft remains the single primary focus.

## Color Palette (3 Core + 1 Deliberate Accent)
1. **Core 1 - Gresik Night Indigo**: `#0E1624` (canvas), `#152033` (panel), `#1C2A42` (interactive surface). Chosen because Damar Kurung is a traditional night lantern whose warm inner light glows best against a night sky.
2. **Core 2 - Lantern Paper Cream**: `#FFF7E8` (primary text), `#D0C8BA` (secondary text). Inspired by translucent *kertas minyak* (oiled lantern paper).
3. **Core 3 - Bamboo & Candle Amber**: `#E89B3C` (structural borders, active side marker, focus ring). Echoes the warm flame and teakwood frame.
4. **Deliberate Accent - Terracotta Roof Crimson**: `#C03529` (primary CTA "Mulai Kuis" and 3D limas roof). Used sparingly at the key action moment.

### Supported Modes (Both Verified WCAG AA)
- **Malam (Night - Default)**: Deep indigo night backdrop with glowing translucent lantern.
- **Senja (Dusk / Light)**: Warm parchment `#FAF3E6` HUD surfaces with deep teak ink `#1F1812` against a golden dusk sky `#D89C68` -> `#3C4B6E`.

## Typography
- **Display / Headings**: `Fredoka` (600/700) for warm, approachable elementary-school storybook readability.
- **Body / Controls**: `Plus Jakarta Sans` (500/600/700) for crisp Indonesian legibility across desktop and mobile screens.

## Radii, Elevation & Dose Caps
- **Border Radius Hierarchy**: `16px` for HUD panels/drawers, `10px` for action buttons, `6px` for small status tags.
- **Glassmorphism Cap**: Subtle `backdrop-filter: blur(10px)` applied only to 2 overlay containers (top bar and story/quiz drawer).
- **Glow Cap**: Reserved exclusively for the 3D lantern inner candle and the active side indicator.
- **Motion**: Guided shortest-path 3D rotation, gentle lantern float, and subtle quiz celebration bounce. Fully respects `prefers-reduced-motion: reduce` and provides an explicit pause/play control.

## Decision Log (R-31)
- **Color**: Night indigo + cream + amber + terracotta mirrors real Gresik Damar Kurung materials (night sky, oiled paper, candlelight, red roof).
- **Layout**: Edge-anchored HUD keeps >70% of the viewport open for the 3D lantern on desktop and collapses cleanly to a toggleable sheet on mobile.
- **Typography**: Fredoka paired with Plus Jakarta Sans balances playful warmth for SD students with clean readability for cultural story cards.
- **3D Proportions**: Upgraded from distorted 1:1 square to authentic 3:4 portrait lantern panels matching traditional Damar Kurung geometry and the 3:4 illustrations.
- **Icons**: Custom inline SVGs replace scattered decorative emoji so controls look cohesive and accessible.
