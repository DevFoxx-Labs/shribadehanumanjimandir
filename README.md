# Shri Bade Hanuman Ji Mandir: official temple portal

Bilingual (Hindi first, English at `/en`) portal for the temple: bio and history, darshan and
aarti times, festivals, puja booking, donations and prasad, with one-tap access to every service.
The brand name ("रामदूत / Ramdoot") is a placeholder in `lib/site.ts`.

- Product, design and build plan: [docs/portal/](docs/portal/README.md)
- Design kit (tokens, components, reference images): `docs/ramdoot-devotional-kit/`
- Component gallery (dev only): `/dev/components`, `/en/dev/components`

## Run

```bash
pnpm install
cp .env.example .env.local   # fill in the temple / trust facts you have
pnpm dev                     # http://localhost:3000
```

## Check before shipping

```bash
pnpm lint && pnpm typecheck && pnpm test
SITE_URL=https://example.invalid NEXT_DIST_DIR=.next-verify pnpm build
SITE_URL=https://example.invalid NEXT_DIST_DIR=.next-verify pnpm start -p 3417
BASE_URL=http://localhost:3417 pnpm verify
```

`pnpm test` needs Node ≥ 23.6 (built-in TypeScript type stripping for `lib/*.ts`).
