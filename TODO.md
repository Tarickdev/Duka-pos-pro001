# Duka POS Pro — Delivery Outcomes

## 1. Responsive POS shell, navigation, and offline-safe startup
- [x] Build a React + TypeScript application using Vite, Tailwind CSS, and Lucide React icons, with full Vite `@/` alias resolution.
- [x] Apply the requested dark slate `#1A212A` and teal `#10B981` aesthetic with soft cards, rounded navigation, and a fully responsive layout.
- [x] Provide bottom navigation labeled Nyumbani (Dashboard), Mauzo (Sales History & Recording), Bidhaa (Stock/Inventory), and Zaidi (Settings & Advanced Features); adapt this to a persistent desktop navigation layout on wide screens.
- [x] Initialize safely with local seed/mock records and local-storage persistence so an unset or failed database connection does not create a blank screen, missing connection state, or zero-item rendering. Preserve existing local edits and display connection/offline state.
- [x] Provide installable PWA metadata, app shell caching/offline behavior, and accessible touch, keyboard, and reduced-motion behavior. The worker precaches the production asset manifest, including lazy feature chunks.

## 2. Checkout, negotiated prices, and sales records
- [x] Provide product search/filter, cart quantities, payment selection, and a checkout screen for recording completed sales.
- [x] Allow a cashier/user to dynamically override the selling price directly inside checkout for a custom negotiated rate, including the example of a product listed at 150K sold at 140K.
- [x] Record the custom selling price on that sale only; do not apply a formal discount tag and do not change the base product selling price in inventory/database.
- [x] On completed sale, persist a receipt and sales record, adjust inventory stock, and update relevant customer debt/payment records without changing the product's base price. Checkout and the store reject quantities above current stock.
- [x] Provide clean, printable/downloadable PDF receipts.

## 3. Boss/Cashier roles and owner-controlled permissions
- [x] Provide distinct Owner/Boss and Cashier role modes and an Owner Settings panel.
- [x] Give the Owner explicit toggle controls to allow/restrict Cashier stock editing, view of wholesale cost, view of total profit, and deletion of transactions; do not hardcode these permissions as unchangeable default restrictions.
- [x] Apply the configured permission flags to the relevant cashier controls and visibility; persist settings locally and provide a typed backend representation.
- [x] Keep role/permission enforcement boundaries clear: local demo controls must work, while production multi-user security requires Supabase Auth and server-side RLS/authorization rather than trusting browser state.

## 4. Inventory, stock movements, scanning, and valuation
- [x] Provide product and category search/filtering, category chips, product stock editing when permitted, and a stock-movement history. Direct product-stock edits also create adjustment movements.
- [x] Show low-stock alerts and track/display product expiry dates.
- [x] Support barcode/QR scanner use through an optional camera flow and allow manual code entry where camera access is unavailable or denied.
- [x] Show stock valuation as separate Selling Value and Cost Value totals.

## 5. Customer registry, debt, and reminders
- [x] Provide a customer registry and customer detail/debt views for Kopa/Madeni (credit/debt) tracking.
- [x] Record partial debt payments in a ledger and keep outstanding balances consistent with sales and payments. Deleting a sale reverses its stock and customer balance/total-spent effects.
- [x] Prepare debt reminder messages for customer contact channels; the user can send via WhatsApp/SMS after review rather than messages being sent without consent.

## 6. Reports, exports, and owner sharing
- [x] Provide Daily, Weekly, and Monthly sales, stock-movement, and profit/loss reports with date filters and clearly calculated summaries.
- [x] Generate clean PDF receipts/reports and downloadable Excel `.xlsx` spreadsheets. PDFs include all report days and stock movement details.
- [x] Provide one-click share options for daily/weekly summary reports via WhatsApp, Email, and SMS directly to the Owner/contact; compose the channel action without sending externally until the user confirms in that channel. Respect cashier cost/profit visibility in screen, PDF, spreadsheet and share content.

## 7. Supabase/PostgreSQL setup, data access, and recovery
- [x] Provide a typed Supabase client with robust setup/connection error handling, environment example, and automatic setup SQL/scripts for the required products, customers, sales/line items, stock movements, debt payments, and role permissions.
- [x] Use PostgreSQL-compatible Supabase schema and RLS policies. Do not expose a service-role key in frontend code; document the required Auth/RLS configuration for protected shared data.
- [x] When connected, fetch all records required by the views without accidental restrictive row limits (`SELECT *` semantics with RLS filters such as `USING (true)` for properly authorized roles), and avoid a broken connection or policy error taking down the app. Reads use exact-count range pagination.
- [x] If Supabase is not configured or connectivity fails, fall back to seeded/local data and retain usability; do not overwrite existing records on startup. Persisted pending mutations replay before an authoritative connected snapshot is applied.
- [x] Keep the optional external Supabase/PostgreSQL choice distinct from the initialized Manus managed database, which is MySQL-compatible.

## 8. Production build and project configuration
- [x] Configure responsive React/Vite application metadata, dependency scripts, package-manager pinning and explicit build-script permissions appropriate to the chosen package-manager version.
- [x] Configure an accessible project structure with typed modules, reusable UI, and ready-to-run Vite preview/build scripts.
- [x] Resolve actionable TypeScript/bundler diagnostics and deliver a successful clean production build with the required Vite alias and no TypeScript or bundler errors.

**Setup note:** No external Supabase URL or anon key was supplied. The app currently runs in seeded/local mode until the external project, credentials and Auth session are configured.
