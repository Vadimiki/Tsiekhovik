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
- **AI Integration**: OpenAI via Replit AI Integrations.

### Feature Specifications
- **Hierarchical Category System**: 3-level hierarchy (total 69 categories) in `categoriesTable`. Categories displayed in a responsive sidebar/drawer. Supports hierarchical filtering and auto-resets filters on category changes.
- **Catalog**: Displays machinery with detailed specs, image/video galleries, and prices. Includes advanced multi-criteria filtering (machine type, material) with fuzzy matching for machine types, and full-text keyword search. Filters are applied on a "Найти" button click. Purpose and price range filters were removed per user request.
- **Smart Comparison**: Highlights best/worst features when 2+ machines are selected, with persistent selection across scrolling.
- **Inquiry System**: Allows clients to request commercial offers/invoices via WhatsApp, including taxpayer identification validation for invoices.
- **Admin Panel**: Provides full CRUD for machinery and news, user authentication, and role-based access. Includes a category migration tool for legacy data cleanup.
- **AI Consultant**: An AI-powered chatbot with aggressive sales-oriented personality and complete machinery knowledge. **Key features**: (1) Dynamically loads all machinery from database on each request, ensuring AI always has current catalog with names, prices, descriptions, and specifications. (2) Proactive chat popup appears after 5 seconds on machinery detail pages, offering contextual help. (3) Context-aware greetings - mentions specific machine name when opened from machinery page, generic greeting from header. (4) Conversation resets on each opening for fresh engagement. (5) Sales-focused system prompt with objection handling and closing techniques. Available as floating widget on desktop and full-screen overlay on mobile.
- **Forum System**: Discussion platform for registered users with topic creation, posts, soft-delete moderation, and admin moderation capabilities. Uses separate authentication.
- **Machinery Detail Page**: Features a unified media carousel for images and videos, and a WhatsApp button for leasing inquiries.
- **Navigation**: Mobile-friendly bottom navigation bar and a desktop-specific category sidebar with a top navigation bar. Clicking any category from the sidebar automatically navigates to the catalog page (/) with the selected category filter applied, regardless of the current page. Mobile sidebar auto-closes after category selection for improved UX.
- **Contact and Services Pages**: Dedicated pages for company information and industrial services (ROI calculator, leasing, installation, training, technical support), all with WhatsApp integration.
- **ROI Calculator**: An investment return calculator for machinery purchases with real-time updates and WhatsApp consultation.
- **WhatsApp Integration**: Standardized messages for general inquiries (+7 918 001-00-07) and leasing (+7 977 804-04-33).
- **Review System**: User reviews and ratings for machinery, subject to admin moderation.
- **Shopping Cart System**: Full-featured cart for registered users with persistent storage in PostgreSQL. **Key features**: (1) Add machinery to cart from catalog cards or detail pages (buttons visible only for authenticated users). (2) Profile page (/profile) with dedicated Cart tab displaying items with photos, names, prices, and quantity controls. (3) Increment/decrement quantity with +/- buttons and delete items with trash icon. (4) Real-time total calculation. (5) "Оформить заказ через WhatsApp" button to send cart summary via WhatsApp. (6) Upsert strategy prevents duplicates—adding existing machinery increments quantity. (7) All cart operations user-scoped with CASCADE DELETE on user/machinery removal. (8) Skeleton loaders during data fetch and empty state with "Go to catalog" button. (9) Profile link in desktop Header and mobile BottomNavigation (replaces Contacts for authenticated users). Database: cart_items table with foreign keys to users and machinery, unique index on (user_id, machinery_id).
- **PWA (Progressive Web App)**: Full mobile app capabilities with manifest.json (includes unique app `id` for stable identification), Service Worker for offline support, push notifications, 8 optimized app icons (72x72 to 512x512 compressed to 448KB total), iOS/Android meta tags, app shortcuts, and real screenshots (mobile: 932x1600 JPEG, desktop: 2826x1400 PNG). Installable on Android, iOS, and Desktop. See `PWA_DEPLOYMENT.md` for publishing guide.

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