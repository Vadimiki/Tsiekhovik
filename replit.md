# ЦЕХОВИК - Промышленное оборудование и станки

## Overview

ЦЕХОВИК is a modern web platform designed for the sale of industrial machinery and equipment. The application features a comprehensive catalog with hierarchical category structure (69 categories across 3 levels), an intelligent machine comparison system, an AI consultant powered by OpenAI, and a robust admin panel with authentication. The platform aims to streamline the process of browsing, selecting, and inquiring about industrial equipment for customers, while providing administrators with powerful tools for content management and customer request tracking.

## User Preferences

I prefer clear and concise information.
I appreciate detailed explanations, especially for complex features.
Please ask for confirmation before implementing significant architectural changes or adding new external dependencies.
I value a systematic approach to development, focusing on one feature at a time.
I prefer the AI to maintain a professional and helpful tone.

## System Architecture

### UI/UX Decisions
The platform employs a brutalist minimalist design with a dark color scheme (black, grey) accented by green (#35a776) for positive elements and red for warnings. The typography uses Segoe UI / Roboto for consistency. The design emphasizes responsive layouts and consistent spacing and typography.

**Visual Enhancements**:
- New logo featuring "ЦЕХОВИК СТАНКИ" with gear iconography (uploaded October 2025)
- Logo stored at `/logo.png` and used as favicon
- Green pulsing animation (animate-pulse-green) used for call-to-action elements to draw attention without being intrusive
- **3D Steel Category Buttons**: All category navigation buttons feature industrial 3D steel design with:
  - Metallic gradient appearance (dark gray tones simulating steel)
  - Realistic crack texture overlay using CSS gradients for industrial authenticity
  - 3D depth with multi-layered box shadows
  - Metal shine effect via gradient overlays
  - Interactive hover state (buttons lift slightly with enhanced shadow)
  - Pressed state animation (buttons depress when clicked)
  - Selected state with green accent glow (#35a776) matching brand color
  - CSS classes: `.steel-button-3d` (base style), `.steel-selected` (selected state)
  - Fully clickable button area (not just text) for improved UX
  - Applied to all category buttons in CategorySidebar including "Все категории" and accordion triggers

### Technical Implementations
- **Frontend**: Built with React 18 and TypeScript, utilizing Wouter for routing, TanStack Query for state management, Shadcn UI with Tailwind CSS for the interface, and React Hook Form with Zod for form validation.
- **Backend**: Implemented using Express.js.
- **Database**: PostgreSQL (Neon) managed with Drizzle ORM.
- **Authentication**: Passport.js for session-based authentication with bcrypt for password hashing. Role-based access control (admin, editor, viewer) is enforced.
- **File Uploads**: Multer is used for handling file uploads, including multiple images for machinery.
- **AI Integration**: OpenAI is integrated via Replit AI Integrations for the AI consultant feature.

### Feature Specifications
- **Hierarchical Category System**: 
  - 3-level category hierarchy stored in `categoriesTable` with `parentId` relationships
  - 5 main categories (level 0): Цеховик, ЦСТ, WoodTec, MetalTec, IRONMAC
  - **Цеховик**: 20 subcategories (Станки для производства мебели, Вилочные погрузчики, etc.)
  - **ЦСТ**: 6 subcategories (Форматно-раскроечные станки и центры, Кромкооблицовочные станки, etc.)
  - **WoodTec**: 2 level-1 subcategories with level-2 items:
    - Для производства мебели (9 subcategories level 2)
    - Для деревообработки (14 subcategories level 2)
  - **MetalTec**: 9 subcategories (Фрезерные обрабатывающие центры с ЧПУ, Токарные станки с ЧПУ, etc.)
  - **IRONMAC**: 4 subcategories (Винтовые компрессоры, Блочные станции, Ресиверы, Рефрижераторные осушители)
  - Total 69 categories across all levels
  - Category sidebar displays hierarchical structure using Accordion UI
  - Mobile: drawer overlay with manual close (stays open when selecting categories); Desktop: persistent left sidebar
  - **UX Improvement**: On mobile, sidebar remains open when selecting categories - users can browse multiple categories without sidebar closing automatically
  - Manual close options: X button in sidebar header or click on overlay background
  - Z-index layering: Overlay (z-40), Sidebar (z-60), ensuring proper interaction
  - API endpoints: GET /api/categories, GET /api/categories/:id, GET /api/categories/parent/:parentId
  - **Hierarchical Filtering**: When parent category selected, displays machinery from all subcategories
    - Example: Selecting "ЦСТ" shows machinery from cst-format, cst-kromka, etc.
    - Implementation uses recursive `getChildCategoryIds()` function in CatalogPage.tsx
    - Performance optimized: category IDs pre-computed once per render
  - **Auto-Reset Navigation**: Filters and search automatically reset when category changes
    - Prevents machinery from "disappearing" due to residual filters
    - Logo click navigates to "/" and resets category selection to show all machinery
    - Implementation: useEffect hooks in App.tsx and CatalogPage.tsx
  - Machinery filtering by categoryId (foreign key to categories table)
- **Catalog**: Displays machinery with detailed specifications, galleries (up to 10 images), videos, prices, and descriptions.
  - **Advanced Filtering**: Multi-criteria filtering system with:
    - Machine type (Токарный, Фрезерный, Лазерный, Плазменный, etc.)
    - Material processing (Дерево, Металл, Пластик, Кожа, Ткань, Камень, etc.)
    - Purpose (Хобби, Малый бизнес, Промышленность)
    - Price range (min/max filters)
    - Power specifications
    - Dimensions
  - **Keyword Search**: Full-text search across name, description, and specifications
  - **"Найти" Button**: Filters are staged locally and only apply when "Найти" button is clicked
    - UX improvement: prevents jarring updates while user adjusts multiple filters
    - "Сбросить" button clears both staged and applied filters
    - Filter component located in MachineryFilters.tsx
  - **Price Filtering Logic**: Machinery without price data excluded when price filters are active
- **Smart Comparison**: 
  - Highlights best (green) and worst (red) rated machines when 2+ are selected
  - **Fixed**: Comparison mode now shows all available machinery (not just selected), allowing users to scroll and select multiple items without UI blocking
  - Selection persists across scrolling; clear button resets all selections
- **Inquiry System**: Allows clients to request commercial offers and invoices via WhatsApp integration.
  - Invoice request modal includes taxpayer identification field (ИНН) with 10-12 digit validation
  - All inquiry data submitted through WhatsApp to +7 918 001-00-07 for immediate processing
- **Admin Panel**: Provides full CRUD operations for machinery and news, user authentication with bcrypt and session management, and role-based access control.
  - **Category Migration Tool**: Admin-only button to migrate machinery categoryId fields
    - Fixes legacy data where categoryId is NULL or empty string
    - **Explicit Category Mapping**: LEGACY_CATEGORY_MAPPING with 40+ mappings for common legacy category names
    - Two-step matching process: explicit mapping first → fuzzy matching fallback
    - Examples: "форматно-раскроечные станки" → "cst-format", "кромкооблицовочный" → "cst-kromka"
    - Endpoint: POST /api/admin/migrate-categories (admin role required)
    - Automatic migration runs on server startup
    - Manual trigger available in admin UI: "Мигрировать категории" button on Станки tab
    - Enhanced logging: 🔗 Explicit mapping, 🔍 Fuzzy match, ⚠ No match warnings
    - Critical for production deployment after adding hierarchical categories
- **AI Consultant**: An AI-powered chatbot assists users in selecting equipment. Features include:
  - Aggressive sales-oriented personality matching custom GPT behavior
  - Full conversation history support for contextual responses
  - System prompt optimized for product recommendations, objection handling, and closing deals
  - Mobile: fullscreen overlay (fixed inset-0) with auto-scroll
  - Desktop: floating widget (bottom-right, w-96 h-[600px])
  - Auto-scroll to latest message using scrollIntoView
  - Response validation and error handling with WhatsApp fallback contact
  - **Enhanced visibility**: Header displays "Задать вопрос" text next to chat button with green pulsing animation (animate-pulse-green)
  - **Detail page integration**: AI consultant button available on machinery detail pages with text "Задать вопрос AI-консультанту"
- **Forum System**: A discussion platform for registered users to create topics and posts. Features include:
  - Extended registration requiring email (unique), phone, and GDPR consent
  - Topic creation and discussion threads
  - Soft-delete moderation (topics/posts marked as deleted but preserved in database)
  - Admin moderation capabilities (block/unblock users, delete topics/posts)
  - **Separate authentication**: Forum has dedicated login page at /forum/login (separate from admin panel)
  - **Authentication-gated access**: Unauthenticated users are redirected to /forum/login when accessing forum
- **Machinery Detail Page**: 
  - Unified media carousel combining images and videos in single gallery
  - Up to 10 images plus video displayed in carousel format
  - Responsive design with carousel navigation controls
  - **Leasing Calculator Button**: WhatsApp integration for leasing inquiries
    - Phone: +7 977 804-04-33
    - Pre-filled message: "Я пришел из приложения Цеховик, мне нужен лизинг"
- **Mobile Navigation**: 
  - Bottom navigation bar with 5 buttons: Каталог, Новости, Услуги, Контакты, Форум (native app style)
  - Fixed at bottom of screen on mobile devices (< 768px)
  - Hidden on desktop (>= 768px)
  - Active state indicated by primary color
  - Wrench icon (🔧) for "Услуги" indicating industrial services
- **Desktop Navigation**:
  - Category sidebar always visible on left side
  - Top navigation in Header (Каталог, Новости, Услуги, Контакты, Форум)
  - Menu button toggles category sidebar on mobile
- **Contacts Page**: Dedicated page with company information
  - Legal entity: ООО "Алёхин Групп"
  - ИНН: 2311378261
  - ОГРН: 1252300021335
  - Phones: +7 (918) 001-00-07, +7 (964) 918-82-08
  - Email: pmtindustry@yandex.ru
  - Working hours and WhatsApp integration
  - Route: /contacts
- **ROI Calculator**: Investment return calculator for machinery purchases
  - Input parameters: machine cost, product price, monthly production, outsourcing costs, operating expenses
  - Output metrics: payback period (months), monthly revenue, monthly profit, first-year profit, ROI percentage
  - Real-time calculation updates
  - WhatsApp consultation integration (+7 918 001-00-07)
  - Route: /roi-calculator
- **Services Page**: Comprehensive industrial machinery services hub
  - **ROI Calculator**: Link to investment calculator with metrics analysis
  - **Equipment Leasing**: WhatsApp integration (+7 977 804-04-33) for leasing inquiries
  - **Installation & Setup**: Professional mounting and configuration services
  - **Personnel Training**: Staff training on machinery operation
  - **Technical Support**: 24/7 technical assistance and maintenance
  - Each service includes features list and direct CTA button
  - Route: /services
- **WhatsApp Integration**: 
  - Standardized message format: "Я пришел из приложения Цеховик, [purpose]"
  - Service contact: +7 918 001-00-07 (general inquiries, installation, training, support)
  - Leasing contact: +7 977 804-04-33 (equipment leasing)
- **Review System**: 
  - Users can leave reviews and ratings (1-5) for machinery
  - Reviews require admin moderation before appearing publicly
  - Admin panel includes review management tab for approval/deletion
  - Pulse animation added to AI consultant button and support contact button for attention

### System Design Choices
The project is structured into `client`, `server`, and `shared` directories. The `server` handles API endpoints for authentication, machinery, news, inquiries, and AI chat. The `shared` directory defines data models and types using Drizzle ORM for a unified schema.

## External Dependencies

- **PostgreSQL (Neon)**: Relational database for persistent storage.
- **OpenAI**: AI model for the AI consultant feature, integrated via Replit AI Integrations.
- **YouTube/Vimeo**: Embedded video content for machinery overviews.
- **Passport.js**: Authentication middleware.
- **Bcrypt**: Password hashing library.
- **Multer**: Middleware for handling `multipart/form-data`.
- **Wouter**: React-friendly routing library.
- **TanStack Query**: Data fetching and state management library.
- **Shadcn UI + Tailwind CSS**: UI component library and CSS framework.
- **React Hook Form + Zod**: Form management and validation.