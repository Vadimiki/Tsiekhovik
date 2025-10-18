# ЦЕХОВИК Machinery Sales Platform - Design Guidelines

## Design Approach
**Industrial Brutalist Aesthetic** - Drawing inspiration from industrial equipment catalogs and modern B2B platforms, with a focus on functionality, technical precision, and professional credibility. The design emphasizes raw materials, bold typography, and utilitarian elements that resonate with the machinery industry.

## Core Design Principles
1. **Technical Authority**: Design communicates expertise and reliability in industrial equipment
2. **Information Density**: Maximize product specification visibility without clutter
3. **Action-Oriented**: Clear pathways to commercial proposals and inquiries
4. **Professional Trust**: Dark, sophisticated palette suitable for B2B transactions

## Color Palette

### Dark Mode (Primary)
- **Background**: 
  - Primary: 15 8% 8% (deep charcoal)
  - Secondary: 0 0% 12% (dark gray)
  - Elevated: 0 0% 16% (card backgrounds)
- **Text**:
  - Primary: 0 0% 95% (near white)
  - Secondary: 0 0% 70% (muted gray)
  - Tertiary: 0 0% 50% (subtle gray)
- **Accent Colors**:
  - Success/Best: 142 76% 45% (vibrant green - for top-rated machinery)
  - Warning/Worst: 0 84% 60% (alert red - for low-rated items)
  - Primary Action: 142 71% 35% (darker green for CTAs)
  - Borders: 0 0% 25% (subtle dividers)

## Typography

### Font Stack
```
Primary: 'Segoe UI', system-ui, -apple-system, sans-serif
Fallback: Roboto, 'Helvetica Neue', Arial, sans-serif
```

### Type Scale
- **Hero/Display**: text-5xl to text-6xl, font-bold (machinery category headers)
- **Page Titles**: text-4xl, font-bold (section headers)
- **Card Titles**: text-2xl, font-semibold (product names)
- **Body Large**: text-lg (product descriptions)
- **Body**: text-base (specifications, technical details)
- **Small**: text-sm (metadata, labels)
- **Micro**: text-xs (badges, timestamps)

## Layout System

### Spacing Primitives
Use Tailwind units: **2, 4, 6, 8, 12, 16, 20** for consistent rhythm
- Component padding: p-4 to p-8
- Section spacing: py-12 to py-20
- Card gaps: gap-6 to gap-8

### Grid Structure
- **Product Catalog**: grid-cols-1 md:grid-cols-2 xl:grid-cols-3
- **Comparison View**: grid-cols-1 lg:grid-cols-2 xl:grid-cols-3
- **News Section**: grid-cols-1 md:grid-cols-2 lg:grid-cols-3
- **Specifications**: Two-column layout for technical specs

### Container Widths
- Full-width sections: max-w-7xl mx-auto
- Content sections: max-w-6xl mx-auto
- Forms: max-w-2xl

## Component Library

### Navigation
- **Header**: Fixed dark header with ЦЕХОВИК logo (left), category navigation (center), admin/chat buttons (right)
- Height: h-16 to h-20
- Background: backdrop-blur with bg-neutral-950/90
- Border: border-b border-neutral-800

### Product Cards
- Dark elevated background (bg-neutral-900)
- Hover state: border-green-600/50 with subtle scale transform
- Image area: aspect-video with object-cover
- Rating indicator: Prominent display with color coding (green >4.0, red <3.0)
- CTA buttons: "Download Proposal" and "Request Quote"

### Comparison Interface
- Side-by-side card layout with synchronized specifications
- Color-coded highlights:
  - Best values: bg-green-900/20 border-green-600
  - Worst values: bg-red-900/20 border-red-600
- Specification rows alternate background for readability

### Forms & Modals
- **Invoice Request Modal**: Centered overlay with dark backdrop (bg-black/80)
- Form fields: Dark inputs (bg-neutral-800) with green focus rings
- Labels: text-sm text-neutral-300
- Buttons: Primary green, secondary outlined

### Admin Panel
- Sidebar navigation with icon + label
- Data tables with sortable columns
- Upload zones with drag-and-drop visual feedback
- Action buttons (Edit: yellow-600, Delete: red-600)

### AI Chat Widget
- Fixed bottom-right position
- Minimized: Circular button with chat icon
- Expanded: Dark chat interface (400px width)
- Messages: User (right, green accent), AI (left, neutral)

### News Cards
- Image-first layout with overlay text
- Date badge: Absolute positioned, top-right
- Hover: Image zoom with overlay darkening

## Images

### Hero Section
- **Main Hero**: Full-width banner (h-96 to h-screen) showcasing industrial machinery in action
- Image style: High-contrast, dramatic lighting of CNC machines or manufacturing floor
- Overlay: Dark gradient (from-black/70 via-black/50 to-transparent)
- Content: Centered white text with company tagline and primary CTA

### Product Images
- Square aspect ratio (aspect-square) for consistency
- High-resolution machinery photography on neutral backgrounds
- Multiple angles in product detail view (gallery with thumbnails)

### Category Headers
- Horizontal banner images representing each machinery category
- Subtle parallax effect on scroll

### News/Services
- Article featured images (16:9 aspect ratio)
- Company photos for "Our Production" section
- Before/after examples for website development services

## Interactions & Animations

### Minimal Motion
- Card hover: `transition-all duration-200` with subtle scale (scale-105)
- Button states: Background color transitions only
- Modal entry: Fade in with slight scale-up
- NO complex scroll animations or parallax (brutalist aesthetic)

## Accessibility

### Dark Mode Consistency
- All form inputs maintain dark background (bg-neutral-800)
- Text fields have sufficient contrast (WCAG AA minimum)
- Focus indicators: Green ring (ring-2 ring-green-600)
- Buttons maintain 4.5:1 contrast ratio

### Structure
- Semantic HTML throughout
- ARIA labels for icon-only buttons
- Keyboard navigation for comparison interface
- Screen reader announcements for rating comparisons

## Key Page Layouts

### Homepage
1. Hero with machinery imagery and main CTA
2. Featured categories grid (3-4 columns)
3. Top-rated machinery showcase
4. Latest news (3 articles)
5. Services callout section
6. Footer with contact info and chat widget

### Product Catalog
- Category filter sidebar (left)
- Product grid with sorting options
- Pagination or infinite scroll
- Quick comparison checkbox on cards

### Product Detail
- Image gallery (left 60%)
- Specifications and rating (right 40%)
- Download proposal button (prominent)
- Request quote form trigger
- Related machines carousel

### Admin Dashboard
- Statistics cards (total products, categories, pending requests)
- Quick actions panel
- Recent activity log
- Tabbed interface (Products, News, Proposals)