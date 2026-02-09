# ЦЕХОВИК - Промышленное оборудование и станки

## Overview

ЦЕХОВИК is a modern web platform for selling industrial machinery and equipment. It features a comprehensive catalog with a 3-level hierarchical category structure, an intelligent machine comparison system, an AI consultant powered by OpenAI, and a robust admin panel. The platform aims to simplify the selection and inquiry process for customers while providing administrators with powerful content and request management tools.

## User Preferences

I prefer clear and concise information.
I appreciate detailed explanations, especially for complex features.
Please ask for confirmation before implementing significant architectural changes or adding new external dependencies.
I value a systematic approach to development, focusing on one feature at a time.
I prefer the AI to maintain a professional and helpful tone.

## System Architecture

### UI/UX Decisions
The platform uses a brutalist minimalist design with a dark color scheme (black, grey, green accent #35a776) and Segoe UI / Roboto typography. It emphasizes responsive layouts and consistent design elements. Key visual enhancements include a gear-icon logo, green pulsing animations for CTAs, and industrial 3D steel-designed category buttons with metallic gradients, crack textures, and interactive states.

**Image Display**: All machinery images use `object-contain` CSS property to display full photos without cropping. This ensures industrial equipment is fully visible in both catalog cards and detail pages, with `bg-muted` background filling empty space.

### Technical Implementations
- **Frontend**: React 18, TypeScript, Wouter for routing, TanStack Query for state management, Shadcn UI with Tailwind CSS, React Hook Form with Zod for validation.
- **Backend**: Express.js.
- **Database**: PostgreSQL (Neon) with Drizzle ORM.
- **Authentication**: Passport.js for session-based authentication with bcrypt for password hashing and role-based access control. Session store uses connect-pg-simple (PostgreSQL) in production for Autoscale compatibility; MemoryStore in development.
- **File Uploads**: Multer.
- **AI Integration**: OpenAI via Replit AI Integrations. **Production deployment**: Ensure secrets `AI_INTEGRATIONS_OPENAI_API_KEY` and `AI_INTEGRATIONS_OPENAI_BASE_URL` are configured for production environment. Alternatively, can use standard `OPENAI_API_KEY` secret (fallback supported).

### Feature Specifications
- **Hierarchical Category System**: 3-level hierarchy (total 149+ categories) in `categoriesTable`. Categories displayed in a responsive sidebar/drawer. Supports hierarchical filtering and auto-resets filters on category changes. **YML Import** (Feb 2026): Automated import from WoodTec and MetalTec YML feeds via `scripts/import-woodtec.ts` and `scripts/import-metaltec.ts`. **Production Data Sync**: Admin API endpoint `/api/admin/sync-data` (POST) accepts categories/machinery arrays and upserts missing records. Authenticates via admin session or `X-Sync-Token` header (SESSION_SECRET). Sync script at `/tmp/sync_prod_v2.js`. **Important**: Dev and production use separate databases. Publishing syncs schema only, NOT data. Use sync endpoint after imports.
- **Catalog**: Displays machinery with detailed specs, image/video galleries, and prices. Includes advanced multi-criteria filtering (machine type, material) with fuzzy matching for machine types, and full-text keyword search. Filters are applied on a "Найти" button click. Purpose and price range filters were removed per user request. **Custom Category Sorting** (Nov 2025): When "Все категории" (All Categories) is selected, machinery is sorted by root category's `sort_order` field (Цеховик first, then ЦСТ, then WoodTec, etc.). This ensures branded category grouping and predictable display order.
- **Smart Comparison**: Highlights best/worst features when 2+ machines are selected, with persistent selection across scrolling.
- **Inquiry System**: Allows clients to request commercial offers/invoices via MAX messenger, including taxpayer identification validation for invoices. Form data is automatically copied to clipboard for easy pasting.
- **Admin Panel**: Provides full CRUD for machinery and news, user authentication, and role-based access. **Category Management System** (Nov 2025): Dedicated CategoryManagementDialog accessible from admin header with tree-view hierarchy display, full CRUD operations (create root/child categories, edit, delete), anti-cycle protection (frontend filters available parents, backend validates via `isDescendantOf`), deletion safeguards (prevents deleting categories with children or assigned machinery), auto-generated slugs from category names using Russian transliteration, and **visibility toggle** (admins can hide/show categories with Eye/EyeOff button - hidden categories are not visible to public users in CategorySidebar but remain fully accessible to admins for adding subcategories and machinery).
- **AI Consultant**: An AI-powered chatbot with aggressive sales-oriented personality and complete machinery knowledge. **Optimized System Prompt** (Nov 2025): AI acts as "Алексей Иванович," a 15-year expert consultant who knows every machine in the catalog. **Compact prompt structure** (<40k tokens vs previous 273k): (1) Company profile - ЦЕХОВИК services, financing (leasing, trade-in, 0% first 6 months), delivery/installation, support 24/7. (2) 4-step sales strategy - pain identification → catalog solution → objection handling (price, hesitation, comparison) → aggressive closure. (3) **Compact catalog format** - machinery grouped by categories with name, price, and brief USP (100 chars max) loaded dynamically from DB, full details only for currently viewed machine. (4) Strict rules - AI can ONLY recommend machines from database catalog, never fabricates models or prices, always provides alternatives from catalog if requested machine unavailable. **Key features**: Dynamically loads all machinery and categories from database on each request, ensuring AI always has current catalog. Proactive chat popup appears after 5 seconds on machinery detail pages with contextual help mentioning specific machine. **Machinery context integration**: Uses typed `MachineryChatContext` interface (defined in MachineryProactiveChat.tsx) for passing machinery details (name, price, description, specifications, categoryId) from detail pages to chat widget, enabling context-aware greetings and personalized recommendations. Context-aware greetings and conversation resets on each opening. Every response includes MAX messenger link (displayed as clickable button), ROI calculations, urgency creation, and call-to-action for deal closure. Available as floating widget on desktop and full-screen overlay on mobile. Uses gpt-4o-mini model with temperature 0.7, max_tokens 800. **Production ready**: Token optimization ensures no context_length_exceeded errors (tested Nov 2025). **E2E tested**: Machinery context properly transmitted, AI correctly identifies machines in greetings.
- **Forum System**: Discussion platform for registered users with topic creation, posts, soft-delete moderation, and admin moderation capabilities. Uses separate authentication.
- **Machinery Detail Page**: Features a unified media carousel for images and videos, and a MAX button for leasing inquiries.
- **Navigation**: Mobile-friendly bottom navigation bar (Каталог, Новости, Услуги, Контакты, Форум) and a desktop-specific category sidebar with a top navigation bar. Clicking any category from the sidebar automatically navigates to the catalog page (/) with the selected category filter applied, regardless of the current page. Mobile sidebar auto-closes after category selection for improved UX.
- **Contact and Services Pages**: Dedicated pages for company information and industrial services (ROI calculator, leasing, installation, training, technical support), all with MAX messenger integration.
- **ROI Calculator**: An investment return calculator for machinery purchases with real-time updates and MAX messenger consultation.
- **MAX Messenger Integration**: Replaced WhatsApp with MAX messenger (https://max.ru/u/f9LHodD0cOJxYN8sAvpR2v5GBMwKhiy8tMyKWG9eojcA0smwOC9-jpYirTI). AI assistant displays clickable buttons for MAX links. Form submissions copy message to clipboard and open MAX chat.
- **Review System**: User reviews and ratings for machinery, subject to admin moderation.
- **Shopping Cart & User Profiles**: Authenticated users can add machinery to a personal shopping cart from catalog cards or detail pages. ProfilePage (/profile) displays user information (username, email, phone, role), shopping cart with machinery cards, and logout functionality. Cart items are persisted in PostgreSQL (cart_items table with userId and machineryId foreign keys). Cart API endpoints (GET/POST/DELETE /api/cart) require authentication. Add-to-cart buttons check authentication state and show appropriate toasts for logged-out users. Profile page accessible via user menu on desktop and through direct URL on mobile. **E2E tested** (Nov 2025): Registration, add/remove cart items, profile viewing, logout all verified.
- **Admin Panel Enhancements**: Admin panel header includes logout button with LogOut icon and "Управление категориями" button to access CategoryManagementDialog.
- **PWA (Progressive Web App)**: Full mobile app capabilities with manifest.json (includes unique app `id` for stable identification), Service Worker for offline support, push notifications, 8 optimized app icons (72x72 to 512x512 compressed to 448KB total), iOS/Android meta tags, app shortcuts, and real screenshots (mobile: 932x1600 JPEG, desktop: 2826x1400 PNG). Installable on Android, iOS, and Desktop. **Fullscreen Mode** (Dec 2025): manifest.json uses `display: fullscreen` to hide browser address bar when installed to home screen. **PWA Install Banner**: Shows install prompt for Android (via beforeinstallprompt) and iOS (Share → Add to Home Screen) with 7-day dismissal persistence. **Offline Support**: Service Worker serves branded offline.html page when network unavailable, cached during install phase. See `PWA_DEPLOYMENT.md` for publishing guide.
- **Native App Store Publishing** (Nov-Dec 2025): Capacitor integration configured for publishing to Apple App Store, Google Play Store, and **RuStore**. **Configuration**: `capacitor.config.ts` with App ID `ru.cehovik.app`, splash screen, status bar, keyboard, and **network status** settings. **5 Capacitor plugins**: @capacitor/app, @capacitor/keyboard, @capacitor/network, @capacitor/splash-screen, @capacitor/status-bar. **RuStore compliance** (Dec 2025): (1) No browser address bar - Capacitor WebView provides clean fullscreen experience, (2) **Full offline mode** - Service Worker caches `/api/machinery`, `/api/categories`, `/api/news` with cache-first strategy, users can browse entire catalog offline, (3) Non-blocking offline indicator in header (small banner, not fullscreen blocker), (4) AI-consultant shows helpful MAX message when offline instead of error, (5) Self-contained app with full functionality. **Resources prepared**: Android resources (strings.xml, colors.xml, styles.xml with fullscreen mode), iOS Info.plist additions, store descriptions in Russian. **Documentation**: `RUSTORE_PUBLISH_GUIDE.md` (RuStore-specific), `APPSTORE_PUBLISH_GUIDE.md` (detailed step-by-step), `QUICKSTART_APPSTORE.md` (quick reference). **Build commands**: `npm run build` → `npx cap sync` → open in Android Studio/Xcode.

### System Design Choices
The project is structured into `client`, `server`, and `shared` directories, promoting separation of concerns. The `shared` directory centralizes data models and types using Drizzle ORM.

## External Dependencies

- **PostgreSQL (Neon)**: Database.
- **OpenAI**: AI consultant.
- **YouTube/Vimeo**: Embedded video content.
- **Passport.js**: Authentication.
- **Bcrypt**: Password hashing.
- **Multer**: File uploads.
- **Wouter**: React routing.
- **TanStack Query**: Data fetching and state management.
- **Shadcn UI + Tailwind CSS**: UI components and styling.
- **React Hook Form + Zod**: Forms and validation.
- **Capacitor**: Native mobile app wrapper for iOS and Android app store publishing. Converts PWA to native apps with access to device APIs (camera, splash screen, status bar, keyboard). Configured for App Store and Google Play publication.