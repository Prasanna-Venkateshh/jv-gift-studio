# JVGS Return Gifts - Chennai Website

A simple, mobile-first website for **JVGS Return Gifts**, catering to weddings, housewarmings, baby showers, and family celebrations across Chennai and nearby areas.

---

## 1. Google Sheet as the Single Source of Truth

The website content is architected to be driven directly by a **Google Sheet**. The store owner can manage all website data in familiar spreadsheet tables without writing any code.

### The 6 Google Sheet Tabs
1. **`01_HowToUse`**: Instructions for the store owner (ignored by the website).
2. **`02_Brand`**: Store name, tagline, WhatsApp number, email, response hours, About Us, brand colors.
3. **`03_Categories`**: Category name, short category name, show on website, display order.
4. **`04_Products`**: Product name, description, category, price in ₹, minimum quantity, delivery time, budget range, suitable age group, occasion, gift style, featured product, show on website, image links 1–3, product page link, video link, WhatsApp order message link, payment link.
5. **`05_QuizQuestions`**: Question number, question, option shown to customer, matching product detail, matching value, show option.
6. **`06_Policies`**: Policy name, heading shown on website, policy text, show on website.

---

## 2. 4-Layer Architecture in `data.js`

To guarantee easy maintenance, the codebase is strictly separated into 4 layers:

```
[Layer A: Raw Data Source]
  Mirrors the exact 5 Google Sheet tabs with human-readable columns.
  Currently holds clearly tagged temporary demo rows.
            ↓
[Layer B: Transformation & Normalization]
  - Maps human-readable columns (e.g. "Price in ₹", "Show on website") to JavaScript models.
  - Converts Google Drive sharing links to direct thumbnail CDN URLs.
  - Normalizes booleans ("Yes" / "No") and prices.
            ↓
[Layer C: Central Data Store API (JVGS_DATA_STORE)]
  Single Source of Truth consumed consistently across:
  - Home Page: getFeaturedProducts()
  - Browse Mode: getVisibleProducts() & getCategories()
  - Guided Mode & Results: getQuizRecommendations()
  - Product Details: getProductById(id)
            ↓
[Layer D: Live Google Sheet Loader (Prepared for Next Step)]
  Stub ready to plug in a published Google Sheet CSV or JSON endpoint.
```

---

## 3. One Shared Product Catalogue

Browse Mode and Guided Mode **never maintain separate product lists**:

- **Home Page**: Displays featured gifts where `Featured product = Yes` and `Show on website = Yes`.
- **Browse Mode**: Displays all gifts where `Show on website = Yes`, filterable by category.
- **Guided Mode & Results**: Uses the **same** underlying catalogue and filters items matching the customer's quiz answers.
- **Product Details**: Looks up the product from the same catalogue via `product.html?id=...`.

When a product is edited, added, or hidden in the Google Sheet, it updates consistently across all four surfaces!

---

## 4. Product Image Handling & Google Drive Conversion

Each product supports up to 3 image links:
- **`Image link 1`**: Primary image displayed on cards and product pages.
- **`Image link 2` & `Image link 3`**: Additional photos shown as thumbnails on the product page only when populated. Empty slots are automatically hidden.
- **Google Drive Utility**: If a store owner pastes a Google Drive link (e.g. `https://drive.google.com/file/d/XYZ/view`), `data.js` automatically converts it into Google's direct image CDN URL (`https://drive.google.com/thumbnail?id=XYZ&sz=w1000`).
- **No Broken Images**: Every `<img>` tag has a built-in `onerror` fallback that gracefully swaps to a clean placeholder if a link is broken or offline.

---

## 5. Where Temporary Data Lives

Currently, sample demo content is stored in **Layer A** at the top of `data.js` inside `RAW_SHEET_DATA`.
All placeholder values are explicitly tagged with `[DEMO]` so they can be identified and completely replaced once your Google Sheet is connected.

---

## 6. How to Preview the Site

```powershell
# Run the local server in d:\JVGS Website
python -m http.server 3000
```
Open in browser: **[http://localhost:3000](http://localhost:3000)**  
*(Or on your phone connected to the same Wi-Fi: `http://172.27.74.233:3000`)*

---

## 7. Live Google Sheet Connected

The website is now connected to your live Google Sheet:
- **Base Published URL**: `https://docs.google.com/spreadsheets/d/e/2PACX-1vQmzGcTdh0h7LX7_Xy0gxarD7-3qrFnRNl4Ovl27biVgv8XzmKbm4BqKZ3jZDZfFNKh4DLPp0g6s0k9/pub?output=csv`
- **Connected Tabs**:
  - `02_Brand` (gid: 1679230823)
  - `03_Categories` (gid: 1425374602)
  - `04_Products` (gid: 453914901)
  - `05_QuizQuestions` (gid: 1765562508)
  - `06_Policies` (gid: 1684518971)

### How to Update Content on the Website:
1. Open your Google Sheet in your web browser.
2. Edit any detail (e.g. change a price, add a product, change the store WhatsApp number).
3. In `04_Products`, set **`Show on website`** to **`Yes`** for products you want to display on the site.
4. Refresh your website in your browser — your changes appear automatically without touching any website code!
