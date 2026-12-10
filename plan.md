# Duka POS Pro — Implementation Plan

## Product and delivery

Build a mobile-first React + TypeScript point-of-sale and inventory PWA, served by Vite and styled with Tailwind CSS. The app must remain usable with demo records and local persistence if Supabase credentials are absent, the connection fails, or the device is offline. When configured, a typed Supabase JS client will connect to an external Supabase PostgreSQL database; no Supabase secrets will be committed. The initialized Manus managed database is MySQL-compatible, so it is not a substitute for the requested Supabase/PostgreSQL backend.

The deliverable is an initialized, working Manus Webdev project with a previewable application, Supabase setup SQL and environment example, offline/demo seed path, and verified production build. This task does not provision an external Supabase project or claim a public deployment.

## Implementation approach

- **Application shell and routes:** Build a polished responsive single-page app with bottom navigation on phones and a persistent desktop sidebar. The four primary sections are Nyumbani (dashboard), Mauzo (sales history and checkout), Bidhaa (inventory), and Zaidi (customers, reports, settings). Keep the app safe to render before initialization by loading from a versioned seed store and showing explicit online/offline status.
- **State and persistence:** Use Zustand with typed domain entities and localStorage persistence. Add an offline-first repository boundary that reads and writes local data immediately, then attempts Supabase synchronization when URL and anon key exist. Connection errors must be non-fatal and visible. Seed meaningful products, customers, stock, and transactions only when local state has no existing store; never overwrite saved user changes. Avoid implicit small Supabase result limits by requesting all required rows without adding `.limit()` and make pagination behavior explicit if later needed.
- **Checkout and sales:** Product search/category filtering, cart quantity controls, cash/debt payment mode, customer selection, and a cashier-editable per-line negotiated selling price. Overrides are stored on the sale line as the actual price and never mutate the product's base selling price or appear as a formal discount. Completing a sale writes a transaction, decrements stock, creates/updates customer debt where applicable, and records a receipt that can be printed/downloaded.
- **Roles and permissions:** Add Boss/Cashier mode and an owner settings panel with explicit, persisted toggles for cashier stock editing, wholesale-cost visibility, profit visibility, and transaction deletion. Default demo role is Boss so all owner settings are available; cashier capabilities derive from the configured flags. Treat this client-side RBAC as a demo/runtime UX boundary, not a production authorization boundary; the SQL uses RLS policies limited to authenticated users and documents that server-side authorization is required for a multi-user production rollout.
- **Inventory:** Inventory list with search, category chips, low-stock and expiry indicators, stock adjustments and movement history, barcode/QR scanner support through camera permission with a manual-entry fallback, and a selling/cost stock valuation summary. Scanner access is optional and must not block browser/PWA use.
- **Customers and debt:** Customer registry with balances, debt ledger, partial payment capture, due-state summaries, and generated WhatsApp/SMS reminder links using the customer's phone. Do not send messages automatically.
- **Reports and exports:** Daily/weekly/monthly sales, stock movement, and gross profit/loss summaries with date-range selection. Provide receipt/report PDF generation, .xlsx download, print, and WhatsApp/email/SMS share intents. Sharing opens the user's selected channel; no message is sent without their action. Use clear sample/demo currency presentation and label demo figures.
- **Supabase setup:** Include `.env.example`, a typed client configured from `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, SQL schema/setup scripts for products, customers, transactions, line items, debt payments, stock movements, and cashier permissions, indexes, and RLS. Include safe error handling and fallback to the local repository. Do not embed service-role keys. Setup notes will explain that credentials and Supabase Auth/RLS configuration are required for shared multi-device synchronization.
- **PWA and accessibility:** Provide an application-owned manifest, installable metadata/icons, and a service worker that caches the app shell while allowing offline use of local data. Use semantic controls, visible keyboard focus, accessible labels, responsive layouts, and reduced-motion-aware transitions.

## Project structure

- `src/app/` — app shell, navigation, layout, shared page composition.
- `src/components/` — reusable cards, forms, dialogs, chips, tables/lists, charts and status badges.
- `src/features/dashboard/` — dashboard KPIs, trends, low-stock and recent activity.
- `src/features/pos/` — search, cart, negotiated prices, payment and receipt flow.
- `src/features/inventory/` — product catalog, scan entry, stock adjustment and movements.
- `src/features/customers/` — customer registry, debt ledger and reminder links.
- `src/features/reports/` — date filters, summaries and PDF/XLSX/social sharing.
- `src/features/settings/` — role selection and owner-controlled permission switches.
- `src/data/` — seed data, domain types, Zustand store, local persistence, repository and Supabase client.
- `src/lib/` — currency/date/receipt/export helpers and shared validation.
- `public/` — route manifest, PWA manifest, icons, service worker and offline page shell.
- `supabase/` — schema, RLS policies, and setup instructions.
- Root config — Vite, TypeScript aliases, Tailwind, package manager, and PWA/build scripts.

## Design direction

- **Design Movement:** Contemporary dark operational software, combining restrained industrial slate surfaces with energetic teal status accents.
- **Core Principles:** Clarity at a glance; touch-first actions; steady hierarchy across dense data; graceful offline resilience.
- **Color Philosophy:** Slate (#1A212A) grounds the interface and reduces glare; layered graphite surfaces distinguish work areas; teal (#10B981) signals committed, healthy, or active states; amber and red are reserved for attention and risk. Text remains high-contrast and muted values stay readable.
- **Layout Paradigm:** A compact, navigation-led workspace. On wide screens, an anchored left rail and top search/status area frame an asymmetric dashboard with a dominant sales summary and narrower activity/alert columns. On mobile, the content becomes vertically stacked cards with a fixed four-item bottom navigation and a thumb-reachable primary action.
- **Signature Elements:** A slim teal active indicator on navigation; pill-shaped category/status chips; compact numerical metric cards with tiny trend visualizations.
- **Interaction Philosophy:** Every primary action is direct and reversible until a sale is committed. Price overrides are edited in-place with clear value context, stock warnings remain visible, and connection state is explicit without blocking local work.
- **Animation:** Short 140–220ms opacity/position transitions for navigation, dialogs, and cart updates; no looping decorative animation; respect `prefers-reduced-motion`.
- **Typography System:** Use a readable UI sans-serif (Inter if locally available, system sans-serif fallback), with tabular numerals for money and quantities; strong, compact headings and quiet secondary labels.
- **Brand Essence:** A dependable everyday sales and stock tool for independent shop owners and their staff; **clear, capable, grounded**.
- **Brand Voice:** Headlines are plain and operational; buttons state the action. Example lines: “Sales are moving steadily today.” “Price agreed? Update this sale only.”
- **Wordmark & Logo:** A compact custom inline mark combining a simple open-shop/receipt silhouette with a teal confirmation notch, paired with a strong wordmark “Duka POS Pro.”
- **Signature Brand Color:** Teal `#10B981`, used intentionally for active and completed states against dark slate.

## Material constraints and boundaries

- Supabase URL and anon key are not supplied. Without them, the app must run in local demo mode. Service-role keys must never be shipped to the browser.
- The requested Supabase/PostgreSQL backend is external. The provisioned Manus managed database is MySQL-compatible and remains unused by this client-side Supabase integration.
- True multi-device synchronization, secure user authentication, and server-enforced role authorization depend on configuring a Supabase project and its Auth/RLS policies. The local Boss/Cashier switch and owner flags provide working demo UX but cannot protect data from a user who controls their browser.
- Browser camera scanning, printing, downloads, PWA installation, SMS, WhatsApp and email intents depend on browser/device support and user permissions. Manual entry, local reports, and print-friendly screens remain fallbacks.
- No external share is sent automatically. No database is destructively cleared or reseeded.
