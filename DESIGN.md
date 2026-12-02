# Design system: PC Doctor

Tokens and rules as built in v1.0. Source of truth for values: `src/styles/global.css`.

## Concept

The technician's bench. Three objects from the trade set the visual language: the blue ESD mat (stage and brand), the service-manual exploded diagram (the one bold moment), and the pink carbon-copy service order (the final report). Everything else stays quiet so the 3D scene leads.

Mode: Operate. Ambition shows as precision and restraint.

## Colour

| Token | Hex | Use |
| --- | --- | --- |
| `--azul-tapete` | `#24577A` | Mat, top bar, primary buttons, brand |
| `--azul-hondo` | `#1B4460` | Hover on blue |
| `--lamina` | `#E6EBEF` | App background and panels |
| `--lamina-clara` | `#F2F5F7` | Raised surfaces: readings, notices, dialogs |
| `--lamina-honda` | `#D6DEE4` | Hover on light surfaces |
| `--tinta` | `#16232E` | Text, selected states |
| `--tinta-media` | `#40525F` | Secondary text (6.75:1 on `--lamina`) |
| `--verde-fr4` | `#1E6B4A` | Circuit boards, done states |
| `--cobre` | `#C77B3A` | Selection marker only, never text (2.77:1) |
| `--amarillo-esd` | `#F2C230` | Warnings and penalties only |
| `--rosa-orden` | `#F6D5D8` | Service order paper |
| `--linea` | `#B4C0C9` | Decorative dividers |
| `--borde` | `#6F808D` | Control borders (3.4:1) |

Rules:

- The thermography gradient (`#2347C8`, `#1F9E78`, `#E3CF3B`, `#D3263A`, 25 to 100 °C) represents temperature and nothing else.
- Red appears only as critical temperature or a failed service stamp (`#B3261E`).
- Copper marks what is selected: the outline in the scene, the active tool, the current step.
- All text meets WCAG AA; checked in the browser for both languages.

## Type

- **Barlow** for text, **Barlow Semi Condensed** for headings, part names and controls (industrial lettering).
- **Courier Prime** only where a real object would use it: instrument readings, order numbers, and the filled-in values of the service order.
- Modular scale 1.25 on 16 px: `--t-menor` 0.8rem, `--t-base` 1rem, `--t-1` 1.25rem, `--t-2` 1.5625rem.
- Sentence case everywhere; no sustained capitals except the rubber stamp.

## Spacing and shape

- Spacing `--e-1` to `--e-6`: 0.25, 0.5, 0.75, 1, 1.5, 2 rem.
- Radius `--radio` 3 px. Borders 1 px; elevation by a soft shadow only on floating layers (notices, dialogs, tour card).
- Touch targets at least `--toque` (2.75rem, 44 px).

## Components

- **Tool tray**: radio group; the tool in hand is ink with a copper underline.
- **Part sheet**: actions for the tool in hand, numbered screws, readings, what the part is and what blocks it.
- **Readings**: light card, values in Courier Prime, abnormal states named in text and flagged in ESD yellow.
- **Notices**: top right of the stage; penalties in ESD yellow, blocks on light surface, progress with a green border. Announced through `role="log"`.
- **Service order**: pink paper, printed labels in Barlow, typed values in Courier Prime, rotated rubber stamp.
- **Dialogs**: native `<dialog>` for new order, welcome and service order; the tour is a non-modal card with a copper ring around the explained area.

## Motion

Mechanical and weighted, no bounce. Parts travel their real removal axis in about 420 ms with a 45 ms stagger; camera moves in 600 to 800 ms; UI transitions 180 ms with an exponential ease-out. The one orchestrated moment is the intro: the PC opens into the exploded diagram and closes again.

With `prefers-reduced-motion`, the intro is skipped, parts and screws jump to their final place, camera moves become cuts, fans stop spinning, dust puffs are not shown, and CSS animations collapse to near zero.

## 3D

Technical-model style: procedural geometry with bevels, PBR without photo textures. FR4 green boards with canvas-drawn traces, brushed aluminium, matte black plastic, copper heat pipes, steel chassis. One broad bench light from the upper left, soft fill, contact shadows; no bloom, no RGB. Dust raises roughness and lightens the material, plus instanced lint on fins, blades and filters.
