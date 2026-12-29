"use client";

import { useEffect } from "react";

const VENDOR = "https://www.googletagmanager.com/gtag/js?id=";
const CLARITY = "https://www.clarity.ms/tag/";
const GTM = "https://www.googletagmanager.com/gtm.js?id=";
const BEACON = "https://static.cloudflareinsights.com/beacon.min.js";

type AnalyticsTagsConfig = {
  ga4?: string;
  gtm?: string;
  clarity?: string;
  cloudflare?: string;
  plausible?: { src?: string; domain?: string };
};

type DataLayer = { push: (...items: unknown[]) => void };
type Gtag = (...args: unknown[]) => void;
type ClarityFn = ((...args: unknown[]) => void) & { q?: unknown[][] };

declare global {
  interface Window {
    dataLayer?: DataLayer;
    gtag?: Gtag;
    clarity?: ClarityFn;
  }
}

function add(src: string, attrs?: Record<string, string>) {
  const el = document.createElement("script");
  el.src = src;
  el.async = true;
  if (attrs) {
    for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
  }
  document.head.appendChild(el);
}

function mount(cfg: AnalyticsTagsConfig) {
  if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
  const marker = "data-shipsite-analytics";
  if (document.documentElement.hasAttribute(marker)) return;
  document.documentElement.setAttribute(marker, "1");

  const ga4 = typeof cfg.ga4 === "string" ? cfg.ga4.trim() : "";
  if (ga4) {
    window.dataLayer = window.dataLayer || { push(...items: unknown[]) { return items.length; } };
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer?.push(args);
    };
    window.gtag("js", new Date());
    window.gtag("config", ga4);
    add(`${VENDOR}${encodeURIComponent(ga4)}`);
  }

  const clarity = typeof cfg.clarity === "string" ? cfg.clarity.trim() : "";
  if (clarity) {
    window.clarity =
      window.clarity ||
      function clarityQueue(...args: unknown[]) {
        const q = window.clarity?.q ?? [];
        q.push(args);
        if (window.clarity) window.clarity.q = q;
      };
    add(`${CLARITY}${encodeURIComponent(clarity)}`);
  }

  const gtm = typeof cfg.gtm === "string" ? cfg.gtm.trim() : "";
  if (gtm) {
    window.dataLayer = window.dataLayer || { push(...items: unknown[]) { return items.length; } };
    window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
    add(`${GTM}${encodeURIComponent(gtm)}`);
  }

  const cloudflare = typeof cfg.cloudflare === "string" ? cfg.cloudflare.trim() : "";
  if (cloudflare) {
    add(BEACON, { defer: "", "data-cf-beacon": JSON.stringify({ token: cloudflare }) });
  }

  const plausible = cfg.plausible;
  const src = typeof plausible?.src === "string" ? plausible.src.trim() : "";
  const domain = typeof plausible?.domain === "string" ? plausible.domain.trim() : "";
  if (src && domain) {
    try {
      if (new URL(src).protocol === "https:") add(src, { defer: "", "data-domain": domain });
    } catch {
      /* skip an unparseable address */
    }
  }
}

/** Production-only measurement loader. Renders nothing; appends each configured tag once. */
export function AnalyticsTags() {
  useEffect(() => {
    void import("../lib/site-config.json").then((mod) => {
      const tags = (mod.default as { analyticsTags?: AnalyticsTagsConfig }).analyticsTags;
      if (tags) mount(tags);
    });
  }, []);
  return null;
}
