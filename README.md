# Melody in Frame: Show Your SYMPHONY Prelude Notes

[![Melody in Frame](https://make.fun/badge/u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2.svg)](https://make.fun/bounty/u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2?utm_source=github&utm_medium=readme&utm_campaign=u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2)
[![Rank](https://make.fun/badge/u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2/xszee/u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2-main/rank.svg)](https://make.fun/bounty/u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2?utm_source=github&utm_medium=readme&utm_campaign=u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2)
[![Reward](https://make.fun/badge/u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2/xszee/u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2-main/reward.svg)](https://make.fun/bounty/u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2?utm_source=github&utm_medium=readme&utm_campaign=u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2)

A make.fun entry for the **Melody in Frame: Show Your SYMPHONY Prelude Notes** bounty.

## The entry

`main.ts` (Node 22, stdlib only, no network) draws the entrant's personal
eight-note SYMPHONY Prelude melody as a carefully framed staff image and
writes it to `/output/entry.png` — a PNG, 1024x1024, under 1 MiB.

- **Melody No 419** (Prelude Pass, registered on BNB Chain)
- **Notes:** A5, C4, A4, D4, D4, G5, A4, E4 — in order, on a treble staff
  with noteheads at the correct staff positions, stems, ledger lines where
  needed, and the note name printed beneath each note
- Dark navy and gold presentation: title, Melody No pill, clean staff,
  generous margins, one tidy caption line

Everything is drawn in code: the PNG encoder (CRC32 + zlib deflate), the
5x7 bitmap font, the staff, the noteheads and the flags are all implemented
in `main.ts` — no external images, no network access.

## Run it

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

This writes `out/entry.png` (1024x1024 PNG).

## Verification

- Output is a valid PNG, exactly 1024x1024, 12,451 bytes (limit 1 MiB).
- Two runs write byte-identical output.
- Visually checked: all eight note names (A5, C4, A4, D4, D4, G5, A4, E4)
  and Melody No 419 are legible, nothing is cropped, composition is clean.
