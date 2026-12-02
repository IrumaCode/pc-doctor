# PC Doctor

**Repair a computer the way a technician would.** A 3D web simulator for preventive and corrective PC maintenance: open the case, follow the shop procedure, diagnose the fault, and get a service order that lists what you did right and wrong.

[Leer en español](README.es.md)

![The bench: a desktop PC on an anti-static mat, with the steps checklist, tool tray and part sheet](docs/img/banco.jpg)

## What you can do

- **Preventive maintenance**: nine steps, from recording starting temperatures to a final load test. Dust is visible on filters, fans and fins, and it clears as you blow it out.
- **Six real faults**: a dead power supply, beeps with no picture, overheating under load, a failing hard drive, on-screen artifacts and a blocked CPU fan. Each one needs evidence before the diagnosis.
- **Consequences**: working with the cable plugged in, touching parts without the anti-static strap, blowing a fan without holding its blades, skipping steps or swapping a healthy part all cost points. Opening a power supply is simply not allowed.
- **Thermography** compares temperatures before and after the service.
- **A pink carbon-copy service order** at the end, which you can share or print.

Spanish by default, English included. Progress and the service in progress are saved in the browser.

<img src="docs/img/orden.png" alt="Pink service order with the work done, notes, time, score and the DELIVERED stamp" width="306">

## Design direction: the technician's bench

The usual look for a 3D portfolio piece is a near-black void, a neon accent and bloom. This project takes its palette and objects from the trade instead:

| Object | Role |
| --- | --- |
| Blue ESD mat with a printed grid | The stage and the brand colour |
| Exploded diagram from a service manual | The one bold moment: every part leaves along its real removal axis |
| Pink carbon-copy service order | The final report |

Yellow is the yellow of ESD warning labels and is used only for warnings. The thermography gradient appears only to represent temperature. Type is Barlow, from industrial lettering, plus Courier Prime for the values an instrument or a typewriter would fill in.

![Exploded diagram with labels on each part](docs/img/explosionada.jpg)

## Architecture

```
src/
  engine/      Pure TypeScript simulation. No React, no three, no DOM.
  scene/       react-three-fiber: procedural models, rigs and effects.
  ui/          Panels, tool tray, dialogs.
  state/       Zustand stores around the engine, persistence.
  i18n/        Typed messages, Spanish and English.
```

**The engine is a pure function**: `simulate(state, action) → { state, events }`. It never mutates its input and never reads the clock, so the same sequence of actions always gives the same result. The scene and the UI only send actions and replay the events that come back; they never decide whether an action is valid.

Inside the engine:

- **Chain of Responsibility** for validation. Each rule passes, penalizes or blocks: forbidden actions, target, tool, physical access, power, ESD, screws (cross pattern and length), procedure order and diagnosis. A block discards any penalties collected so far, because the action never happened.
- **Strategy** for the 31 verbs (unscrew, reseat, measure, apply paste...).
- **Factory** for scenarios, which are pure data: a base machine, the seeded fault, the root cause with the evidence that supports it, and declarative success checks. Adding a scenario does not touch the engine.

The laptop arrives in v1.1 with the same engine. Battery, soldered RAM and screw-length rules are already data-driven and tested on a minimal laptop fixture; there are no branches on machine type.

## How it is tested

- 264 tests, 98 % statement and 96 % branch coverage on the engine, with a 90 % threshold that fails the build.
- Every scenario has a correct-path test and tests for its serious mistakes.
- Every scenario is also played end to end **using only the actions the UI offers**, so if an action the solution needs ever disappears from the interface, a test fails.
- ESLint forbids importing React, three or the DOM inside `src/engine/`.
- A scene test checks that the engine and the 3D catalog name the same parts and agree on what blocks what.

![Thermography after recording starting temperatures](docs/img/termografia.jpg)

## What is simplified, on purpose

This is a teaching simulator, not a certification tool.

- **Thermal model**: `temperature = ambient + load × base heat × resistance`, where resistance rises with dust, dry paste and slow or stopped fans. Throttling at 95 °C, protective shutdown at 105 °C. Only the processor and the graphics card are measured; the other parts in thermography are an estimate.
- **Beep codes** come from a made-up BIOS with its own table, shown on screen, because every vendor uses different codes.
- **3D models** are procedural, in a technical-model style. No photorealism, and no third-party models.

## Run it

```bash
pnpm install
pnpm dev
```

`pnpm test` runs the tests with coverage, `pnpm lint` runs ESLint, and `pnpm build` type-checks and builds.

Stack: Vite, React 19, strict TypeScript, three, @react-three/fiber, @react-three/drei, Zustand, Vitest and CSS Modules.

## Licenses

- Code: there is no license file yet, so by default all rights are reserved by the author.
- Fonts: Barlow, Barlow Semi Condensed and Courier Prime, under the SIL Open Font License, served from `@fontsource`.
- No 3D models, textures or images from third parties: every model and texture is generated in code.
