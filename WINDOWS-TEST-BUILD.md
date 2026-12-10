# ScratchJr Windows test build — 2026-12-09 (build 5)

## Download

**https://github.com/rubiidev18alt/ScratchJr-PlusPlus/releases/download/win-test-5/ScratchJr-win64-1.5.5.zip**

(Release page: https://github.com/rubiidev18alt/ScratchJr-PlusPlus/releases/tag/win-test-5 — 116 MB)

> Older builds: `win-test-2` is broken (startup crash) and marked as such.
> `win-test-3` has the old block look; `win-test-4` has old icons/logo.
> Use build 5.

## What's new in build 5

- **Real ScratchJr branding, marked ScratchJr++**: the app icon is now the
  real ScratchJr cat with two sticker pluses (was an unrelated "A" logo),
  and the splash screen shows the real ScratchJr wordmark with the same
  two pluses (was a non-ScratchJr wordmark). Installer animation updated
  to match.
- **Blocks now look like real ScratchJr blocks**: flat colour fill with a
  darker outline, white line-art icons instead of word labels, and white
  pill arguments (bottom-right on command blocks, inline on reporters).
- Fixed menus that mix fixed entries with live ones: **point towards /
  go to / touching / distance to** now list the other sprites correctly.
- All "Algoritmika" branding removed — the app is titled plain **ScratchJr**.

## Run it

1. Extract `ScratchJr-win64-1.5.5.zip` anywhere (e.g. Desktop).
2. Double-click **`ScratchJr.exe`** inside the extracted folder.
3. If Windows SmartScreen appears (the build is not code-signed), click
   **More info → Run anyway**. Keep `ScratchJr.exe` inside its folder — it
   needs the `resources\` directory next to it.

## What to test

The build includes the new Scratch-style blocks from this branch:

- **New palettes at the far right of the block palette**: Sensing (blue),
  Operators (green), Variables (orange).
- **Nested reporters** — any rounded block (e.g. `pick random 1–10`) can be
  dropped *inside* the input slots of other blocks (motion, say, set var, …),
  including the original ScratchJr blocks. Booleans (hexagons) plug into
  `if` / `repeat until` / `wait until` / `touching` style slots.
- **Control**: `if`, `if/else`, `repeat until`, `wait until`, `stop …`
- **Motion**: move N steps, turn, go to x y / glide, point toward,
  change/set x y, bounce, rotation styles
- **Looks**: say/think for N secs, size, graphic effects, front/back, next backdrop
- **Sound**: play sound, stop all sounds, change/set volume
- **Sensing**: touching, distance to, key pressed?, mouse x/y/down?, ask & wait,
  answer, timer
- **Operators**: + − × ÷, mod, round, pick random, < = >, and/or/not,
  join, letter N of, length
- **Variables**: make a variable (menu → “+ new variable”), set / change /
  show / hide, with a stage monitor
- **Events**: when key pressed, when switch to page, broadcast

Projects save and reload with the new blocks intact.

## Known limits (by design)

No cloud variables, no custom blocks (My Blocks), no clones, no video
sensing — and a few other advanced blocks were skipped.

## Rebuilding later

The build is automated: pushing to this branch runs
`.github/workflows/build-windows.yml` (GitHub Actions), which packages the
app (`scripts/package-windows.ps1`), smoke-tests the executable, and
publishes the zip as a prerelease asset.
