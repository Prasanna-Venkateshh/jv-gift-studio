/**
 * ==============================================================================
 * JVGS RETURN GIFTS - CORE APPLICATION SCRIPT (app.js)
 * "Soft Celebration" Visual Redesign
 * ==============================================================================
 * 
 * Strict Architectural Guardrails:
 * - Vanilla JavaScript only. Zero external dependencies.
 * - Google Sheet is the Single Source of Truth.
 * - Shared product catalogue in data.js remains the sole source.
 * - No fake or demo data substituted when live data is empty.
 * - WhatsApp enquiry flow and pre-filled message generation preserved.
 * ==============================================================================
 */

(function () {
  "use strict";

  function getStore() {
    return window.JVGS_DATA_STORE || {
      status: { state: "loading", isLive: false, error: null },
      getBrand: () => ({ name: "Return Gift Store", tagline: "", isConfigured: false }),
      getContact: () => ({ whatsappNumber: "", whatsappRaw: "" }),
      getCategories: () => [],
      getVisibleProducts: () => [],
      getFeaturedProducts: () => [],
      getProductById: () => null,
      getQuizQuestions: () => [],
      getQuizRecommendations: () => [],
      getPolicies: () => ({ list: [] })
    };
  }

  /**
   * Determine the current page identifier from the body tag or filename.
   */
  function getCurrentPage() {
    if (document.body && document.body.dataset && document.body.dataset.page) {
      return document.body.dataset.page.toLowerCase();
    }
    const path = window.location.pathname.split("/").pop().toLowerCase() || "index.html";
    if (path.includes("browse")) return "browse";
    if (path.includes("guided")) return "guided";
    if (path.includes("results")) return "results";
    if (path.includes("product")) return "product";
    if (path.includes("bulk")) return "bulk-orders";
    if (path.includes("about")) return "about";
    if (path.includes("contact")) return "contact";
    if (path.includes("policies")) return "policies";
    return "home";
  }

  /**
   * General helper to generate a WhatsApp link.
   * If WhatsApp number is not configured in Google Sheet, handles gracefully without fake numbers.
   */
  function createWhatsAppLink(message) {
    const store = getStore();
    const contact = store.getContact() || {};
    const rawNum = contact.whatsappRaw;

    if (!rawNum) {
      return "javascript:alert('Store WhatsApp number has not been configured in the Google Sheet yet.');";
    }

    const text = encodeURIComponent(message || "Hello, I would like to enquire about return gifts.");
    return `https://wa.me/${rawNum}?text=${text}`;
  }

  /**
   * Generates a pre-filled WhatsApp enquiry link for a specific product.
   */
  function createProductWhatsAppLink(product, isSample) {
    const store = getStore();
    const contact = store.getContact() || {};
    const brand = store.getBrand() || {};
    const rawNum = contact.whatsappRaw;

    if (!rawNum) {
      return "javascript:alert('Store WhatsApp number has not been configured in the Google Sheet yet.');";
    }

    const storeName = brand.name || "Return Gift Store";

    let message = "";
    if (isSample) {
      message = [
        `Hello ${storeName},`,
        "",
        `I would like to request a single inspection sample for:`,
        `• Product: ${product.name}`,
        `• Code/ID: ${product.id}`,
        `• Price: ₹${product.price}`,
        "",
        `My Chennai Delivery Address:`,
        `[Enter your area / address in Chennai]`,
        "",
        `Please share sample dispatch details and payment mode.`
      ].join("\n");
    } else {
      message = [
        `Hello ${storeName},`,
        "",
        `I would like to enquire about this return gift:`,
        `• Product: ${product.name}`,
        `• Code/ID: ${product.id}`,
        `• Price: ₹${product.price} (Min. Order: ${product.minimumQuantity} units)`,
        "",
        `My Event Details:`,
        `• Required Quantity: [e.g. 50 pieces]`,
        `• Event Date: [e.g. 15th next month]`,
        `• Delivery Area in Chennai: [e.g. Anna Nagar / T. Nagar / Tambaram]`,
        `• Customization Details (Name stickers/packaging): [Yes / No]`,
        "",
        `Please let me know stock availability and final wholesale quotation.`
      ].join("\n");
    }

    return `https://wa.me/${rawNum}?text=${encodeURIComponent(message)}`;
  }

  /**
   * Generates HTML for product card image with graceful fallback (no broken image UI)
   */
  function renderCardImageHTML(product) {
    const primaryImg = product.image1 || product.imageUrl || "";

    if (primaryImg.trim() !== "") {
      return `
        <div class="product-img-box">
          <img 
            src="${primaryImg}" 
            alt="${product.name}" 
            loading="lazy"
            onerror="this.style.display='none'; if(this.nextElementSibling){ this.nextElementSibling.style.display='flex'; }"
          >
          <div class="product-img-fallback" style="display:none;">
            <span class="fallback-icon">🎁</span>
            <span class="placeholder-fallback-badge">📷 Image coming soon</span>
          </div>
        </div>
      `;
    }

    return `
      <div class="product-img-box">
        <div class="product-img-fallback">
          <span class="fallback-icon">🎁</span>
          <span class="placeholder-fallback-badge">📷 Image coming soon</span>
        </div>
      </div>
    `;
  }

  /**
   * Generates clean HTML for a single product card in Soft Celebration style
   */
  function renderProductCardHTML(product) {
    const waLink = createProductWhatsAppLink(product, false);
    const detailLink = `product.html?id=${encodeURIComponent(product.id)}`;
    const categoryName = product.categoryName || product.category;

    return `
      <article class="product-card" data-product-id="${product.id}" data-category="${product.category}">
        ${renderCardImageHTML(product)}
        <div class="product-body">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:var(--space-2);">
            <span class="badge">${categoryName}</span>
            <span style="font-size:0.72rem; color:var(--color-muted-text); font-weight:600;">${product.id}</span>
          </div>

          <h3 class="product-title">
            <a href="${detailLink}">${product.name}</a>
          </h3>

          <p class="product-price">
            ₹${product.price} <span style="font-size:0.78rem; font-weight:normal; color:var(--color-muted-text);">/ piece</span>
          </p>
          
          <div class="product-meta-row">
            <span>📦 Min: <strong>${product.minimumQuantity} pcs</strong></span>
            <span>&bull;</span>
            <span>🚚 ${product.deliveryTime}</span>
          </div>

          <p style="font-size: var(--font-size-xs); color: var(--color-muted-text); margin: var(--space-2) 0 var(--space-4); line-height: 1.45; flex-grow: 1;">
            ${product.shortDescription || product.description || ""}
          </p>

          <div style="margin-top: auto; display: flex; flex-direction: column; gap: var(--space-2);">
            <a href="${waLink}" class="btn btn-whatsapp btn-sm" aria-label="Enquire about ${product.name} on WhatsApp">
              💬 Enquire on WhatsApp
            </a>
            <a href="${detailLink}" class="btn btn-secondary btn-sm">
              View Details &rarr;
            </a>
          </div>
          <p class="wa-reassurance-note">
            We’ll confirm availability, final pricing, delivery charges, and customization details on WhatsApp.
          </p>
        </div>
      </article>
    `;
  }

  /**
   * Shared Header (Soft Celebration Style)
   */
  function renderHeader() {
    const header = document.getElementById("site-header");
    if (!header) return;

    const store = getStore();
    const brand = store.getBrand() || {};
    const currentPage = getCurrentPage();
    const state = store.status ? store.status.state : "ready";

    let syncBadgeHtml = "";
    if (state === "loading") {
      syncBadgeHtml = `<span style="background:#FAF4E8; color:#8C621C; border-radius:var(--radius-sm); padding:2px 8px; font-size:0.72rem; font-weight:600; border:1px solid var(--color-gold-light);">↻ Connecting to Google Sheet...</span>`;
    } else if (state === "ready") {
      syncBadgeHtml = `<span style="background:#EBF4F0; color:var(--color-primary); border-radius:var(--radius-sm); padding:2px 8px; font-size:0.72rem; font-weight:600; border:1px solid #C4DFD7;">🟢 Live Sheet Connected</span>`;
    } else if (state === "error") {
      syncBadgeHtml = `<span style="background:#FCE8E6; color:var(--color-error); border-radius:var(--radius-sm); padding:2px 8px; font-size:0.72rem; font-weight:500;">⚠️ Offline</span>`;
    }

    const brandTitle = brand.name || "Return Gift Store";
    const brandTagline = brand.tagline ? `<span class="brand-subtitle">${brand.tagline}</span>` : "";

    header.innerHTML = `
      <div class="top-notice-bar">
        <span>📍 <strong>Serving Chennai & nearby areas</strong> | 💬 Direct WhatsApp Enquiries & Samples</span>
        ${syncBadgeHtml}
      </div>
      <div class="container">
        <div class="header-inner">
          <a href="index.html" class="brand-link-wrapper" aria-label="${brandTitle} - Home">
            <img src="assets/logo.jpg" alt="${brandTitle} Logo" class="brand-logo-img" onerror="this.style.display='none';">
            <div class="brand-block">
              <span class="brand-title">${brandTitle}</span>
              ${brandTagline}
            </div>
          </a>

          <button id="nav-toggle" class="nav-toggle" aria-expanded="false" aria-controls="nav-menu" aria-label="Toggle navigation menu">
            <span class="nav-toggle-icon"><span></span></span>
            <span>Menu</span>
          </button>

          <nav id="nav-menu" class="nav-menu" aria-label="Main Navigation">
            <li class="nav-item">
              <a href="index.html" class="${currentPage === "home" ? "active" : ""}">Home</a>
            </li>
            <li class="nav-item">
              <a href="browse.html" class="${currentPage === "browse" ? "active" : ""}">Browse Gifts</a>
            </li>
            <li class="nav-item">
              <a href="guided.html" class="${currentPage === "guided" || currentPage === "results" ? "active" : ""}">✨ Find a Gift (Quiz)</a>
            </li>
            <li class="nav-item">
              <a href="bulk-orders.html" class="${currentPage === "bulk-orders" ? "active" : ""}">Bulk Orders</a>
            </li>
            <li class="nav-item">
              <a href="about.html" class="${currentPage === "about" ? "active" : ""}">About</a>
            </li>
            <li class="nav-item">
              <a href="contact.html" class="${currentPage === "contact" ? "active" : ""}">Contact</a>
            </li>
          </nav>
        </div>
      </div>
    `;

    initMobileNav();
  }

  function initMobileNav() {
    const toggleBtn = document.getElementById("nav-toggle");
    const navMenu = document.getElementById("nav-menu");
    if (!toggleBtn || !navMenu) return;

    toggleBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      const isExpanded = toggleBtn.getAttribute("aria-expanded") === "true";
      toggleBtn.setAttribute("aria-expanded", !isExpanded);
      navMenu.classList.toggle("is-active");
    });

    document.addEventListener("click", function (e) {
      if (!navMenu.contains(e.target) && !toggleBtn.contains(e.target)) {
        navMenu.classList.remove("is-active");
        toggleBtn.setAttribute("aria-expanded", "false");
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && navMenu.classList.contains("is-active")) {
        navMenu.classList.remove("is-active");
        toggleBtn.setAttribute("aria-expanded", "false");
        toggleBtn.focus();
      }
    });
  }

  /**
   * Shared Footer
   */
  function renderFooter() {
    const footer = document.getElementById("site-footer");
    if (!footer) return;

    const store = getStore();
    const brand = store.getBrand() || {};
    const contact = store.getContact() || {};
    const waLink = createWhatsAppLink("Hello, I would like to enquire about return gifts.");
    const isLive = store.status && store.status.isLive;

    const brandName = brand.name || "Return Gift Store";
    const brandDesc = brand.shortDescription || "Quality return gifts for weddings, ceremonies, and family celebrations in Chennai.";
    const waDisplay = contact.whatsappNumber ? contact.whatsappNumber : "Details updating in Sheet";

    footer.innerHTML = `
      <div class="container">
        <div class="footer-grid">
          <div class="footer-col">
            <div style="display:flex; align-items:center; gap:var(--space-3); margin-bottom:var(--space-3);">
              <img src="assets/logo.jpg" alt="${brandName} Logo" class="brand-logo-img" style="width:40px; height:40px;" onerror="this.style.display='none';">
              <h3 style="color:var(--color-primary); margin:0;">${brandName}</h3>
            </div>
            <p style="margin-bottom: 0.75rem; font-size:var(--font-size-xs); line-height:1.6;">${brandDesc}</p>
            <p style="font-size:var(--font-size-xs);"><strong>Serving:</strong> ${brand.cityServiceArea || "Chennai and nearby areas"}</p>
            ${isLive ? `<p style="margin-top:0.5rem; font-size:0.75rem; color:var(--color-whatsapp); font-weight:600;">🟢 Live Google Sheet Connected</p>` : ""}
          </div>

          <div class="footer-col">
            <h3>Explore Gifts</h3>
            <ul class="footer-links">
              <li><a href="browse.html">Browse All Gifts</a></li>
              <li><a href="guided.html">Gift Finder Quiz (Guided Mode)</a></li>
              <li><a href="bulk-orders.html">Bulk Event Orders</a></li>
              <li><a href="about.html">About Our Store</a></li>
              <li><a href="contact.html">Contact Us</a></li>
            </ul>
          </div>

          <div class="footer-col">
            <h3>Ordering & Policies</h3>
            <ul class="footer-links">
              <li><a href="policies.html">Ordering Policies</a></li>
              <li><a href="policies.html">Chennai Delivery Timelines</a></li>
              <li><a href="policies.html">Minimum Order Quantities</a></li>
              <li><a href="policies.html">Replacements & Packaging</a></li>
            </ul>
          </div>

          <div class="footer-col">
            <h3>Order on WhatsApp</h3>
            <p style="margin-bottom: 0.75rem; font-size:var(--font-size-xs);">Chat directly with our Chennai team for quotes and customization:</p>
            <p style="margin-bottom: 0.75rem;">
              <a href="${waLink}" class="btn btn-whatsapp btn-sm" style="display:inline-flex;">
                💬 Chat: ${waDisplay}
              </a>
            </p>
            <p class="wa-reassurance-note">
              We’ll confirm availability, final pricing, delivery charges, and customization details on WhatsApp.
            </p>
            <p style="font-size: 0.75rem; color: var(--color-muted-text); margin-top:0.4rem;">
              ${brand.businessHours || "Response hours updating"}
            </p>
          </div>
        </div>

        <div class="footer-bottom">
          <p>© ${new Date().getFullYear()} ${brandName}. All rights reserved. Driven by Google Sheets.</p>
        </div>
      </div>
    `;
  }

  /**
   * Floating Mode Switcher (Labels: "Find a gift" in Browse, "Browse gifts" in Guided)
   */
  function renderFloatingModeSwitcher() {
    let switcher = document.getElementById("floating-mode-switcher");
    if (switcher) return;

    const currentPage = getCurrentPage();
    const isGuided = currentPage === "guided" || currentPage === "results";

    switcher = document.createElement("div");
    switcher.id = "floating-mode-switcher";
    switcher.className = "floating-mode-switcher";
    switcher.setAttribute("role", "region");
    switcher.setAttribute("aria-label", "Website Shopping Mode Switcher");
    switcher.setAttribute("tabindex", "0");

    if (isGuided) {
      switcher.innerHTML = `
        <span class="mode-switcher-indicator" title="Guided Mode active"></span>
        <a href="browse.html" class="mode-switcher-btn" title="Switch to manual Browse mode">📋 Browse gifts &rarr;</a>
      `;
    } else {
      switcher.innerHTML = `
        <span class="mode-switcher-indicator" title="Browse Mode active"></span>
        <a href="guided.html" class="mode-switcher-btn" title="Switch to Guided Gift Finder">✨ Find a gift &rarr;</a>
      `;
    }

    document.body.appendChild(switcher);
    makeDraggable(switcher);
  }

  function makeDraggable(element) {
    let isDragging = false;
    let startX = 0, startY = 0;
    let initialLeft = 0, initialTop = 0;
    let hasMoved = false;

    function onPointerDown(e) {
      if (e.target.tagName.toLowerCase() === "a") return;

      isDragging = true;
      hasMoved = false;
      const rect = element.getBoundingClientRect();
      element.style.right = "auto";
      element.style.bottom = "auto";
      element.style.left = rect.left + "px";
      element.style.top = rect.top + "px";

      startX = e.clientX || (e.touches && e.touches[0].clientX);
      startY = e.clientY || (e.touches && e.touches[0].clientY);
      initialLeft = rect.left;
      initialTop = rect.top;

      document.addEventListener("pointermove", onPointerMove);
      document.addEventListener("pointerup", onPointerUp);
    }

    function onPointerMove(e) {
      if (!isDragging) return;
      const currentX = e.clientX || (e.touches && e.touches[0].clientX);
      const currentY = e.clientY || (e.touches && e.touches[0].clientY);
      const deltaX = currentX - startX;
      const deltaY = currentY - startY;

      if (Math.abs(deltaX) > 4 || Math.abs(deltaY) > 4) {
        hasMoved = true;
      }

      const newLeft = Math.max(10, Math.min(window.innerWidth - element.offsetWidth - 10, initialLeft + deltaX));
      const newTop = Math.max(10, Math.min(window.innerHeight - element.offsetHeight - 10, initialTop + deltaY));

      element.style.left = newLeft + "px";
      element.style.top = newTop + "px";
    }

    function onPointerUp() {
      isDragging = false;
      document.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerup", onPointerUp);
    }

    element.addEventListener("pointerdown", onPointerDown);
  }

  /**
   * ============================================================================
   * HOME PAGE: FEATURED PRODUCTS & CATEGORY TILES
   * ============================================================================
   */
  function initHomePage() {
    if (getCurrentPage() !== "home") return;

    const featuredContainer = document.getElementById("featured-products-container");
    const categoriesContainer = document.getElementById("home-categories-container");

    const store = getStore();
    const state = store.status ? store.status.state : "ready";

    // 1. Render Occasion Categories
    if (categoriesContainer) {
      const categories = store.getCategories();
      if (categories.length > 0) {
        categoriesContainer.innerHTML = categories.map(cat => `
          <a href="browse.html?category=${encodeURIComponent(cat.id)}" class="category-tile">
            <span class="badge" style="align-self:center; margin-bottom:var(--space-2);">${cat.badge || "Collection"}</span>
            <h3 style="font-size:var(--font-size-base); color:var(--color-text); margin-bottom:0.25rem;">${cat.name}</h3>
            <p style="font-size:var(--font-size-xs); color:var(--color-muted-text); line-height:1.45; margin-bottom:var(--space-3); flex-grow:1;">
              ${cat.description || "Thoughtful gift options suited for this celebration."}
            </p>
            <span style="font-size:0.8rem; font-weight:700; color:var(--color-primary);">Explore Gifts &rarr;</span>
          </a>
        `).join("");
      } else {
        categoriesContainer.innerHTML = `
          <div class="empty-state" style="grid-column:1/-1; padding:var(--space-6);">
            <p style="color:var(--color-muted-text);">Categories updating from Google Sheet.</p>
          </div>
        `;
      }
    }

    // 2. Render Featured Return Gifts
    if (featuredContainer) {
      if (state === "loading") {
        featuredContainer.innerHTML = `
          <div class="data-loading-box" style="grid-column: 1 / -1;">
            <div class="loading-spinner"></div>
            <p>Connecting to Google Sheet...</p>
          </div>
        `;
        return;
      }

      if (state === "error") {
        featuredContainer.innerHTML = `
          <div class="empty-state" style="grid-column: 1 / -1; padding: var(--space-6);">
            <div class="empty-state-icon">⚠️</div>
            <p style="color:var(--color-muted-text);">Featured gifts temporarily offline. Please check back shortly.</p>
          </div>
        `;
        return;
      }

      const featured = store.getFeaturedProducts();
      if (featured.length === 0) {
        featuredContainer.innerHTML = `
          <div class="empty-state" style="grid-column: 1 / -1; padding: var(--space-8);">
            <div class="empty-state-icon">🎁</div>
            <h3 style="margin-bottom:var(--space-2);">Featured Collections Arriving Soon</h3>
            <p style="color:var(--color-muted-text); max-width:500px; margin:0 auto var(--space-4);">
              Our featured return gifts are currently being curated in our central Google Sheet.
            </p>
            <a href="browse.html" class="btn btn-secondary btn-sm">Explore Full Catalogue &rarr;</a>
          </div>
        `;
        return;
      }

      featuredContainer.innerHTML = featured.slice(0, 6).map(renderProductCardHTML).join("");
    }
  }

  /**
   * ============================================================================
   * BROWSE MODE: CATEGORY FILTERING, SEARCH & GRID
   * ============================================================================
   */
  function initBrowsePage() {
    if (getCurrentPage() !== "browse") return;

    const filterContainer = document.getElementById("category-filter-container");
    const gridContainer = document.getElementById("product-grid-container");
    const countDisplay = document.getElementById("product-count-display");
    const emptyStateContainer = document.getElementById("empty-state-container");
    const searchInput = document.getElementById("catalogue-search-input");

    if (!filterContainer || !gridContainer) return;

    const store = getStore();
    const state = store.status ? store.status.state : "ready";

    // State A: Loading
    if (state === "loading") {
      if (countDisplay) countDisplay.textContent = "Connecting to Google Sheet...";
      filterContainer.innerHTML = `<span style="font-size:0.85rem; color:var(--color-muted-text);">Loading categories...</span>`;
      gridContainer.style.display = "grid";
      gridContainer.innerHTML = `
        <div class="data-loading-box" style="grid-column: 1 / -1;">
          <div class="loading-spinner"></div>
          <p>Downloading gift catalogue...</p>
        </div>
      `;
      if (emptyStateContainer) emptyStateContainer.style.display = "none";
      return;
    }

    // State D: Error
    if (state === "error") {
      if (countDisplay) countDisplay.textContent = "Catalogue temporarily offline";
      filterContainer.innerHTML = "";
      gridContainer.style.display = "none";
      if (emptyStateContainer) {
        emptyStateContainer.style.display = "block";
        emptyStateContainer.innerHTML = `
          <div class="empty-state-icon">⚠️</div>
          <h3>Unable to Load Catalogue</h3>
          <p>We are having trouble connecting to the live inventory. Please check your internet connection or try reloading.</p>
          <button type="button" class="btn btn-primary" onclick="window.location.reload();">Reload Page</button>
        `;
      }
      return;
    }

    // State B & C: Ready
    const visibleProducts = store.getVisibleProducts();
    const categories = store.getCategories();

    // Check if entire catalogue is empty (State C)
    if (visibleProducts.length === 0) {
      if (countDisplay) countDisplay.textContent = "Showing 0 return gifts";
      
      if (categories.length > 0) {
        filterContainer.innerHTML = "";
        const allBtn = document.createElement("button");
        allBtn.className = "filter-btn is-active";
        allBtn.setAttribute("type", "button");
        allBtn.innerHTML = `✓ All Gifts <span class="filter-count">0</span>`;
        filterContainer.appendChild(allBtn);

        categories.forEach(cat => {
          const btn = document.createElement("button");
          btn.className = "filter-btn";
          btn.setAttribute("type", "button");
          btn.innerHTML = `${cat.name} <span class="filter-count">0</span>`;
          filterContainer.appendChild(btn);
        });
      } else {
        filterContainer.innerHTML = "";
      }

      gridContainer.style.display = "none";
      if (emptyStateContainer) {
        emptyStateContainer.style.display = "block";
        emptyStateContainer.innerHTML = `
          <div class="empty-state-icon">🎁</div>
          <h3>Gift Catalogue Being Updated</h3>
          <p>Our return-gift collection is currently being prepared in our central Google Sheet. Please check back shortly, or reach out to us directly on WhatsApp for enquiries.</p>
          <div style="display:flex; justify-content:center; gap:var(--space-3); margin-top:var(--space-3);">
            <a href="${createWhatsAppLink('Hello, I would like to enquire about return gifts.')}" class="btn btn-whatsapp">
              💬 Enquire on WhatsApp
            </a>
          </div>
          <p class="wa-reassurance-note" style="margin-top:var(--space-3);">
            We’ll confirm availability, final pricing, delivery charges, and customization details on WhatsApp.
          </p>
        `;
      }
      return;
    }

    // Products exist! Render filters and grid
    const urlParams = new URLSearchParams(window.location.search);
    let selectedCategory = urlParams.get("category") || "all";
    const categoryExists = selectedCategory === "all" || categories.some(c => c.id === selectedCategory);
    if (!categoryExists) selectedCategory = "all";

    let searchKeyword = "";

    function renderFilters() {
      filterContainer.innerHTML = "";

      const allBtn = document.createElement("button");
      const isAllActive = selectedCategory === "all";
      allBtn.className = `filter-btn ${isAllActive ? "is-active" : ""}`;
      allBtn.setAttribute("type", "button");
      allBtn.setAttribute("data-category", "all");
      allBtn.setAttribute("aria-pressed", isAllActive ? "true" : "false");
      allBtn.innerHTML = `${isAllActive ? "✓ " : ""}All Gifts <span class="filter-count">${visibleProducts.length}</span>`;
      allBtn.addEventListener("click", () => applyFilters("all", searchKeyword));
      filterContainer.appendChild(allBtn);

      categories.forEach(cat => {
        const count = visibleProducts.filter(p => p.category === cat.id).length;
        const isActive = selectedCategory === cat.id;
        const btn = document.createElement("button");
        btn.className = `filter-btn ${isActive ? "is-active" : ""}`;
        btn.setAttribute("type", "button");
        btn.setAttribute("data-category", cat.id);
        btn.setAttribute("aria-pressed", isActive ? "true" : "false");
        btn.innerHTML = `${isActive ? "✓ " : ""}${cat.name} <span class="filter-count">${count}</span>`;
        btn.addEventListener("click", () => applyFilters(cat.id, searchKeyword));
        filterContainer.appendChild(btn);
      });
    }

    function applyFilters(categoryId, keyword) {
      selectedCategory = categoryId;
      searchKeyword = (keyword || "").trim().toLowerCase();

      if (window.history && window.history.replaceState) {
        const newUrl = categoryId === "all" 
          ? window.location.pathname 
          : `${window.location.pathname}?category=${encodeURIComponent(categoryId)}`;
        window.history.replaceState(null, "", newUrl);
      }

      // Update button active states and non-colour checkmark
      const buttons = filterContainer.querySelectorAll(".filter-btn");
      buttons.forEach(btn => {
        const cat = btn.getAttribute("data-category");
        const isActive = cat === categoryId;
        btn.classList.toggle("is-active", isActive);
        btn.setAttribute("aria-pressed", isActive ? "true" : "false");
        const countSpan = btn.querySelector(".filter-count");
        const countText = countSpan ? countSpan.outerHTML : "";
        const label = cat === "all" ? "All Gifts" : (categories.find(c => c.id === cat) || {}).name || cat;
        btn.innerHTML = `${isActive ? "✓ " : ""}${label} ${countText}`;
      });

      // Filter products by category AND search keyword
      let filtered = visibleProducts;
      if (categoryId !== "all") {
        filtered = filtered.filter(p => p.category === categoryId);
      }
      if (searchKeyword) {
        filtered = filtered.filter(p => 
          (p.name && p.name.toLowerCase().includes(searchKeyword)) ||
          (p.id && p.id.toLowerCase().includes(searchKeyword)) ||
          (p.description && p.description.toLowerCase().includes(searchKeyword)) ||
          (p.style && p.style.toLowerCase().includes(searchKeyword)) ||
          (p.occasions && p.occasions.some(occ => occ.toLowerCase().includes(searchKeyword)))
        );
      }

      if (countDisplay) {
        if (categoryId === "all" && !searchKeyword) {
          countDisplay.textContent = `Showing all ${filtered.length} return gifts`;
        } else if (searchKeyword) {
          countDisplay.textContent = `Showing ${filtered.length} gifts matching "${searchKeyword}"`;
        } else {
          const currentCatObj = categories.find(c => c.id === categoryId);
          const catTitle = currentCatObj ? currentCatObj.name : categoryId;
          countDisplay.textContent = `Showing ${filtered.length} gifts in "${catTitle}"`;
        }
      }

      if (filtered.length === 0) {
        gridContainer.style.display = "none";
        if (emptyStateContainer) {
          emptyStateContainer.style.display = "block";
          const resetBtn = document.getElementById("reset-filter-btn");
          if (resetBtn) {
            resetBtn.onclick = () => {
              if (searchInput) searchInput.value = "";
              applyFilters("all", "");
            };
          }
        }
      } else {
        if (emptyStateContainer) emptyStateContainer.style.display = "none";
        gridContainer.style.display = "grid";
        gridContainer.innerHTML = filtered.map(renderProductCardHTML).join("");
      }
    }

    if (searchInput) {
      searchInput.addEventListener("input", function (e) {
        applyFilters(selectedCategory, e.target.value);
      });
    }

    renderFilters();
    applyFilters(selectedCategory, "");
  }

  /**
   * ============================================================================
   * GUIDED MODE: ONE QUESTION PER SCREEN QUIZ ENGINE
   * ============================================================================
   */
  function initGuidedPage() {
    if (getCurrentPage() !== "guided") return;

    const quizContainer = document.getElementById("quiz-container");
    if (!quizContainer) return;

    const store = getStore();
    const state = store.status ? store.status.state : "ready";

    if (state === "loading") {
      quizContainer.innerHTML = `
        <div class="data-loading-box">
          <div class="loading-spinner"></div>
          <p>Connecting to Gift Finder questions...</p>
        </div>
      `;
      return;
    }

    if (state === "error") {
      quizContainer.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">⚠️</div>
          <h3>Quiz Temporarily Unavailable</h3>
          <p>We are having trouble loading the questionnaire. You can explore gifts directly through Browse Mode.</p>
          <a href="browse.html" class="btn btn-primary">Browse All Gifts &rarr;</a>
        </div>
      `;
      return;
    }

    const questions = store.getQuizQuestions();

    if (questions.length === 0) {
      quizContainer.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">🎁</div>
          <h3>Gift Finder Quiz Being Updated</h3>
          <p>Our interactive questionnaire is currently being finalized. In the meantime, browse our complete return gift catalogue.</p>
          <a href="browse.html" class="btn btn-primary">Browse Gifts Catalogue &rarr;</a>
        </div>
      `;
      return;
    }

    // Check if reset action was requested via query param
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get("action") === "reset") {
      try { sessionStorage.removeItem("jvgs_quiz_answers"); } catch (e) {}
    }

    // Load saved answers from session
    let savedAnswers = {};
    try {
      const stored = sessionStorage.getItem("jvgs_quiz_answers");
      if (stored) savedAnswers = JSON.parse(stored);
    } catch (e) {}

    let currentStep = 0; // 0-indexed question step

    function renderCurrentQuestion() {
      const totalSteps = questions.length;
      const q = questions[currentStep];
      const progressPercent = Math.round(((currentStep + 1) / totalSteps) * 100);

      // Question key for matching: maps question detail or index
      const questionKey = q.options[0] ? q.options[0].matchDetail : `q_${q.number}`;
      const selectedVal = savedAnswers[questionKey] || "";

      quizContainer.innerHTML = `
        <div class="quiz-progress-bar-container">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:var(--space-2);">
            <span class="badge badge-gold">Question ${currentStep + 1} of ${totalSteps}</span>
            <span style="font-size:0.78rem; font-weight:700; color:var(--color-primary);">${progressPercent}% Completed</span>
          </div>
          <div class="quiz-progress-track">
            <div class="quiz-progress-fill" style="width: ${progressPercent}%;"></div>
          </div>
        </div>

        <div class="quiz-question-card">
          <h2 style="font-size: var(--font-size-xl); color: var(--color-text); margin-bottom: 0.35rem; line-height: 1.3;">
            ${q.question}
          </h2>
          <p style="font-size: var(--font-size-sm); color: var(--color-muted-text); margin-bottom: var(--space-4);">
            Select one option to help us narrow down matching gifts.
          </p>

          <div class="quiz-option-grid" role="radiogroup" aria-label="${q.question}">
            ${q.options.map((opt, idx) => {
              const isSelected = selectedVal === opt.matchValue || selectedVal === opt.label;
              return `
                <button 
                  type="button" 
                  class="quiz-option-card ${isSelected ? 'is-selected' : ''}" 
                  data-match-key="${opt.matchDetail || questionKey}" 
                  data-match-val="${opt.matchValue}"
                  data-label="${opt.label}"
                  role="radio"
                  aria-checked="${isSelected ? 'true' : 'false'}"
                >
                  <span>${opt.label}</span>
                  <span class="quiz-check-indicator" aria-hidden="true">${isSelected ? '✓' : ''}</span>
                </button>
              `;
            }).join("")}
          </div>

          <div class="quiz-controls-row">
            <div>
              ${currentStep > 0 ? `
                <button id="quiz-back-btn" type="button" class="btn btn-secondary btn-sm">
                  &larr; Previous Question
                </button>
              ` : `
                <a href="browse.html" class="btn btn-secondary btn-sm">
                  &larr; Exit to Browse
                </a>
              `}
            </div>

            <div style="display:flex; gap:var(--space-2);">
              <button id="quiz-reset-btn" type="button" class="btn btn-outline btn-sm">
                ↺ Reset
              </button>
              <button id="quiz-next-btn" type="button" class="btn btn-primary btn-sm">
                ${currentStep === totalSteps - 1 ? '✨ View Shortlist &rarr;' : 'Next Question &rarr;'}
              </button>
            </div>
          </div>
        </div>
      `;

      // Attach option selection events
      const optionButtons = quizContainer.querySelectorAll(".quiz-option-card");
      optionButtons.forEach(btn => {
        btn.addEventListener("click", function () {
          const key = btn.getAttribute("data-match-key");
          const val = btn.getAttribute("data-match-val");
          const label = btn.getAttribute("data-label");

          savedAnswers[key] = val || label;
          try { sessionStorage.setItem("jvgs_quiz_answers", JSON.stringify(savedAnswers)); } catch (e) {}

          // Update UI selected state with non-colour indicator
          optionButtons.forEach(b => {
            b.classList.remove("is-selected");
            b.setAttribute("aria-checked", "false");
            const ind = b.querySelector(".quiz-check-indicator");
            if (ind) ind.textContent = "";
          });
          btn.classList.add("is-selected");
          btn.setAttribute("aria-checked", "true");
          const checkInd = btn.querySelector(".quiz-check-indicator");
          if (checkInd) checkInd.textContent = "✓";
        });
      });

      // Back button
      const backBtn = document.getElementById("quiz-back-btn");
      if (backBtn) {
        backBtn.addEventListener("click", function () {
          if (currentStep > 0) {
            currentStep--;
            renderCurrentQuestion();
          }
        });
      }

      // Reset button
      const resetBtn = document.getElementById("quiz-reset-btn");
      if (resetBtn) {
        resetBtn.addEventListener("click", function () {
          savedAnswers = {};
          try { sessionStorage.removeItem("jvgs_quiz_answers"); } catch (e) {}
          currentStep = 0;
          renderCurrentQuestion();
        });
      }

      // Next button
      const nextBtn = document.getElementById("quiz-next-btn");
      if (nextBtn) {
        nextBtn.addEventListener("click", function () {
          if (currentStep < totalSteps - 1) {
            currentStep++;
            renderCurrentQuestion();
          } else {
            // Completed! Redirect to results page
            window.location.href = "results.html";
          }
        });
      }
    }

    renderCurrentQuestion();
  }

  /**
   * ============================================================================
   * GUIDED RESULTS: SHORTLIST DISPLAY & EXPLANATION
   * ============================================================================
   */
  function initResultsPage() {
    if (getCurrentPage() !== "results") return;

    const shortlistContainer = document.getElementById("shortlist-grid-container");
    const chipsContainer = document.getElementById("quiz-summary-chips");
    const waSendBtn = document.getElementById("results-wa-send-btn");
    if (!shortlistContainer) return;

    const store = getStore();
    const state = store.status ? store.status.state : "ready";

    // State A: Loading
    if (state === "loading") {
      shortlistContainer.innerHTML = `
        <div class="data-loading-box" style="grid-column: 1 / -1;">
          <div class="loading-spinner"></div>
          <p>Connecting to recommendations...</p>
        </div>
      `;
      return;
    }

    // State D: Error
    if (state === "error") {
      shortlistContainer.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <div class="empty-state-icon">⚠️</div>
          <h3>Unable to Load Recommendations</h3>
          <p>We are having trouble connecting to the gift inventory right now. Please try again or browse gifts directly.</p>
          <a href="browse.html" class="btn btn-primary" style="margin-top:var(--space-3);">Browse All Gifts</a>
        </div>
      `;
      return;
    }

    // Retrieve user quiz answers
    let userAnswers = {};
    try {
      const stored = sessionStorage.getItem("jvgs_quiz_answers");
      if (stored) userAnswers = JSON.parse(stored);
    } catch (e) {}

    // Render Answer Chips in the header
    if (chipsContainer) {
      const answerEntries = Object.entries(userAnswers);
      if (answerEntries.length > 0) {
        chipsContainer.innerHTML = answerEntries.map(([key, val]) => `
          <span class="answer-chip">
            <span style="color:var(--color-primary); font-weight:700;">✓</span>
            <span>${val}</span>
          </span>
        `).join("");
      } else {
        chipsContainer.innerHTML = `
          <span class="answer-chip" style="color:var(--color-muted-text);">
            General Recommendations
          </span>
        `;
      }
    }

    // Query recommendations from the central product catalogue
    const recommendations = store.getQuizRecommendations(userAnswers);

    if (recommendations.length === 0) {
      shortlistContainer.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1; padding: var(--space-8);">
          <div class="empty-state-icon">🔍</div>
          <h3>No Matching Gifts Found</h3>
          <p>We could not find any available return gifts matching your exact answers. Our Chennai team can help source custom gifts tailored to your celebration.</p>
          <div style="display: flex; justify-content: center; gap: var(--space-3); flex-wrap: wrap; margin-top: var(--space-4);">
            <a href="guided.html" class="btn btn-secondary btn-sm">✏️ Change Quiz Answers</a>
            <a href="browse.html" class="btn btn-outline btn-sm">📋 Browse All Gifts</a>
            <a href="${createWhatsAppLink('Guided Consultation Request')}" class="btn btn-whatsapp btn-sm">💬 Consult on WhatsApp</a>
          </div>
          <p class="wa-reassurance-note" style="margin-top:var(--space-3);">
            We’ll confirm availability, final pricing, delivery charges, and customization details on WhatsApp.
          </p>
        </div>
      `;
      return;
    }

    // Update WhatsApp Send Shortlist button with product names
    if (waSendBtn) {
      const prodListText = recommendations.map(p => `• ${p.name} (Code: ${p.id}, ₹${p.price})`).join("\n");
      const waMsg = [
        "Hello, I took the Gift Finder Quiz on your website and would like to enquire about these recommended gifts for my event:",
        "",
        prodListText,
        "",
        "My Event Details:",
        "• Expected Quantity: [e.g. 50 units]",
        "• Event Date: [e.g. Next month]",
        "• Delivery Location in Chennai: [e.g. T. Nagar]",
        "",
        "Please confirm availability and share sample details."
      ].join("\n");

      waSendBtn.href = createWhatsAppLink(waMsg);
    }

    // Render recommendation cards with reason badge
    shortlistContainer.innerHTML = recommendations.map((product, idx) => {
      const cardHtml = renderProductCardHTML(product);
      const reasonBadge = `
        <div class="shortlist-reason-badge">
          ⭐ Match #${idx + 1}: Fits your budget & event preferences
        </div>
      `;
      return cardHtml.replace(
        '<div class="product-body">',
        `<div class="product-body">${reasonBadge}`
      );
    }).join("");
  }

  /**
   * ============================================================================
   * PRODUCT DETAIL PAGE
   * ============================================================================
   */
  function initProductDetailPage() {
    if (getCurrentPage() !== "product") return;

    const detailContainer = document.getElementById("product-detail-container");
    if (!detailContainer) return;

    const store = getStore();
    const brand = store.getBrand() || {};
    const state = store.status ? store.status.state : "ready";

    if (state === "loading") {
      detailContainer.innerHTML = `
        <div class="data-loading-box">
          <div class="loading-spinner"></div>
          <p>Loading gift details...</p>
        </div>
      `;
      return;
    }

    const urlParams = new URLSearchParams(window.location.search);
    const productId = urlParams.get("id");

    const product = store.getProductById(productId);

    // If product is not found or is marked Show on website = No
    if (!product) {
      detailContainer.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">🔍</div>
          <h2>Product Not Available</h2>
          <p>This return gift is currently unpublished or not available for public view.</p>
          <a href="browse.html" class="btn btn-primary" style="margin-top:var(--space-3);">&larr; Return to Browse All Gifts</a>
        </div>
      `;
      return;
    }

    document.title = `${product.name} | ${brand.name || "Return Gift Store"}`;

    const waOrderLink = createProductWhatsAppLink(product, false);
    const waSampleLink = createProductWhatsAppLink(product, true);
    const occasionsHtml = (product.occasions || [])
      .map(occ => `<span class="badge" style="margin-right:4px;">${occ}</span>`)
      .join("");

    const validImages = [product.image1, product.image2, product.image3].filter(img => img && img.trim() !== "");
    let mainImgHtml = "";
    let thumbnailsHtml = "";

    if (validImages.length > 0) {
      mainImgHtml = `
        <img 
          id="main-product-image"
          src="${validImages[0]}" 
          alt="${product.name}" 
          style="width:100%; height:100%; object-fit:cover; border-radius:var(--radius-sm);"
          onerror="this.style.display='none'; if(this.nextElementSibling){ this.nextElementSibling.style.display='flex'; }"
        >
        <div class="product-img-fallback" style="display:none; height:320px;">
          <span class="fallback-icon" style="font-size:3.5rem;">🎁</span>
          <span class="placeholder-fallback-badge">📷 Image coming soon</span>
        </div>
      `;

      if (validImages.length > 1) {
        thumbnailsHtml = `
          <div style="display: flex; gap: var(--space-2); margin-top: var(--space-3);" role="tablist" aria-label="Product Images">
            ${validImages.map((imgUrl, i) => `
              <button 
                type="button"
                onclick="document.getElementById('main-product-image').src='${imgUrl}'; document.getElementById('main-product-image').style.display='block';"
                style="flex: 1; height: 60px; padding: 0; border: 2px solid ${i === 0 ? 'var(--color-primary)' : 'var(--color-border)'}; border-radius: var(--radius-sm); overflow: hidden; background: var(--color-surface); cursor: pointer;"
                aria-label="View photo ${i + 1}"
              >
                <img src="${imgUrl}" alt="Thumbnail ${i + 1}" style="width:100%; height:100%; object-fit:cover;" onerror="this.parentElement.style.display='none';">
              </button>
            `).join("")}
          </div>
        `;
      }
    } else {
      mainImgHtml = `
        <div class="product-img-fallback" style="height:320px;">
          <span class="fallback-icon" style="font-size:3.5rem;">🎁</span>
          <span class="placeholder-fallback-badge">📷 Image coming soon</span>
          <p style="font-size:0.8rem; color:var(--color-muted-text); margin-top:0.5rem;">
            (Photos available directly on WhatsApp)
          </p>
        </div>
      `;
    }

    detailContainer.innerHTML = `
      <nav aria-label="Breadcrumb" style="margin-bottom: var(--space-4); font-size: var(--font-size-xs); color: var(--color-muted-text);">
        <a href="index.html">Home</a> &gt; <a href="browse.html">Browse Gifts</a> &gt; <span>${product.name}</span>
      </nav>

      <div class="grid-2" style="align-items: start; gap: var(--space-8);">
        <div class="card" style="padding: var(--space-4);">
          <div class="product-img-box" style="aspect-ratio: 4 / 3; border-radius: var(--radius-sm); position:relative;">
            ${mainImgHtml}
          </div>
          ${thumbnailsHtml}
        </div>

        <div>
          <div style="display: flex; gap: var(--space-2); align-items: center; flex-wrap: wrap; margin-bottom: var(--space-2);">
            <span class="badge badge-gold">In Stock</span>
            <span class="badge">${product.categoryName}</span>
          </div>

          <h1 style="font-size: var(--font-size-2xl); color: var(--color-text); margin-bottom: var(--space-2); line-height: 1.25;">
            ${product.name}
          </h1>
          <p style="font-size: 0.82rem; color: var(--color-muted-text); margin-bottom: var(--space-4);">Product Code: <strong>${product.id}</strong></p>

          <div class="card" style="background: var(--color-surface-subtle); border: 1.5px solid var(--color-gold-light); margin-bottom: var(--space-6); padding: var(--space-4);">
            <div style="display: flex; justify-content: space-between; align-items: baseline;">
              <div>
                <span style="font-size: 0.8rem; color: var(--color-muted-text);">Price:</span>
                <p style="font-size: 1.8rem; font-weight: 800; color: var(--color-primary);">₹${product.price} <span style="font-size:0.85rem; font-weight:normal; color:var(--color-muted-text);">/ piece</span></p>
              </div>
              <div style="text-align: right;">
                <span style="font-size: 0.8rem; color: var(--color-muted-text);">Minimum Order:</span>
                <p style="font-weight: 700; font-size: 1.1rem; color:var(--color-text);">${product.minimumQuantity} units</p>
              </div>
            </div>
          </div>

          <div class="grid-2" style="gap:var(--space-3); margin-bottom:var(--space-4); font-size:var(--font-size-xs);">
            <div class="card" style="padding:var(--space-3);">
              <strong style="display:block; text-transform:uppercase; color:var(--color-muted-text); margin-bottom:2px;">Delivery Timeline</strong>
              <span>🚚 ${product.deliveryTime}</span>
            </div>
            <div class="card" style="padding:var(--space-3);">
              <strong style="display:block; text-transform:uppercase; color:var(--color-muted-text); margin-bottom:2px;">Suitable For</strong>
              <span>👥 ${product.suitableFor || "All Guests"}</span>
            </div>
            <div class="card" style="padding:var(--space-3);">
              <strong style="display:block; text-transform:uppercase; color:var(--color-muted-text); margin-bottom:2px;">Gift Style</strong>
              <span>✨ ${product.style || "Traditional"}</span>
            </div>
            <div class="card" style="padding:var(--space-3);">
              <strong style="display:block; text-transform:uppercase; color:var(--color-muted-text); margin-bottom:2px;">Recommended Occasions</strong>
              <span>${occasionsHtml || "Celebration"}</span>
            </div>
          </div>

          <div style="margin: var(--space-6) 0;">
            <h2 style="font-size: var(--font-size-base); font-weight: 700; margin-bottom: var(--space-2);">Product Description</h2>
            <p style="font-size: var(--font-size-sm); color: var(--color-muted-text); line-height: 1.6;">
              ${product.shortDescription || product.description || "No description provided."}
            </p>
          </div>

          <div style="display: flex; flex-direction: column; gap: var(--space-2);">
            <a href="${waOrderLink}" class="btn btn-whatsapp" aria-label="Enquire on WhatsApp">
              💬 Enquire on WhatsApp
            </a>
            <div style="display: flex; gap: var(--space-2); flex-wrap: wrap;">
              <a href="${waSampleLink}" class="btn btn-secondary btn-sm" style="flex: 1;">
                Request Single Sample
              </a>
              <a href="browse.html" class="btn btn-outline btn-sm" style="flex: 1;">
                &larr; Back to Browse
              </a>
            </div>
            <p class="wa-reassurance-note">
              We’ll confirm availability, final pricing, delivery charges, and customization details on WhatsApp.
            </p>
          </div>

        </div>
      </div>
    `;
  }

  /**
   * ============================================================================
   * POLICIES PAGE
   * ============================================================================
   */
  function initPoliciesPage() {
    if (getCurrentPage() !== "policies") return;

    const policiesContainer = document.getElementById("policies-container");
    if (!policiesContainer) return;

    const store = getStore();
    const state = store.status ? store.status.state : "ready";

    if (state === "loading") {
      policiesContainer.innerHTML = `
        <div class="data-loading-box">
          <div class="loading-spinner"></div>
          <p>Connecting to store policies...</p>
        </div>
      `;
      return;
    }

    if (state === "error") {
      policiesContainer.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">⚠️</div>
          <h3>Policies Temporarily Unavailable</h3>
          <p>Please check back shortly or enquire directly with us on WhatsApp.</p>
        </div>
      `;
      return;
    }

    const policies = store.getPolicies();
    const list = policies.list || [];

    // State C: Zero policies marked Show on website = Yes
    if (list.length === 0) {
      policiesContainer.innerHTML = `
        <div class="card" style="text-align: center; padding: var(--space-8);">
          <span style="font-size: 2.5rem; display: block; margin-bottom: var(--space-2);">📜</span>
          <h2 style="font-size: var(--font-size-lg); color: var(--color-primary); margin-bottom: var(--space-2);">
            Store Policies Being Finalized
          </h2>
          <p style="color: var(--color-muted-text); max-width: 600px; margin: 0 auto var(--space-4); line-height: 1.6; font-size:var(--font-size-sm);">
            Our ordering, Chennai delivery, and replacement policies are currently being updated in our central Google Sheet. Please check back shortly, or reach out to our team directly on WhatsApp for any questions.
          </p>
          <a href="${createWhatsAppLink('Policy Question')}" class="btn btn-whatsapp btn-sm" style="display: inline-flex;">
            💬 Enquire on WhatsApp
          </a>
          <p class="wa-reassurance-note" style="margin-top:var(--space-3);">
            We’ll confirm availability, final pricing, delivery charges, and customization details on WhatsApp.
          </p>
        </div>
      `;
      return;
    }

    policiesContainer.innerHTML = list.map(policy => `
      <section class="card" style="margin-bottom: var(--space-4);">
        <h2 style="font-size: var(--font-size-lg); color: var(--color-text); margin-bottom: var(--space-2);">
          ${policy.heading}
        </h2>
        <p style="color: var(--color-muted-text); line-height: 1.6; font-size:var(--font-size-sm);">
          ${policy.text}
        </p>
      </section>
    `).join("");
  }

  function populateDynamicBindings() {
    const waButtons = document.querySelectorAll("[data-wa-enquiry]");
    waButtons.forEach(function (btn) {
      const topic = btn.getAttribute("data-wa-enquiry") || "general";
      btn.setAttribute("href", createWhatsAppLink(`Hello, I would like to enquire about: ${topic}`));
    });
  }

  function refreshPageContent() {
    renderHeader();
    renderFooter();
    populateDynamicBindings();
    initHomePage();
    initBrowsePage();
    initGuidedPage();
    initResultsPage();
    initProductDetailPage();
    initPoliciesPage();
  }

  function init() {
    refreshPageContent();
    renderFloatingModeSwitcher();

    window.addEventListener("jvgs:data-loaded", function (e) {
      console.log("[JVGS App] Google Sheet data synchronized:", e.detail);
      refreshPageContent();
    });

    window.addEventListener("jvgs:data-error", function () {
      refreshPageContent();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  window.JVGS_APP = {
    createWhatsAppLink: createWhatsAppLink,
    createProductWhatsAppLink: createProductWhatsAppLink,
    renderProductCardHTML: renderProductCardHTML,
    getCurrentPage: getCurrentPage,
    refreshPageContent: refreshPageContent
  };

})();
