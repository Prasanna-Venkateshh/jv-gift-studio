/**
 * ==============================================================================
 * JVGS RETURN GIFTS - CENTRAL DATA LAYER (data.js)
 * Single Source of Truth Architecture for Google Sheets Integration
 * ==============================================================================
 * 
 * STRICT DATA INTEGRITY RULES:
 * 1. The Google Sheet is the SINGLE SOURCE OF TRUTH.
 * 2. When the Google Sheet loads successfully, its data is used EXACTLY as supplied.
 * 3. If "Show on website" is "No", blank, or invalid, the item is completely excluded.
 * 4. If zero products are marked "Yes", the website shows an appropriate empty state.
 *    It NEVER silently substitutes fake or demo products.
 * 5. If Brand fields or Policies are blank or marked "No", fake business details
 *    (such as fake phone numbers, fake emails, fake policies) are NEVER invented.
 * 6. Four distinct states are tracked:
 *    - State A: loading (Google Sheet is downloading)
 *    - State B: ready (Google Sheet loaded with visible content)
 *    - State C: empty (Google Sheet loaded, but relevant section has 0 items)
 *    - State D: error (Google Sheet failed to download)
 * ==============================================================================
 */

(function () {
  "use strict";

  // ============================================================================
  // GOOGLE SHEET CONFIGURATION
  // ============================================================================
  const GOOGLE_SHEET_CONFIG = {
    enabled: true,
    // Set to true ONLY during isolated offline dev when no network is available
    useLocalDemoData: false,
    baseUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQmzGcTdh0h7LX7_Xy0gxarD7-3qrFnRNl4Ovl27biVgv8XzmKbm4BqKZ3jZDZfFNKh4DLPp0g6s0k9/pub?output=csv&gid=",
    tabs: {
      brand: "1679230823",        // 02_Brand
      categories: "1425374602",   // 03_Categories
      products: "453914901",      // 04_Products
      quiz: "1765562508",         // 05_QuizQuestions
      policies: "1684518971"      // 06_Policies
    }
  };

  // ============================================================================
  // HELPER: STRICT "SHOW ON WEBSITE" EVALUATOR
  // Rules:
  // - "Yes", "yes", "YES", "y", "true" -> true
  // - "No", "no", "NO", "false", or BLANK -> false
  // ============================================================================
  function isYes(val) {
    if (typeof val === "boolean") return val;
    if (val === null || val === undefined) return false;
    const str = String(val).trim().toLowerCase();
    return str === "yes" || str === "y" || str === "true";
  }

  /**
   * Converts Google Drive sharing links into Google's direct CDN thumbnail URLs.
   * Leaves standard image URLs untouched.
   */
  function convertGoogleDriveUrl(url) {
    if (!url || typeof url !== "string") return "";
    const trimmed = url.trim();
    if (!trimmed) return "";

    if (trimmed.includes("drive.google.com")) {
      let fileId = null;

      // Pattern 1: /file/d/{ID}/
      const matchFile = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
      if (matchFile && matchFile[1]) {
        fileId = matchFile[1];
      }

      // Pattern 2: ?id={ID} or &id={ID}
      if (!fileId) {
        const matchParam = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
        if (matchParam && matchParam[1]) {
          fileId = matchParam[1];
        }
      }

      if (fileId) {
        return `https://drive.google.com/thumbnail?id=${fileId}&sz=w1000`;
      }
    }

    return trimmed;
  }

  // ============================================================================
  // LIGHTWEIGHT RFC 4180 CSV PARSER
  // Parses CSV data directly in vanilla JavaScript
  // ============================================================================
  function parseCSV(csvText) {
    if (!csvText || typeof csvText !== "string") return [];

    const rows = [];
    let currentRow = [];
    let currentVal = "";
    let inQuotes = false;

    for (let i = 0; i < csvText.length; i++) {
      const char = csvText[i];
      const nextChar = csvText[i + 1];

      if (inQuotes) {
        if (char === '"') {
          if (nextChar === '"') {
            currentVal += '"';
            i++; // skip escaped quote
          } else {
            inQuotes = false;
          }
        } else {
          currentVal += char;
        }
      } else {
        if (char === '"') {
          inQuotes = true;
        } else if (char === ",") {
          currentRow.push(currentVal.trim());
          currentVal = "";
        } else if (char === "\r") {
          // ignore carriage return
        } else if (char === "\n") {
          currentRow.push(currentVal.trim());
          rows.push(currentRow);
          currentRow = [];
          currentVal = "";
        } else {
          currentVal += char;
        }
      }
    }

    if (currentVal || currentRow.length > 0) {
      currentRow.push(currentVal.trim());
      rows.push(currentRow);
    }

    if (rows.length < 2) return [];

    // Header row (strip potential byte order mark BOM)
    const headers = rows[0].map(h => h.replace(/^\uFEFF/, "").trim());
    const objects = [];

    for (let r = 1; r < rows.length; r++) {
      const row = rows[r];
      if (row.length === 0 || (row.length === 1 && !row[0])) continue;

      const obj = {};
      headers.forEach((header, colIdx) => {
        obj[header] = row[colIdx] !== undefined ? row[colIdx] : "";
      });
      objects.push(obj);
    }

    return objects;
  }

  // ============================================================================
  // DATA NORMALIZATION FUNCTIONS
  // Strictly translates Sheet rows to internal objects WITHOUT fake placeholders.
  // ============================================================================

  /**
   * Normalizes Brand from 02_Brand
   * Handles Key-Value format (Setting / Value).
   * Does NOT invent fake contact information if fields are blank.
   */
  function normalizeBrand(rows) {
    const brand = {
      name: "Return Gift Store",
      tagline: "",
      whatsappNumber: "",
      whatsappRaw: "",
      email: "",
      businessHours: "",
      shortDescription: "",
      cityServiceArea: "Chennai and nearby areas",
      brandColors: { primary: "#962D13", accent: "#C47F00", background: "#FAF8F5" },
      isConfigured: false
    };

    if (!Array.isArray(rows) || rows.length === 0) return brand;

    // Read Key-Value structure (Setting, Value, Show on website)
    if (rows[0]["Setting"] !== undefined) {
      const map = {};
      rows.forEach(r => {
        const setting = (r["Setting"] || "").trim();
        const val = (r["Value"] || "").trim();
        const show = r["Show on website"];
        // Only consider setting if Show on website is not explicitly "No"
        if (setting && (show === undefined || isYes(show))) {
          map[setting] = val;
        }
      });

      const storeName = map["Store name"];
      if (storeName) {
        brand.name = storeName;
        brand.isConfigured = true;
      }
      brand.tagline = map["Tagline"] || "";
      
      const wa = map["WhatsApp number"] || "";
      brand.whatsappNumber = wa;
      const digits = wa.replace(/\D/g, "");
      brand.whatsappRaw = digits.length >= 10 ? digits : "";

      brand.email = map["Email address"] || map["Email"] || "";
      brand.businessHours = map["Response hours"] || "";
      brand.shortDescription = map["About Us text"] || map["About Us"] || "";
      brand.cityServiceArea = map["City or service area"] || brand.cityServiceArea;
      return brand;
    }

    // Flat row fallback
    const r = rows[0] || {};
    if (r["Store name"]) {
      brand.name = r["Store name"].trim();
      brand.isConfigured = true;
    }
    brand.tagline = (r["Tagline"] || "").trim();
    const wa = (r["WhatsApp number"] || "").trim();
    brand.whatsappNumber = wa;
    const digits = wa.replace(/\D/g, "");
    brand.whatsappRaw = digits.length >= 10 ? digits : "";
    brand.email = (r["Email"] || "").trim();
    brand.businessHours = (r["Response hours"] || "").trim();
    brand.shortDescription = (r["About Us"] || "").trim();
    return brand;
  }

  /**
   * Normalizes Categories from 03_Categories
   * Strictly includes categories where Show on website = Yes
   */
  function normalizeCategories(rows) {
    if (!Array.isArray(rows)) return [];

    return rows
      .map(row => {
        const fullName = (row["Category name"] || "").trim();
        const shortName = (row["Short category name"] || "").trim().toLowerCase();
        const id = shortName || fullName.toLowerCase().replace(/[^a-z0-9]+/g, "-");

        return {
          id: id,
          name: fullName || shortName,
          shortName: shortName,
          description: row["Short description"] || "",
          showOnWebsite: isYes(row["Show on website"]),
          displayOrder: parseInt(row["Display order"], 10) || 99,
          badge: fullName.split(" ")[0] || "Gifts"
        };
      })
      .filter(c => c.name && c.showOnWebsite)
      .sort((a, b) => a.displayOrder - b.displayOrder);
  }

  /**
   * Helper to extract product ID safely
   */
  function extractProductId(row, index) {
    const code = row["Product code"] || row["id"];
    if (code && String(code).trim() !== "") {
      return String(code).trim();
    }
    const link = row["Product page link"];
    if (link && link.includes("id=")) {
      const match = link.match(/id=([a-zA-Z0-9_-]+)/);
      if (match && match[1]) return match[1];
    }
    const name = row["Product name"];
    if (name) {
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      return slug.substring(0, 24) || `prod-${index + 1}`;
    }
    return `prod-${index + 1}`;
  }

  /**
   * Normalizes Products from 04_Products
   * Evaluates Show on website strictly (Yes = visible, No/blank = hidden)
   * Evaluates Featured product (Yes only if BOTH Featured product = Yes AND Show on website = Yes)
   */
  function normalizeProducts(rows, categories) {
    if (!Array.isArray(rows)) return [];

    return rows.map((row, index) => {
      const categoryRaw = (row["Category"] || "").trim();
      const matchedCat = (categories || []).find(c => 
        c.id.toLowerCase() === categoryRaw.toLowerCase() ||
        c.name.toLowerCase() === categoryRaw.toLowerCase() || 
        c.shortName.toLowerCase() === categoryRaw.toLowerCase()
      );
      const categoryId = matchedCat ? matchedCat.id : categoryRaw.toLowerCase().replace(/[^a-z0-9]+/g, "-");

      const isVisible = isYes(row["Show on website"]);
      const isFeatured = isYes(row["Featured product"]) && isVisible;

      const img1 = convertGoogleDriveUrl(row["Image link 1"]);
      const img2 = convertGoogleDriveUrl(row["Image link 2"]);
      const img3 = convertGoogleDriveUrl(row["Image link 3"]);

      const occasionStr = row["Occasion"] || "";
      const occasions = occasionStr.split(",").map(s => s.trim()).filter(Boolean);

      const priceNum = typeof row["Price in ₹"] === "number" 
        ? row["Price in ₹"] 
        : parseInt(String(row["Price in ₹"] || "0").replace(/\D/g, ""), 10) || 0;

      const minQtyNum = typeof row["Minimum quantity"] === "number"
        ? row["Minimum quantity"]
        : parseInt(String(row["Minimum quantity"] || "1").replace(/\D/g, ""), 10) || 1;

      const id = extractProductId(row, index);
      const description = (row["Product description"] || row["Description"] || "").trim();

      return {
        id: id,
        name: (row["Product name"] || `Return Gift #${index + 1}`).trim(),
        description: description,
        shortDescription: description,
        category: categoryId,
        categoryName: matchedCat ? matchedCat.name : categoryRaw,
        price: priceNum,
        minimumQuantity: minQtyNum,
        deliveryTime: (row["Delivery time"] || "To be confirmed").trim(),
        budgetRange: (row["Budget range"] || "").trim(),
        suitableFor: (row["Suitable age group"] || "").trim(),
        occasions: occasions,
        style: (row["Gift style"] || "").trim(),
        featured: isFeatured,
        visible: isVisible,
        imageUrl: img1,
        image1: img1,
        image2: img2,
        image3: img3,
        productPageLink: `product.html?id=${encodeURIComponent(id)}`,
        videoLink: row["Video link"] || "",
        whatsappOrderMessageLink: row["WhatsApp order message link"] || "",
        paymentLink: row["Payment link"] || "",
        whatsappNote: occasionStr ? `Occasion: ${occasionStr}` : ""
      };
    });
  }

  /**
   * Normalizes Quiz Questions from 05_QuizQuestions
   * Strictly includes options where Show option = Yes
   */
  function normalizeQuizQuestions(rows) {
    if (!Array.isArray(rows)) return [];

    const grouped = {};
    rows.forEach(row => {
      // Exclude option if Show option is not "Yes"
      if (!isYes(row["Show option"])) return;

      const qNum = parseInt(row["Question number"], 10) || 1;
      if (!grouped[qNum]) {
        grouped[qNum] = {
          number: qNum,
          question: (row["Question"] || `Question ${qNum}`).trim(),
          options: []
        };
      }

      const optLabel = (row["Option shown to customer"] || "").trim();
      if (optLabel) {
        grouped[qNum].options.push({
          label: optLabel,
          matchDetail: (row["Matching product detail"] || "").trim(),
          matchValue: (row["Matching value"] || "").trim()
        });
      }
    });

    return Object.values(grouped).sort((a, b) => a.number - b.number);
  }

  /**
   * Normalizes Policies from 06_Policies
   * Strictly includes policies where Show on website = Yes
   */
  function normalizePolicies(rows) {
    if (!Array.isArray(rows)) return { list: [] };

    const list = rows
      .filter(row => isYes(row["Show on website"]))
      .map(row => ({
        name: (row["Policy name"] || "").trim(),
        heading: (row["Heading shown on website"] || row["Policy name"] || "").trim(),
        text: (row["Policy text"] || "").trim()
      }))
      .filter(p => p.heading && p.text);

    return {
      list: list,
      ordering: list[0] ? { title: list[0].heading, content: list[0].text } : null,
      delivery: list[1] ? { title: list[1].heading, content: list[1].text } : null,
      minimumOrders: list[2] ? { title: list[2].heading, content: list[2].text } : null,
      cancellations: list[3] ? { title: list[3].heading, content: list[3].text } : null
    };
  }

  // ============================================================================
  // CENTRAL DATA STORE CLASS
  // ============================================================================
  class JVGSDataStore {
    constructor() {
      // Four distinct lifecycle states: 'loading' | 'ready' | 'empty' | 'error'
      this.status = {
        state: "loading",
        isLive: false,
        error: null
      };

      // Initial clean state (Empty until Google Sheet finishes downloading)
      this.brand = normalizeBrand([]);
      this.categories = [];
      this.products = [];
      this.quizQuestions = [];
      this.policies = { list: [] };

      this.site = {
        name: this.brand.name,
        tagline: this.brand.tagline,
        currency: "₹",
        currencyCode: "INR",
        servingNotice: "Serving Chennai and nearby areas",
        whatsappNotice: "Direct WhatsApp enquiries and sample requests"
      };

      this.contact = {
        whatsappNumber: "",
        whatsappRaw: "",
        phoneNumber: "",
        email: "",
        location: "Chennai, Tamil Nadu",
        businessHours: "",
        defaultWhatsappMessage: "Hello, I would like to enquire about return gifts for an upcoming event in Chennai."
      };
    }

    // Accessors
    getBrand() { return this.brand; }
    getContact() { return this.contact; }
    getCategories() { return this.categories; }
    getAllProducts() { return this.products; }

    /**
     * Returns ONLY products where Show on website = Yes
     * Shared by Browse Mode, Search, and Guided Mode.
     */
    getVisibleProducts() {
      return this.products.filter(p => p.visible);
    }

    /**
     * Returns products where BOTH Show on website = Yes AND Featured product = Yes
     */
    getFeaturedProducts() {
      return this.products.filter(p => p.visible && p.featured);
    }

    /**
     * Finds product by ID ONLY if it is marked Show on website = Yes
     */
    getProductById(id) {
      if (!id) return null;
      return this.products.find(p => p.id === id && p.visible) || null;
    }

    getQuizQuestions() { return this.quizQuestions; }
    getPolicies() { return this.policies; }

    /**
     * Guided Mode Recommendation Engine
     * Strictly queries visible products (Show on website = Yes).
     * If no visible products or no matching answers, returns EMPTY array [].
     * Never recommends hidden or unrelated products to fill an empty result.
     */
    getQuizRecommendations(answers = {}) {
      const visible = this.getVisibleProducts();
      if (visible.length === 0) return [];

      if (!answers || Object.keys(answers).length === 0) {
        // Default top visible items if no answers provided yet
        return visible.slice(0, 3);
      }

      // Filter and score matching products
      const scored = [];
      visible.forEach(product => {
        let score = 0;
        let matchedAny = false;

        // Occasion match
        if (answers.occasion && product.occasions && product.occasions.length > 0) {
          const matchOcc = product.occasions.some(occ => 
            occ.toLowerCase().includes(answers.occasion.toLowerCase())
          );
          if (matchOcc) {
            score += 3;
            matchedAny = true;
          }
        }

        // Budget range match
        if (answers.budget && product.budgetRange) {
          if (product.budgetRange.toLowerCase().includes(answers.budget.toLowerCase()) ||
              answers.budget.toLowerCase().includes(product.budgetRange.toLowerCase())) {
            score += 3;
            matchedAny = true;
          }
        }

        // Style match
        if (answers.style && product.style) {
          if (product.style.toLowerCase().includes(answers.style.toLowerCase())) {
            score += 2;
            matchedAny = true;
          }
        }

        // Target guest match
        if (answers.guest && product.suitableFor) {
          if (product.suitableFor.toLowerCase().includes(answers.guest.toLowerCase())) {
            score += 1;
            matchedAny = true;
          }
        }

        // Only include product if it actually matched at least one quiz criterion
        if (matchedAny && score > 0) {
          scored.push({ product, score });
        }
      });

      // Sort by score descending
      scored.sort((a, b) => b.score - a.score);

      // Return matching products only (up to 3)
      return scored.slice(0, 3).map(item => item.product);
    }

    convertGoogleDriveUrl(url) {
      return convertGoogleDriveUrl(url);
    }

    /**
     * Connect to the Live Published Google Sheet
     * Fetches all 5 tabs in parallel and updates the store with Sheet data EXACTLY as supplied.
     */
    async fetchLiveSheet() {
      if (!GOOGLE_SHEET_CONFIG.enabled || typeof fetch === "undefined") {
        this.status.state = "ready";
        return;
      }

      this.status.state = "loading";
      this.status.error = null;

      try {
        console.log("[JVGS] Connecting to live Google Sheet...");

        const fetchTab = async (gid) => {
          const res = await fetch(GOOGLE_SHEET_CONFIG.baseUrl + gid);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const text = await res.text();
          return parseCSV(text);
        };

        const [brandRows, catRows, prodRows, quizRows, polRows] = await Promise.all([
          fetchTab(GOOGLE_SHEET_CONFIG.tabs.brand),
          fetchTab(GOOGLE_SHEET_CONFIG.tabs.categories),
          fetchTab(GOOGLE_SHEET_CONFIG.tabs.products),
          fetchTab(GOOGLE_SHEET_CONFIG.tabs.quiz),
          fetchTab(GOOGLE_SHEET_CONFIG.tabs.policies)
        ]);

        console.log("[JVGS] Live Google Sheet data downloaded successfully.");

        // Normalize live Brand (02_Brand)
        this.brand = normalizeBrand(brandRows);
        this.site.name = this.brand.name;
        this.site.tagline = this.brand.tagline;
        this.contact.whatsappNumber = this.brand.whatsappNumber;
        this.contact.whatsappRaw = this.brand.whatsappRaw;
        this.contact.email = this.brand.email;
        this.contact.businessHours = this.brand.businessHours;

        // Normalize live Categories (03_Categories)
        this.categories = normalizeCategories(catRows);

        // Normalize live Products (04_Products)
        this.products = normalizeProducts(prodRows, this.categories);

        // Normalize live Quiz Questions (05_QuizQuestions)
        this.quizQuestions = normalizeQuizQuestions(quizRows);

        // Normalize live Policies (06_Policies)
        this.policies = normalizePolicies(polRows);

        this.status.state = "ready";
        this.status.isLive = true;
        this.status.error = null;

        console.log(`[JVGS] Store ready. Products in sheet: ${this.products.length}, Visible products: ${this.getVisibleProducts().length}, Categories: ${this.categories.length}`);

        // Synchronize backwards-compatible window.JVGS_DATA
        if (typeof window !== "undefined") {
          window.JVGS_DATA = {
            site: this.site,
            brand: this.brand,
            contact: this.contact,
            categories: this.categories,
            products: this.products,
            quizQuestions: this.quizQuestions,
            policies: this.policies
          };

          // Notify page scripts to update their UI with live data
          window.dispatchEvent(new CustomEvent("jvgs:data-loaded", { 
            detail: { 
              source: "google-sheet", 
              isLive: true,
              visibleProductsCount: this.getVisibleProducts().length
            } 
          }));
        }

      } catch (err) {
        this.status.state = "error";
        this.status.isLive = false;
        this.status.error = err.message;
        console.warn("[JVGS] Error loading Google Sheet:", err.message);

        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("jvgs:data-error", { 
            detail: { error: err.message } 
          }));
        }
      }
    }
  }

  // Instantiate the single store
  const store = new JVGSDataStore();

  // Expose global store reference
  window.JVGS_DATA_STORE = store;
  window.JVGS_DATA = {
    site: store.site,
    brand: store.brand,
    contact: store.contact,
    categories: store.categories,
    products: store.products,
    quizQuestions: store.quizQuestions,
    policies: store.policies
  };

  // Automatically start live Google Sheet download
  if (typeof window !== "undefined") {
    store.fetchLiveSheet();
  }

})();
