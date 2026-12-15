(function () {
  const SKU_META = {
    sku1: { img: "assets/sku1.jpg", setKey: "products.setABadge", isSetB: false },
    sku2: { img: "assets/sku2.jpg", setKey: "products.setABadge", isSetB: false },
    sku3: { img: "assets/sku3.jpg", setKey: "products.setBBadge", isSetB: true },
    sku4: { img: "assets/sku4.jpg", setKey: "products.setBBadge", isSetB: true }
  };

  let currentLang = localStorage.getItem("harvorigin_lang") || "en";
  if (!window.HARVORIGIN_I18N[currentLang]) currentLang = "en";

  let currentRegion = localStorage.getItem("harvorigin_region") || "US";
  if (!window.HARVORIGIN_COMMERCE.config.regions[currentRegion]) currentRegion = "US";

  let activeModalSku = null;
  let bag = JSON.parse(localStorage.getItem("harvorigin_bag") || "[]");
  let selectedGatewayId = null;

  function getNested(obj, path) {
    return path.split(".").reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : null), obj);
  }

  function formatPrice(skuId) {
    const item = window.HARVORIGIN_COMMERCE.config.catalog[skuId];
    const reg = window.HARVORIGIN_COMMERCE.config.regions[currentRegion];
    const amount = currentRegion === "CN" ? item.priceCN : item.priceUS;
    return `${reg.symbol}${amount}`;
  }

  function renderPrices() {
    document.querySelectorAll("[data-price-sku]").forEach((el) => {
      el.textContent = formatPrice(el.getAttribute("data-price-sku"));
    });
  }

  function applyRegion(region) {
    currentRegion = region;
    localStorage.setItem("harvorigin_region", region);
    document.querySelectorAll(".region-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-region") === region);
    });
    const gateways = window.HARVORIGIN_COMMERCE.config.regions[region].gateways;
    selectedGatewayId = gateways[0].id;
    renderPrices();
    renderBag();
  }

  function formatArcoHtml(str) {
    return String(str).replace(/ARCo\+/g, '<span class="arco-vi">ARCo<span class="arco-plus">+</span></span>');
  }

  function applyLanguage(lang) {
    currentLang = lang;
    localStorage.setItem("harvorigin_lang", lang);
    const dict = window.HARVORIGIN_I18N[lang];
    document.documentElement.lang = lang === "zh" ? "zh-CN" : lang;
    document.title = dict.pageTitle;

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      const val = getNested(dict, key);
      if (val !== null) {
        if (el.tagName === "OPTION") {
          el.textContent = val;
        } else if (val.includes("<br") || val.includes("<span") || val.includes("ARCo+")) {
          el.innerHTML = formatArcoHtml(val);
        } else {
          el.textContent = val;
        }
      }
    });

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-lang") === lang);
    });

    if (activeModalSku) populateModal(activeModalSku);
    renderBag();
  }

  // Language & Region switchers
  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.addEventListener("click", () => applyLanguage(btn.getAttribute("data-lang")));
  });
  document.querySelectorAll(".region-btn").forEach((btn) => {
    btn.addEventListener("click", () => applyRegion(btn.getAttribute("data-region")));
  });

  // Mobile nav toggle
  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  const mainNav = document.getElementById("mainNav");
  if (mobileMenuBtn && mainNav) {
    mobileMenuBtn.addEventListener("click", () => {
      const isOpen = mainNav.classList.toggle("open");
      mobileMenuBtn.setAttribute("aria-expanded", String(isOpen));
    });
    mainNav.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => mainNav.classList.remove("open"));
    });
  }

  // Product Set Filter + Set Banner quick-filter
  const filterTabs = document.querySelectorAll(".filter-tab");
  const productCards = document.querySelectorAll(".product-card");
  function setProductFilter(filter) {
    filterTabs.forEach((t) => t.classList.toggle("active", t.getAttribute("data-filter") === filter));
    productCards.forEach((card) => {
      const set = card.getAttribute("data-set");
      card.classList.toggle("hidden", filter !== "all" && set !== filter);
    });
  }
  filterTabs.forEach((tab) => {
    tab.addEventListener("click", () => setProductFilter(tab.getAttribute("data-filter")));
  });
  document.querySelectorAll("[data-jump-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      setProductFilter(btn.getAttribute("data-jump-filter"));
      document.getElementById("productsGrid")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  });

  // Product Detail Modal
  const modal = document.getElementById("skuModal");
  const modalClose = document.getElementById("modalClose");
  const modalImg = document.getElementById("modalImg");
  const modalSet = document.getElementById("modalSet");
  const modalTitle = document.getElementById("modalTitle");
  const modalSpec = document.getElementById("modalSpec");
  const modalDesc = document.getElementById("modalDesc");
  const modalPackaging = document.getElementById("modalPackaging");
  const modalInquireBtn = document.getElementById("modalInquireBtn");
  const modalAddBagBtn = document.getElementById("modalAddBagBtn");

  function populateModal(skuId) {
    const dict = window.HARVORIGIN_I18N[currentLang];
    const meta = SKU_META[skuId];
    const sku = dict.skus[skuId];
    if (!meta || !sku) return;

    modalImg.src = meta.img;
    modalImg.alt = sku.name;
    modalSet.textContent = getNested(dict, meta.setKey);
    modalSet.classList.toggle("set-b", meta.isSetB);
    modalTitle.innerHTML = formatArcoHtml(sku.name);
    modalSpec.textContent = `${sku.spec}  ·  ${formatPrice(skuId)}`;
    modalDesc.innerHTML = formatArcoHtml(sku.tagline);
    modalPackaging.textContent = sku.packaging;
  }

  function openModal(skuId) {
    activeModalSku = skuId;
    populateModal(skuId);
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    activeModalSku = null;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  document.querySelectorAll("[data-open-sku]").forEach((el) => {
    el.addEventListener("click", () => openModal(el.getAttribute("data-open-sku")));
  });

  modalClose.addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });

  // Direct Store Bag & Dual-Region Payment Drawer
  const bagDrawer = document.getElementById("bagDrawer");
  const openBagBtn = document.getElementById("openBagBtn");
  const closeBagBtn = document.getElementById("closeBagBtn");
  const bagCount = document.getElementById("bagCount");
  const bagItemsEl = document.getElementById("bagItems");
  const bagSubtotalEl = document.getElementById("bagSubtotal");
  const drawerRegionLabel = document.getElementById("drawerRegionLabel");
  const pgOptionsEl = document.getElementById("paymentGatewayOptions");
  const checkoutBtn = document.getElementById("checkoutBtn");
  const checkoutFeedback = document.getElementById("checkoutFeedback");

  function saveBag() {
    localStorage.setItem("harvorigin_bag", JSON.stringify(bag));
  }

  function addToBag(skuId) {
    const existing = bag.find((i) => i.skuId === skuId);
    if (existing) existing.qty += 1;
    else bag.push({ skuId, qty: 1 });
    saveBag();
    renderBag();
    openBag();
  }

  function updateQty(skuId, delta) {
    const idx = bag.findIndex((i) => i.skuId === skuId);
    if (idx === -1) return;
    bag[idx].qty += delta;
    if (bag[idx].qty <= 0) bag.splice(idx, 1);
    saveBag();
    renderBag();
  }

  function renderBag() {
    const dict = window.HARVORIGIN_I18N[currentLang];
    const reg = window.HARVORIGIN_COMMERCE.config.regions[currentRegion];
    const catalog = window.HARVORIGIN_COMMERCE.config.catalog;

    const totalQty = bag.reduce((s, i) => s + i.qty, 0);
    bagCount.textContent = String(totalQty);
    drawerRegionLabel.textContent = currentRegion === "CN" ? dict.bag.regionCN : dict.bag.regionUS;

    // Render payment gateway radio chips for active region
    pgOptionsEl.innerHTML = "";
    reg.gateways.forEach((gw) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pg-chip" + (gw.id === selectedGatewayId ? " active" : "");
      btn.textContent = gw.label;
      btn.addEventListener("click", () => {
        selectedGatewayId = gw.id;
        renderBag();
      });
      pgOptionsEl.appendChild(btn);
    });

    if (bag.length === 0) {
      bagItemsEl.innerHTML = `<p class="bag-empty">${dict.bag.empty}</p>`;
      bagSubtotalEl.textContent = `${reg.symbol}0`;
      return;
    }

    let subtotal = 0;
    bagItemsEl.innerHTML = "";
    bag.forEach((entry) => {
      const cat = catalog[entry.skuId];
      const skuText = dict.skus[entry.skuId];
      const unitPrice = currentRegion === "CN" ? cat.priceCN : cat.priceUS;
      subtotal += unitPrice * entry.qty;

      const row = document.createElement("div");
      row.className = "bag-item";
      row.innerHTML = `
        <img src="${cat.img}" alt="${skuText.short}" />
        <div class="bag-item-info">
          <strong>${skuText.short}</strong>
          <span>${reg.symbol}${unitPrice}</span>
        </div>
        <div class="bag-qty">
          <button type="button" data-qty-minus="${entry.skuId}">−</button>
          <span>${entry.qty}</span>
          <button type="button" data-qty-plus="${entry.skuId}">+</button>
        </div>
      `;
      bagItemsEl.appendChild(row);
    });

    bagItemsEl.querySelectorAll("[data-qty-minus]").forEach((b) =>
      b.addEventListener("click", () => updateQty(b.getAttribute("data-qty-minus"), -1))
    );
    bagItemsEl.querySelectorAll("[data-qty-plus]").forEach((b) =>
      b.addEventListener("click", () => updateQty(b.getAttribute("data-qty-plus"), 1))
    );
    bagSubtotalEl.textContent = `${reg.symbol}${subtotal}`;
  }

  function openBag() {
    checkoutFeedback.textContent = "";
    bagDrawer.classList.add("open");
    bagDrawer.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeBag() {
    bagDrawer.classList.remove("open");
    bagDrawer.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  openBagBtn.addEventListener("click", openBag);
  closeBagBtn.addEventListener("click", closeBag);
  bagDrawer.addEventListener("click", (e) => {
    if (e.target === bagDrawer) closeBag();
  });

  document.querySelectorAll("[data-add-bag]").forEach((btn) => {
    btn.addEventListener("click", () => addToBag(btn.getAttribute("data-add-bag")));
  });
  modalAddBagBtn.addEventListener("click", () => {
    if (activeModalSku) {
      const target = activeModalSku;
      closeModal();
      addToBag(target);
    }
  });

  checkoutBtn.addEventListener("click", async () => {
    if (bag.length === 0) return;
    const dict = window.HARVORIGIN_I18N[currentLang];
    await window.HARVORIGIN_COMMERCE.createCheckoutSession({
      region: currentRegion,
      gatewayId: selectedGatewayId,
      items: bag,
      shipping: { region: currentRegion }
    });
    checkoutFeedback.textContent = dict.bag.checkoutSuccess;
  });

  // Tree-Structured Hash Router (#/, #/products, #/arco, #/cooperation, #/cooperation/creators)
  const ROUTES = {
    "": "home",
    "/": "home",
    "/products": "products",
    "/products/set-a": "setA",
    "/products/set-b": "setB",
    "/arco": "arco",
    "/cooperation": "cooperation",
    "/cooperation/creators": "creators"
  };

  let heroRevealTimer = null;
  function triggerHeroReveal() {
    const heroStage = document.getElementById("heroStage");
    if (!heroStage) return;
    heroStage.classList.remove("revealed");
    clearTimeout(heroRevealTimer);
    heroRevealTimer = setTimeout(() => {
      heroStage.classList.add("revealed");
    }, 550);
  }

  function renderRoute() {
    const rawHash = (window.location.hash || "#/").replace(/^#/, "");
    const viewName = ROUTES[rawHash] || "home";

    document.querySelectorAll(".page-view").forEach((view) => {
      view.classList.toggle("active", view.getAttribute("data-view") === viewName);
    });

    const navTarget = (viewName === "setA" || viewName === "setB") ? "products" : viewName;
    document.querySelectorAll("[data-nav]").forEach((a) => {
      a.classList.toggle("active-route", a.getAttribute("data-nav") === navTarget);
    });

    window.scrollTo({ top: 0, behavior: "instant" });
    if (viewName === "home") {
      triggerHeroReveal();
    }
    ensureAutoPlayVideos();
    window.dispatchEvent(new Event("resize"));
  }

  function ensureAutoPlayVideos() {
    document.querySelectorAll(".page-view.active video.auto-play-video").forEach((v) => {
      v.muted = true;
      const p = v.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
    });
  }

  window.addEventListener("touchstart", ensureAutoPlayVideos, { once: true, passive: true });
  window.addEventListener("click", ensureAutoPlayVideos, { once: true, passive: true });

  window.addEventListener("hashchange", renderRoute);

  // Navigate to #/cooperation contact block
  function jumpToInquiry() {
    window.location.hash = "#/cooperation";
    setTimeout(() => {
      document.getElementById("contactSection")?.scrollIntoView({ behavior: "smooth" });
    }, 120);
  }

  document.querySelectorAll("[data-inquire-sku]").forEach((btn) => {
    btn.addEventListener("click", () => jumpToInquiry());
  });
  modalInquireBtn.addEventListener("click", () => {
    closeModal();
    jumpToInquiry();
  });

  // Offline Channel Inquiry Form (removed in V4 — guarded in case present)
  const inquiryForm = document.getElementById("inquiryForm");
  const formFeedback = document.getElementById("formFeedback");
  if (inquiryForm && formFeedback) {
    inquiryForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const dict = window.HARVORIGIN_I18N[currentLang];
      formFeedback.textContent = dict.contact.success;
      inquiryForm.reset();
    });
  }

  // Creator / KOL Sample Application Form (Webhook-ready)
  const creatorForm = document.getElementById("creatorForm");
  const creatorFeedback = document.getElementById("creatorFeedback");
  creatorForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(creatorForm);
    const data = Object.fromEntries(fd.entries());
    const res = await window.HARVORIGIN_COMMERCE.submitCreatorSampleRequest(data);
    const dict = window.HARVORIGIN_I18N[currentLang];
    creatorFeedback.textContent = res.fastTrack ? dict.creators.successFast : dict.creators.successStd;
    creatorForm.reset();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (activeModalSku) closeModal();
      if (bagDrawer.classList.contains("open")) closeBag();
    }
  });

  // ARCo+ Material Media Switcher (Video / Phase Diagram / Triple-Helix / Water)
  const arcoTabs = document.querySelectorAll("[data-arco-media]");
  const arcoItems = document.querySelectorAll(".arco-media-item");
  const arcoVideo = document.getElementById("arcoMediaVideo");
  arcoTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const targetId = tab.getAttribute("data-arco-media");
      arcoTabs.forEach((t) => t.classList.toggle("active", t === tab));
      arcoItems.forEach((item) => {
        const isTarget = item.id === targetId;
        item.classList.toggle("active", isTarget);
      });
      if (arcoVideo) {
        if (targetId === "arcoMediaVideo") arcoVideo.play().catch(() => {});
        else arcoVideo.pause();
      }
    });
  });

  // Initialize
  applyRegion(currentRegion);
  applyLanguage(currentLang);
  renderRoute();
})();
