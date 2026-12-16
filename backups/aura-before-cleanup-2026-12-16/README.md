# Backup: aura files before the code cleanup, 16 Dec 2026

Exact copies taken just before the aura code was cleaned up:

| File here            | Original location                           | What it was                                                                                                       |
| -------------------- | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `HeroAura.tsx`       | `src/components/effects/HeroAura.tsx`       | Both auras with an `ACTIVE_AURA` switch: blob settings in `BLOB`, ring settings in `AURA` (with your last ring values) |
| `BlobBackground.tsx` | `src/components/effects/BlobBackground.tsx` | The blob component exactly as supplied (presets, auto theme, fixed/relative modes, opaque background)            |
| `BlobBackground.css` | `src/components/effects/BlobBackground.css` | Its stylesheet as supplied                                                                                        |

The ring renderer that `HeroAura.tsx` here imports (`AuraBlob.tsx`) is in
`backups/hero-aura-ring-2026-12-16/`.

To restore this state: copy the three files back to their original locations, and copy
`backups/hero-aura-ring-2026-12-16/AuraBlob.tsx` to `src/components/react-bits/AuraBlob.tsx`.

This folder is ignored by ESLint and is outside the TypeScript project, so it is never built.
