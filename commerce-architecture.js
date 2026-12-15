/**
 * HarvOrigin Commerce & Creator Automation Adapter Layer
 * ------------------------------------------------------
 * Designed for seamless future activation on Cloudflare Workers / Node API
 * without refactoring the storefront UI.
 *
 * 1. Dual-Region Payment Routing:
 *    - US Domestic (USD): Stripe (Card / Apple Pay / Google Pay) + PayPal
 *    - CN Domestic (CNY): WeChat Pay (微信支付) + Alipay (支付宝)
 *
 * 2. Creator / KOL Sample & Affiliate Automation:
 *    - Emits structured JSON payloads ready for Webhook ingestion
 *      (Feishu/Lark Bitable, Zapier, n8n, TikTok Shop Affiliate, Douyin 精选联盟/小黄车 CRM).
 */
window.HARVORIGIN_COMMERCE = {
  config: {
    storeMode: "prelaunch", // switch to "live" once payment credentials are connected
    apiBaseUrl: "/api/v1",
    regions: {
      US: {
        code: "US",
        currency: "USD",
        symbol: "$",
        gateways: [
          { id: "stripe", label: "Stripe (Credit Card / Apple Pay)", endpoint: "/api/v1/checkout/stripe" },
          { id: "paypal", label: "PayPal Express", endpoint: "/api/v1/checkout/paypal" }
        ]
      },
      CN: {
        code: "CN",
        currency: "CNY",
        symbol: "¥",
        gateways: [
          { id: "wechat_pay", label: "WeChat Pay / 微信支付", endpoint: "/api/v1/checkout/wechat" },
          { id: "alipay", label: "Alipay / 支付宝", endpoint: "/api/v1/checkout/alipay" }
        ]
      }
    },
    catalog: {
      sku1: { id: "sku1", code: "SKU-01", priceUS: 128, priceCN: 890, img: "assets/sku1.jpg" },
      sku2: { id: "sku2", code: "SKU-02", priceUS: 118, priceCN: 820, img: "assets/sku2.jpg" },
      sku3: { id: "sku3", code: "SKU-03", priceUS: 98,  priceCN: 680, img: "assets/sku3.jpg" },
      sku4: { id: "sku4", code: "SKU-04", priceUS: 108, priceCN: 760, img: "assets/sku4.jpg" }
    },
    creatorAutomation: {
      webhookEndpoint: "/api/v1/creators/sample-request",
      autoApproveFollowerTier: ["50k-200k", "200k-1m", "1m+"]
    }
  },

  /**
   * Payment Session Adapter (ready to bind live backend endpoints)
   */
  async createCheckoutSession({ region, gatewayId, items, shipping }) {
    const payload = {
      region,
      currency: this.config.regions[region].currency,
      gateway: gatewayId,
      items,
      shipping,
      timestamp: new Date().toISOString()
    };

    if (this.config.storeMode === "prelaunch") {
      console.info("[HarvOrigin Payment Adapter · Pre-Launch Payload]", payload);
      return { ok: true, mode: "prelaunch", payload };
    }

    const gw = this.config.regions[region].gateways.find((g) => g.id === gatewayId);
    const res = await fetch(gw.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    return res.json();
  },

  /**
   * Creator / KOL Sample Application Automation Adapter
   */
  async submitCreatorSampleRequest(formData) {
    const fastTrack = this.config.creatorAutomation.autoApproveFollowerTier.includes(formData.followers);
    const payload = {
      event: "creator.sample_request.created",
      routing: fastTrack ? "FAST_TRACK_AUTO_REVIEW" : "STANDARD_REVIEW",
      creator: formData,
      timestamp: new Date().toISOString()
    };

    if (this.config.storeMode === "prelaunch") {
      console.info("[HarvOrigin Creator Automation Webhook Payload]", payload);
      return { ok: true, mode: "prelaunch", fastTrack, payload };
    }

    const res = await fetch(this.config.creatorAutomation.webhookEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    return res.json();
  }
};
