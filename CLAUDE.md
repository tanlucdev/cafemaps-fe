@AGENTS.md

# Cafe Maps — Frontend (fe-uiux)

Next.js 15.5.15 with the App Router, React 19, and TypeScript in strict mode.

## Package Manager

Use **`yarn` only** to install packages. Keep `package-lock.json` out of version control.

## Scripts

```bash
yarn dev        # dev server
yarn build      # production build
yarn lint       # ESLint check
yarn lint:fix   # ESLint auto-fix
yarn format     # Prettier format
```

## Directory Structure

```
src/
├── app/
│   ├── layout.tsx                  # Root layout (fonts, metadata)
│   ├── page.tsx                    # Redirect → /vi
│   └── [locale]/                   # i18n routes (vi | en)
│       ├── layout.tsx              # ThemeProvider + LenisProvider + NextIntlClientProvider
│       ├── page.tsx                # Home: HeroSection + FeaturedCafesSection
│       ├── (auth)/login|register/
│       ├── (main)/search|quiz|saved|contribute|cafe/[slug]/
│       └── _sections/              # HeroSection, FeaturedCafesSection, FeaturedSection, MapCtaSection, StorySection
├── components/
│   ├── ui/                         # Button (CVA), Badge, Input, Modal, Skeleton, ThemeToggle, LocaleSwitcher, ...
│   ├── cafe/                       # CafeCard, CafeGrid, CafeList, CafeFilter, NearbyButton, SaveButton, ...
│   ├── layout/                     # Header, Footer, MobileBottomNav
│   └── providers/                  # LenisProvider (smooth scroll context), PageTransition (framer-motion)
├── lib/
│   ├── api.ts                      # apiFetch helper + getCafes/getCafeBySlug/getNearbyCafes/toggleSaveCafe/submitCafe
│   ├── mock-data.ts                # MOCK_CAFES fallback on API errors
│   ├── utils.ts                    # cn() = clsx + tailwind-merge
│   ├── hcmc-wards.ts
│   └── supabase/client.ts|server.ts
├── types/cafe.ts|user.ts|quiz.ts
├── i18n/routing.ts|request.ts      # locales: ['vi', 'en'], defaultLocale: 'vi'
└── messages/vi.json|en.json
```

## Stack & Dependencies

| Category | Library |
| -------- | ------- |
| Framework | Next.js 16.2.4, React 19 |
| i18n | next-intl ^4.9.1 |
| Theming | next-themes ^0.4.6 |
| Animation | framer-motion ^12.38.0, lenis ^1.3.23 |
| UI Base | @base-ui/react ^1.4.1, shadcn ^4.5.0 |
| Styling | Tailwind CSS v4, CVA, clsx, tailwind-merge |
| Icons | lucide-react ^1.11.0 |
| Auth/DB | @supabase/ssr + @supabase/supabase-js |

## Coding Conventions

- Apply `cursor-pointer` to every interactive element, including `<button>`, `motion.button`, elements with `role="button"`, and clickable divs. Tailwind's reset can override browser defaults. This includes dialog close, confirm, and cancel buttons, folder cards, context menu items, filter chips, dropdown options, and icon-only buttons.
- The `@/*` path alias maps to `./src/*`.
- Use `cn()` from `@/lib/utils` for conditional class names.
- Use `buttonVariants({ variant, size })` or the CVA-based `<Button>` component.
- Always include the locale prefix. In client components, import `useRouter` and `usePathname` from `@/i18n/navigation`, which uses `createNavigation(routing)` to preserve the locale.
- Use `useTranslations()` in client components and `getTranslations()` on the server.
- Use CSS variables such as `var(--background)`, `var(--foreground)`, and `var(--accent)` for dark mode.
- Use `next/image` with the `sizes` prop. Reserve `unoptimized` for local previews or menu images that need it.
- Keep files within 300 lines. Move larger components into `ComponentName/index.tsx`.
- Place feature API requests in `src/apis/[feature]/index.ts`. Keep `src/lib` for shared utilities.
- Extract `hooks`, `helpers`, or `constants` when a file exceeds 300 lines or the logic is reused.
- Before changing Next.js APIs, check the installed version and read `node_modules/next/dist/docs/`. Use the official Next.js docs if the local copy is missing.
- Choose branch names that describe the work. Omit date suffixes such as `-20250820`.

## Key Types (`src/types/cafe.ts`)

```ts
interface Cafe { id, name, slug, address, district, ward, lat, lng,
  openingHours, priceRange, oneLiner, description, vibe[], purpose[],
  amenities[], signatureDrink, rating, reviewCount, images[], coverImage,
  isPublished, distanceKm, createdAt }

type PriceRange = "under_50k" | "50k_100k" | "100k_150k" | "above_150k"
// Vibes: quiet | lively | vintage | modern | nature | creative | romantic | minimalist
// Purposes: work | study | date | group meeting | relax alone | meet friends
// Areas: 17 districts in Ho Chi Minh City (Districts 1–12, Bình Thạnh, Gò Vấp, Phú Nhuận, Tân Bình, Tân Phú, Bình Tân, Thủ Đức)
```

## Environment Variables (`.env.local`)

```
NEXT_PUBLIC_API_URL=http://localhost:8080/api
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_GOOGLE_MAPS_KEY=your-google-maps-key
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## ESLint Notes

The current rules allow these patterns without an ESLint suppression for `react-hooks/set-state-in-effect`.

- Use a hydration guard with `useEffect(() => { setMounted(true) }, [])`.
- Close a menu on navigation with `useEffect(() => { setMenuOpen(false) }, [pathname])`.
- Sync external library state with `setLenis(instance)` in the Lenis setup effect.
