(function () {
  const SKU_META = {
    sku1: { img: "assets/sku1.jpg", series: "core", gallery: ["assets/sku1.jpg"], showVi: true, purchasable: true },
    sku2: { img: "assets/sku2.jpg", series: "core", gallery: ["assets/sku2.jpg"], showVi: true, purchasable: true },
    sku3: { img: "assets/sku3.jpg", series: "core", gallery: ["assets/sku3.jpg"], showVi: true, purchasable: true },
    sku4: { img: "assets/sku4.jpg", series: "core", gallery: ["assets/sku4.jpg"], showVi: true, purchasable: true },
    sku5: {
      img: "assets/SKU05-LED.webp?v=2026122101",
      series: "led",
      step: "01",
      edition: "Professional Edition",
      gallery: [
        "assets/SKU05-LED.webp?v=2026122101",
        "assets/led_sku5_open.jpg?v=2026122101",
        "assets/led_sku5_texture.jpg?v=2026122101",
        "assets/led_routine.jpg?v=2026122101"
      ],
      showVi: true,
      purchasable: false
    },
    sku6: {
      img: "assets/SKU06-LED.webp?v=2026122101",
      series: "led",
      step: "02",
      edition: "Professional Edition",
      gallery: [
        "assets/SKU06-LED.webp?v=2026122101",
        "assets/led_sku6_open.jpg?v=2026122101",
        "assets/led_sku6_apply.jpg?v=2026122101",
        "assets/led_routine.jpg?v=2026122101"
      ],
      showVi: true,
      purchasable: false
    }
  };
  let activeDetailSku = null;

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
    if (!item) return "";
    const reg = window.HARVORIGIN_COMMERCE.config.regions[currentRegion];
    const amount = currentRegion === "CN" ? item.priceCN : item.priceUS;
    if (amount === undefined || amount === null || amount === "") return "";
    return `${reg.symbol}${amount}`;
  }

  function renderPrices() {
    document.querySelectorAll("[data-price-sku]").forEach((el) => {
      const p = formatPrice(el.getAttribute("data-price-sku"));
      el.textContent = p;
      el.style.display = p ? "" : "none";
    });
    if (activeDetailSku) renderDetailPage(activeDetailSku);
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
    if (activeDetailSku) renderDetailPage(activeDetailSku);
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

  // Independent Product Detail Page Renderer (#/products/sku1 .. sku6)
  function renderDetailPage(skuId) {
    const meta = SKU_META[skuId];
    const dict = window.HARVORIGIN_I18N[currentLang];
    const sku = dict && dict.skus && dict.skus[skuId];
    if (!meta || !sku) return;

    const crumbEl = document.getElementById("detailCrumb");
    const backEl = document.getElementById("detailBackLink");
    const mainImg = document.getElementById("detailMainImg");
    const viLogo = document.getElementById("detailViLogo");
    const thumbsEl = document.getElementById("detailThumbs");
    const badgesEl = document.getElementById("detailBadges");
    const titleEl = document.getElementById("detailTitle");
    const taglineEl = document.getElementById("detailTagline");
    const specEl = document.getElementById("detailSpec");
    const priceEl = document.getElementById("detailPrice");
    const descEl = document.getElementById("detailDesc");
    const howToEl = document.getElementById("detailHowTo");
    const packEl = document.getElementById("detailPackaging");
    const compareEl = document.getElementById("detailCompare");
    const compareCard = document.getElementById("detailCompareCard");
    const addBagBtn = document.getElementById("detailAddBagBtn");
    const inquireBtn = document.getElementById("detailInquireBtn");

    if (crumbEl) crumbEl.textContent = sku.name;
    if (backEl) backEl.setAttribute("href", meta.series === "led" ? "#/products/led-care" : "#/products/daily-care");
    if (mainImg) {
      mainImg.src = meta.img;
      mainImg.alt = sku.name;
    }
    if (viLogo) viLogo.style.display = meta.showVi ? "block" : "none";

    if (thumbsEl) {
      thumbsEl.innerHTML = "";
      if (meta.gallery && meta.gallery.length > 1) {
        meta.gallery.forEach((src, i) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "detail-thumb-btn" + (i === 0 ? " active" : "");
          btn.innerHTML = `<img src="${src}" alt="${sku.name}" />`;
          btn.addEventListener("click", () => {
            if (mainImg) mainImg.src = src;
            thumbsEl.querySelectorAll(".detail-thumb-btn").forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");
          });
          thumbsEl.appendChild(btn);
        });
        thumbsEl.style.display = "flex";
      } else {
        thumbsEl.style.display = "none";
      }
    }

    if (badgesEl) {
      badgesEl.innerHTML = "";
      if (sku.role) {
        const s = document.createElement("span");
        s.className = "detail-badge";
        s.textContent = sku.role;
        badgesEl.appendChild(s);
      }
      if (meta.edition) {
        const e = document.createElement("span");
        e.className = "detail-badge edition";
        e.textContent = meta.edition;
        badgesEl.appendChild(e);
      }
    }

    if (titleEl) titleEl.innerHTML = formatArcoHtml(sku.name);
    if (taglineEl) taglineEl.innerHTML = formatArcoHtml(sku.tagline || "");
    if (specEl) specEl.textContent = sku.spec || "";

    const priceStr = meta.purchasable ? formatPrice(skuId) : "";
    if (priceEl) {
      priceEl.textContent = priceStr;
      priceEl.style.display = priceStr ? "inline-block" : "none";
    }

    if (descEl) descEl.innerHTML = formatArcoHtml(sku.desc || "");
    if (howToEl) howToEl.innerHTML = formatArcoHtml(sku.howTo || "");
    if (packEl) packEl.innerHTML = formatArcoHtml(sku.packaging || "");
    if (compareEl && compareCard) {
      if (sku.compareNote) {
        compareEl.innerHTML = formatArcoHtml(sku.compareNote);
        compareCard.style.display = "block";
      } else {
        compareCard.style.display = "none";
      }
    }

    if (addBagBtn) {
      addBagBtn.style.display = meta.purchasable ? "inline-flex" : "none";
      addBagBtn.onclick = () => addToBag(skuId);
    }
    if (inquireBtn) {
      inquireBtn.onclick = () => jumpToInquiry();
    }
  }

  // Tree-Structured Hash Router
  const ROUTES = {
    "": { view: "home" },
    "/": { view: "home" },
    "/products": { view: "products" },
    "/products/complete-care": { view: "seriesAll" },
    "/products/daily-care": { view: "seriesDaily" },
    "/products/core": { view: "seriesDaily" },
    "/products/led-care": { view: "seriesLed" },
    "/products/led": { view: "seriesLed" },
    "/products/photo-care": { view: "seriesPhoto" },
    "/products/photocare": { view: "seriesPhoto" },
    "/products/sets": { view: "products", scrollTo: "familyCarouselSection" },
    "/products/set-a": { view: "products", scrollTo: "familyCarouselSection" },
    "/products/set-b": { view: "products", scrollTo: "familyCarouselSection" },
    "/products/sku1": { view: "skuDetail", skuId: "sku1" },
    "/products/sku2": { view: "skuDetail", skuId: "sku2" },
    "/products/sku3": { view: "skuDetail", skuId: "sku3" },
    "/products/sku4": { view: "skuDetail", skuId: "sku4" },
    "/products/sku5": { view: "skuDetail", skuId: "sku5" },
    "/products/sku6": { view: "skuDetail", skuId: "sku6" },
    "/arco": { view: "arco" },
    "/cooperation": { view: "cooperation" },
    "/cooperation/creators": { view: "creators" }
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
    const route = ROUTES[rawHash] || ROUTES["/"];
    const viewName = route.view;

    document.querySelectorAll(".page-view").forEach((view) => {
      view.classList.toggle("active", view.getAttribute("data-view") === viewName);
    });

    const navTarget = ["skuDetail", "seriesAll", "seriesDaily", "seriesLed", "seriesPhoto"].includes(viewName) ? "products" : viewName;
    document.querySelectorAll("[data-nav]").forEach((a) => {
      a.classList.toggle("active-route", a.getAttribute("data-nav") === navTarget);
    });

    if (viewName === "skuDetail" && route.skuId) {
      activeDetailSku = route.skuId;
      renderDetailPage(route.skuId);
      window.scrollTo({ top: 0, behavior: "instant" });
    } else {
      activeDetailSku = null;
      if (route.scrollTo) {
        setTimeout(() => {
          const el = document.getElementById(route.scrollTo);
          if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 60);
      } else {
        window.scrollTo({ top: 0, behavior: "instant" });
      }
    }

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

  // 2-Slide Hero Crossfade Carousel (Slide 0: LED Care | Slide 1: 4-SKU Complete Collagen)
  (function initHeroCarousel() {
    const heroStage = document.getElementById("heroStage");
    if (!heroStage) return;
    const slides = Array.from(heroStage.querySelectorAll("[data-hero-slide]"));
    const subs = Array.from(heroStage.querySelectorAll("[data-hero-sub]"));
    const dots = Array.from(heroStage.querySelectorAll("[data-hero-dot]"));
    const prevBtn = document.getElementById("heroPrevBtn");
    const nextBtn = document.getElementById("heroNextBtn");
    if (slides.length < 2) return;

    let idx = 0;
    let timer = null;
    let touchStartX = 0;

    function go(n) {
      idx = (n + slides.length) % slides.length;
      slides.forEach((s, i) => s.classList.toggle("active", i === idx));
      subs.forEach((s, i) => s.classList.toggle("active", i === idx));
      dots.forEach((d, i) => d.classList.toggle("active", i === idx));
    }

    function start() {
      stop();
      timer = setInterval(() => {
        if (!heroStage.classList.contains("product-risen")) go(idx + 1);
      }, 5500);
    }

    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
    }

    prevBtn?.addEventListener("click", (e) => { e.stopPropagation(); go(idx - 1); start(); });
    nextBtn?.addEventListener("click", (e) => { e.stopPropagation(); go(idx + 1); start(); });
    dots.forEach((d, i) => d.addEventListener("click", (e) => { e.stopPropagation(); go(i); start(); }));

    heroStage.addEventListener("mouseenter", stop);
    heroStage.addEventListener("mouseleave", start);
    heroStage.addEventListener("touchstart", (e) => {
      stop();
      touchStartX = e.touches[0].clientX;
    }, { passive: true });
    heroStage.addEventListener("touchend", (e) => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 45) go(dx < 0 ? idx + 1 : idx - 1);
      start();
    }, { passive: true });

    go(0);
    start();
  })();

  // Interactive Hero Product Click-to-Rise out of Water Ripples
  (function initHeroProductRise() {
    const heroStage = document.getElementById("heroStage");
    const hotspots = document.querySelectorAll("[data-hero-sku]");
    const overlay = document.getElementById("heroRiseOverlay");
    const riseImg = document.getElementById("heroRiseImg");
    const riseName = document.getElementById("heroRiseName");
    const riseLink = document.getElementById("heroRiseLink");
    const closeBtn = document.getElementById("heroRiseClose");
    if (!heroStage || !overlay || hotspots.length === 0) return;

    let currentHeroSku = null;

    function openHeroProduct(skuId, ev) {
      const meta = SKU_META[skuId];
      const dict = window.HARVORIGIN_I18N[currentLang];
      const sku = dict && dict.skus && dict.skus[skuId];
      if (!meta || !sku) return;

      // Trigger ripple burst on Hero water canvas at click position
      if (typeof window.spawnHeroWaterRipple === "function" && ev) {
        const rect = heroStage.getBoundingClientRect();
        const nx = (ev.clientX - rect.left) / Math.max(1, rect.width);
        const ny = (ev.clientY - rect.top) / Math.max(1, rect.height);
        window.spawnHeroWaterRipple(nx, ny);
      }

      if (currentHeroSku === skuId && overlay.classList.contains("open")) {
        closeHeroProduct();
        return;
      }

      currentHeroSku = skuId;
      if (riseImg) {
        riseImg.src = meta.img;
        riseImg.alt = sku.name;
      }
      if (riseName) riseName.innerHTML = formatArcoHtml(sku.name);
      if (riseLink) riseLink.setAttribute("href", `#/products/${skuId}`);

      heroStage.classList.add("product-risen");
      overlay.classList.add("open");
      overlay.setAttribute("aria-hidden", "false");
    }

    function closeHeroProduct() {
      currentHeroSku = null;
      heroStage.classList.remove("product-risen");
      overlay.classList.remove("open");
      overlay.setAttribute("aria-hidden", "true");
    }

    hotspots.forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        openHeroProduct(btn.getAttribute("data-hero-sku"), e);
      });
    });

    closeBtn?.addEventListener("click", (e) => {
      e.stopPropagation();
      closeHeroProduct();
    });

    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closeHeroProduct();
    });
  })();

  // Family Hero Carousel Controller (Desktop: 3 visible matching 3-series width; Mobile: 1 visible)
  (function initFamilyCarousel() {
    const track = document.getElementById("familyCarouselTrack");
    const dotsWrap = document.getElementById("familyCarouselDots");
    const prevBtn = document.getElementById("carouselPrev");
    const nextBtn = document.getElementById("carouselNext");
    if (!track || !dotsWrap) return;

    const slides = Array.from(track.querySelectorAll(".family-slide"));
    const dots = Array.from(dotsWrap.querySelectorAll(".carousel-dot"));
    let idx = 0;
    let autoTimer = null;
    let touchStartX = 0;

    function getVisibleCount() {
      return window.innerWidth > 640 ? 3 : 1;
    }

    function getMaxIndex() {
      return Math.max(0, slides.length - getVisibleCount());
    }

    function goTo(newIdx) {
      const maxIdx = getMaxIndex();
      if (newIdx > maxIdx) idx = 0;
      else if (newIdx < 0) idx = maxIdx;
      else idx = newIdx;

      const slideEl = slides[0];
      const gap = window.innerWidth > 640 ? 20 : 0;
      const stepPx = slideEl ? slideEl.getBoundingClientRect().width + gap : 0;
      track.style.transform = `translateX(-${idx * stepPx}px)`;
      dots.forEach((d, i) => {
        d.style.display = i <= maxIdx ? "inline-block" : "none";
        d.classList.toggle("active", i === idx);
      });
    }

    function startAuto() {
      stopAuto();
      autoTimer = setInterval(() => goTo(idx + 1), 4500);
    }

    function stopAuto() {
      if (autoTimer) {
        clearInterval(autoTimer);
        autoTimer = null;
      }
    }

    prevBtn?.addEventListener("click", () => { goTo(idx - 1); startAuto(); });
    nextBtn?.addEventListener("click", () => { goTo(idx + 1); startAuto(); });
    dots.forEach((d, i) => d.addEventListener("click", () => { goTo(i); startAuto(); }));

    track.addEventListener("touchstart", (e) => {
      stopAuto();
      touchStartX = e.touches[0].clientX;
    }, { passive: true });
    track.addEventListener("touchend", (e) => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 40) goTo(dx < 0 ? idx + 1 : idx - 1);
      startAuto();
    }, { passive: true });

    track.parentElement?.addEventListener("mouseenter", stopAuto);
    track.parentElement?.addEventListener("mouseleave", startAuto);
    window.addEventListener("resize", () => goTo(idx));

    goTo(0);
    startAuto();
  })();

  // Initialize
  applyRegion(currentRegion);
  applyLanguage(currentLang);
  renderRoute();
})();
