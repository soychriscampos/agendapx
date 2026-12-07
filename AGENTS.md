<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## HelloPx public landing

Before changing the public landing, read [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md) and [`LANDING_SPEC.md`](LANDING_SPEC.md). Treat them as the current visual and product references; update them when an approved implementation changes those facts.

- Keep landing work inside the public landing route and its landing components/styles. Do not change the dashboard or internal application as part of landing work.
- Keep `app/page.tsx` as the ordered composition of named section components. Put section UI in `components/landing/` or a focused component directory when the section has independent behavior or visual structure.
- Use the shared `Container`, `Section`, `SectionHeading`, `Card`, and `Button` components from `components/landing/ui.tsx` when their intent matches. Add a variant only for a real recurring visual difference.
- Use the `--hp-*` tokens defined in `app/globals.css` for landing colors, typography, spacing, container widths, radii, icons, and transitions. Do not add arbitrary values when an equivalent token exists. Keep one-off values local only for a documented illustration, data visualization, or component-specific geometry.
- Use Geist Sans and Lucide React for interface typography and icons. Preserve purpose-built SVG/canvas illustrations when they are part of the approved visual or animation.
- Keep section CSS in CSS Modules and scope selectors to the owning component. Do not add broad landing descendant selectors that can override another section's typography, color, or controls.
- Preserve current section order, copy, links, and interactions unless the user explicitly approves a change. Do not remove an inactive component solely because it has no current page reference; document it for later review.
- Preserve `VoiceCallDemo` playback, MP3, Canvas sphere algorithm and colors, timestamps, transcript synchronization, call states, appointment result, and player controls. Do not modify its behavior as part of a visual-system refactor.
- Do not add landing sections or dependencies without explicit approval. Keep `LANDING_SPEC.md` marked as a work in progress until the product copy and scope are formally finalized.
