// src/pages/ReportPage.tsx
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  runPagespeed,
  type PagespeedStrategy,
  type PerformanceMetrics,
} from "../services/performance/pagespeed";

function msToSec(ms: number | null) {
  if (ms == null) return "—";
  return `${(ms / 1000).toFixed(2)}s`;
}

function MetricCard({
  title,
  value,
  good,
}: {
  title: string;
  value: string;
  good: boolean;
}) {
  return (
    <div
      style={{
        padding: 14,
        borderRadius: 14,
        border: `1px solid ${
          good ? "rgba(34,197,94,.55)" : "rgba(239,68,68,.55)"
        }`,
        background: "rgba(255,255,255,0.04)",
        minHeight: 76,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
      }}
    >
      <div style={{ fontSize: 12, opacity: 0.75 }}>{title}</div>
      <div style={{ fontSize: 22, fontWeight: 800, marginTop: 6 }}>{value}</div>
    </div>
  );
}

export default function ReportPage() {
  const [params] = useSearchParams();
  const url = params.get("url") ?? "";

  const [strategy, setStrategy] = useState<PagespeedStrategy>("mobile");

  const isValidUrl = useMemo(() => {
    try {
      return Boolean(new URL(url));
    } catch {
      return false;
    }
  }, [url]);

  // ключ берём из env (в ReportPage он нужен только чтобы показать предупреждение)
  const apiKey = import.meta.env.VITE_PAGESPEED_API_KEY as string | undefined;
  const hasKey = Boolean(apiKey);

  const query = useQuery<PerformanceMetrics>({
    queryKey: ["pagespeed", url, strategy],
    enabled: isValidUrl,
    queryFn: () => runPagespeed(url, strategy),
    staleTime: 60_000,
    retry: 1,
  });

  const data = query.data;

  const scoreGood = (score: number) => score >= 90;
  const lcpGood = (ms: number | null) => ms != null && ms <= 2500;
  const fcpGood = (ms: number | null) => ms != null && ms <= 1800;
  const clsGood = (v: number | null) => v != null && v <= 0.1;
  const ttiGood = (ms: number | null) => ms != null && ms <= 3800;
  const siGood = (ms: number | null) => ms != null && ms <= 3400;

  return (
    <div style={{ padding: 24, maxWidth: 1100, margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
        <div>
          <div style={{ fontSize: 28, fontWeight: 900 }}>Report</div>
          <div style={{ opacity: 0.75, marginTop: 6, wordBreak: "break-all" }}>
            {url || "—"}
          </div>
          <div style={{ marginTop: 10 }}>
            <Link to="/" style={{ color: "inherit", opacity: 0.85 }}>
              ← Back
            </Link>
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
          <button
            onClick={() => setStrategy("mobile")}
            style={{
              padding: "10px 14px",
              borderRadius: 999,
              border: "1px solid rgba(255,255,255,0.12)",
              background:
                strategy === "mobile"
                  ? "rgba(59,130,246,.25)"
                  : "rgba(255,255,255,0.04)",
              color: "inherit",
              cursor: "pointer",
            }}
          >
            Mobile
          </button>
          <button
            onClick={() => setStrategy("desktop")}
            style={{
              padding: "10px 14px",
              borderRadius: 999,
              border: "1px solid rgba(255,255,255,0.12)",
              background:
                strategy === "desktop"
                  ? "rgba(59,130,246,.25)"
                  : "rgba(255,255,255,0.04)",
              color: "inherit",
              cursor: "pointer",
            }}
          >
            Desktop
          </button>
          <button
            onClick={() => query.refetch()}
            style={{
              padding: "10px 14px",
              borderRadius: 999,
              border: "1px solid rgba(255,255,255,0.12)",
              background: "rgba(255,255,255,0.04)",
              color: "inherit",
              cursor: "pointer",
            }}
          >
            Refresh
          </button>
        </div>
      </div>

      {!isValidUrl && (
        <div
          style={{
            marginTop: 18,
            padding: 14,
            borderRadius: 14,
            border: "1px solid rgba(239,68,68,.45)",
            background: "rgba(239,68,68,.08)",
          }}
        >
          Некорректный URL. Вернись назад и введи ссылку вида https://example.com
        </div>
      )}

      {!hasKey && (
        <div
          style={{
            marginTop: 18,
            padding: 14,
            borderRadius: 14,
            border: "1px solid rgba(250,204,21,.55)",
            background: "rgba(250,204,21,.08)",
            opacity: 0.95,
          }}
        >
          ⚠️ API key не задан. Можно работать и без него, но будут лимиты.
          Добавь <b>VITE_PAGESPEED_API_KEY</b> в <b>.env</b> (и перезапусти dev
          сервер).
        </div>
      )}

      {query.isLoading && (
        <div style={{ marginTop: 18, opacity: 0.85 }}>Loading…</div>
      )}

      {query.isError && (
        <div
          style={{
            marginTop: 18,
            padding: 14,
            borderRadius: 14,
            border: "1px solid rgba(239,68,68,.45)",
            background: "rgba(239,68,68,.08)",
          }}
        >
          <div style={{ fontWeight: 800, marginBottom: 8 }}>Ошибка запроса</div>
          <pre style={{ margin: 0, whiteSpace: "pre-wrap", opacity: 0.9 }}>
            {String((query.error as Error)?.message ?? query.error)}
          </pre>
        </div>
      )}

      {data && (
        <div
          style={{
            marginTop: 18,
            display: "grid",
            gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
            gap: 12,
          }}
        >
          <MetricCard
            title="Performance Score"
            value={`${data.score}/100`}
            good={scoreGood(data.score)}
          />
          <MetricCard title="LCP" value={msToSec(data.lcpMs)} good={lcpGood(data.lcpMs)} />
          <MetricCard title="FCP" value={msToSec(data.fcpMs)} good={fcpGood(data.fcpMs)} />
          <MetricCard title="CLS" value={data.cls == null ? "—" : String(data.cls)} good={clsGood(data.cls)} />
          <MetricCard title="TTI" value={msToSec(data.ttiMs)} good={ttiGood(data.ttiMs)} />
          <MetricCard title="Speed Index" value={msToSec(data.speedIndexMs)} good={siGood(data.speedIndexMs)} />
        </div>
      )}
    </div>
  );
}