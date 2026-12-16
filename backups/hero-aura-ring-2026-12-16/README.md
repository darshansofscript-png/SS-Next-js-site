# Backup: hero aura (ring), 16 Dec 2026

Exact copies of the aura files as they were before the eclipse blob (`BlobBackground`) was
added to the hero:

| File here      | Original location                        |
| -------------- | ---------------------------------------- |
| `HeroAura.tsx` | `src/components/effects/HeroAura.tsx`    |
| `AuraBlob.tsx` | `src/components/react-bits/AuraBlob.tsx` |

The ring is no longer in the site: the blob replaced it, and `AuraBlob.tsx` was removed from
`src` during the code cleanup (this copy is identical).

To bring the ring back, copy both files to their original locations (overwriting
`HeroAura.tsx`; create the `react-bits` folder). `src/components/effects/BlobBackground.tsx` and
`.css` can then be deleted.

This folder is ignored by ESLint and is outside the TypeScript project (`tsconfig.json`
includes `src` only), so it is never built.
