export type PagespeedStrategy = "mobile" | "desktop";

export type PerformanceMetrics = {
  score: number; // 0..100
  lcpMs: number | null;
  fcpMs: number | null;
  cls: number | null;
  ttiMs: number | null;
  speedIndexMs: number | null;
};

const PAGESPEED_API =
  "https://www.googleapis.com/pagespeedonline/v5/runPagespeed";

function toNumber(v: unknown): number | null {
  const n = typeof v === "string" ? Number(v) : typeof v === "number" ? v : NaN;
  return Number.isFinite(n) ? n : null;
}

export async function runPagespeed(
  url: string,
  strategy: PagespeedStrategy
): Promise<PerformanceMetrics> {
  const apiKey = import.meta.env.VITE_PAGESPEED_API_KEY as string | undefined;

  const qs = new URLSearchParams({
    url,
    strategy,
    category: "performance",
  });

  if (apiKey) qs.set("key", apiKey);

  const res = await fetch(`${PAGESPEED_API}?${qs.toString()}`);
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`PageSpeed error ${res.status}: ${text.slice(0, 200)}`);
  }

  const data = await res.json();

  const lighthouse = data?.lighthouseResult;
  const categories = lighthouse?.categories;
  const audits = lighthouse?.audits;

  const score01 = toNumber(categories?.performance?.score);
  const score = score01 === null ? 0 : Math.round(score01 * 100);

  const lcpMs = toNumber(audits?.["largest-contentful-paint"]?.numericValue);
  const fcpMs = toNumber(audits?.["first-contentful-paint"]?.numericValue);
  const cls = toNumber(audits?.["cumulative-layout-shift"]?.numericValue);
  const ttiMs = toNumber(audits?.["interactive"]?.numericValue);
  const speedIndexMs = toNumber(audits?.["speed-index"]?.numericValue);

  return { score, lcpMs, fcpMs, cls, ttiMs, speedIndexMs };
}