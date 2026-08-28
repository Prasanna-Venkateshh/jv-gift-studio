# Project Notes: JVGS Return-Gift Website

## 1. Business Overview
- **Business Focus:** Return-gift store catering to Chennai and nearby surrounding areas.
- **Ordering Channel:** Initial orders and inquiries are handled directly via **WhatsApp**.
- **Payment & Checkout:** **No online payment checkout** in the first version. Transactions, order discussions, and finalizations occur over WhatsApp.
- **Content Source:** Product catalog, brand information, quiz decision rules, and store policies will eventually be driven dynamically by **Google Sheets**.
- **Content Migration Rule:**
  - Placeholder data is allowed during development and initial UI assembly.
  - Once real content is connected (from Google Sheets or final data), **no placeholder content should remain visible**.

---

## 2. Website Modes & User Experience
The website will offer two distinct shopping experiences, accessible seamlessly via a global switcher:

### Mode A: Browse Mode
- Customers can manually explore, filter, and search through return-gift products by category, occasion, price range, etc.
- Product cards show essential information with a direct "Enquire on WhatsApp" action.

### Mode B: Guided Mode (Gift Finder Quiz)
- Interactive, step-by-step recommendation flow with only **3–4 simple questions** (e.g., occasion, budget per gift, guest type/count).
- Produces a curated **shortlist of suitable gifts** matching their answers.
- **Post-quiz flexibility:**
  - Customers can view their results again at any time.
  - Customers can edit/change previous answers to tweak results.
  - Customers can reset the questionnaire completely.
  - Customers can abandon Guided mode and return immediately to Browse mode.

### Floating Mode Switcher
- A **freely movable (draggable) floating switcher** must be present throughout the site so users can move between **Browse** and **Guided** modes from any page or section.

---

## 3. Current Build Approach & Architecture
- **Beginner-Friendly & Maintainable:** Designed for zero coding knowledge, avoiding fragile build tooling or complex server maintenance.
- **UI First:** Build the visual layout and user interactions first using clean, semantic HTML5, CSS3, and modern JavaScript.
- **Central Data Structure:**
  - Product data, quiz questions/logic, brand details, and policies are isolated in a single, well-commented central data file (e.g., `data.js` or `data.json`).
  - This allows immediate use of placeholder data during development, and provides a direct plug-and-play mapping when transitioning to Google Sheets API / CSV fetching later.
- **WhatsApp Integration:**
  - Pre-filled WhatsApp message links formatted with product name, SKU, price/budget, and enquiry details so customers can tap once to chat.
- **Mobile-First & Accessible (a11y):**
  - Fully responsive design optimized for smartphones (where WhatsApp shopping mostly occurs), with clear tap targets, readable contrast, and smooth touch interactions.
- **Scope Discipline (v1 Exclusions):**
  - **No** complex shopping cart.
  - **No** database setup or backend server needed.
  - **No** payment gateway integration (Stripe, Razorpay, etc.).
  - **No** user registration or login system.
  - **No** custom admin dashboard (Google Sheets will serve as the content management system).

---

## 4. Current Workspace Status & Preview Action
- **Workspace Location:** `d:\JVGS Website`
- **Initial State:** Empty folder inspected on 28-Aug-2026.
- **Recommended Minimal Stack:** Clean Vanilla HTML5 + CSS3 + JavaScript.
  - **Why?** It requires zero compilation, zero package vulnerabilities or build failures, runs instantly in any browser, and can be hosted anywhere effortlessly for free.
- **Preview Command:**
  Run the built-in local server:
  ```powershell
  python -m http.server 3000
  ```
  Then open `http://localhost:3000` in your web browser.

---

## 5. Connected Live Google Sheet
- **Published URL:** `https://docs.google.com/spreadsheets/d/e/2PACX-1vQmzGcTdh0h7LX7_Xy0gxarD7-3qrFnRNl4Ovl27biVgv8XzmKbm4BqKZ3jZDZfFNKh4DLPp0g6s0k9/pub?output=csv`
- **Tab GIDs:**
  - `01_HowToUse`: `gid=0` (Store owner instructions)
  - `02_Brand`: `gid=1679230823` (Store name, tagline, WhatsApp, hours)
  - `03_Categories`: `gid=1425374602` (Categories & display order)
  - `04_Products`: `gid=453914901` (Products catalogue)
  - `05_QuizQuestions`: `gid=1765562508` (Gift finder quiz options)
  - `06_Policies`: `gid=1684518971` (Store policies)
- **Live Sync Behavior & Strict Truth Rules:**
  - Google Sheet is the strict SINGLE SOURCE OF TRUTH.
  - When the sheet loads, its data is used exactly as supplied.
  - If `Show on website` is `No` or blank, the item is completely excluded everywhere.
  - If 0 products have `Show on website = Yes`, the site displays a clean empty state. It NEVER silently substitutes fake or demo products.
  - All 12 validation tests passed successfully on 28-Aug-2026.

---

## 6. Visual Design System: "Soft Celebration + Elegant Indian Gifting"
- **Primary Visual Reference:** Official JV Gift Studio brand logo (`assets/logo.jpg`).
- **Design Aesthetic:** Warm, modern, celebratory, premium, and trustworthy Indian gifting.
- **Palette System:**
  - Warm Ivory (`--color-background: #FBF7F0`)
  - Clean White (`--color-surface: #FFFFFF`)
  - Deep Emerald Green (`--color-primary: #075B45`, hover `#064936`)
  - Burgundy / Wine Red (`--color-secondary: #7A1830`, hover `#651327`)
  - Antique Gold (`--color-gold: #B88A3B`, light `#E7D7B8`)
  - Deep Charcoal Typography (`--color-text: #252525`)
  - Muted Neutral Gray (`--color-muted-text: #6F6862`)
  - Warm Border (`--color-border: #E5DCCF`)
  - Distinct WhatsApp Green (`--color-whatsapp: #16803C`, hover `#0F642F`)
- **Logo Integration & Accents:**
  - Header & footer feature circular logo avatar (`width: 46px; border: 1.5px solid var(--color-gold); border-radius: 50%`) with graceful fallback.
  - Antique gold accents applied sparingly to fine rules, borders, and card headers.
  - Split hero layout on desktop, stacked on mobile.
  - 3 visual trust indicators (Bulk-friendly, Personalization, WhatsApp support).
  - Real-time keyword search bar in Browse Mode.
  - Active filter pills with emerald background and non-colour `✓` checkmark indicators.
  - One-question-at-a-time Guided Quiz flow with emerald progress bar and ivory/gold card wrapper.
  - WhatsApp reassurance message displayed near all inquiry actions:
    *"We’ll confirm availability, final pricing, delivery charges, and customization details on WhatsApp."*
  - Floating Browse/Guided switcher with fine gold border and emerald label.
  - All 27 validation checks passed on 28-Aug-2026.
