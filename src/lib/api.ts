const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers || {}),
    },
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || data.detail || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  health: () => request<{
    status: string;
    pythonService: string;
    nvidiaConfigured: boolean;
    binanceKeyConfigured: boolean;
  }>("/api/health"),

  ticker: (symbol: string) => request<{
    symbol: string;
    source: string;
    lastPrice: number;
    priceChangePercent: number;
    highPrice: number;
    lowPrice: number;
    volume: number;
  }>(`/api/market/ticker?symbol=${encodeURIComponent(symbol)}`),

  runBacktest: (body: Record<string, unknown>) =>
    request<any>("/api/backtest", { method: "POST", body: JSON.stringify(body) }),

  simulateOrderBook: (body: Record<string, unknown>) =>
    request<any>("/api/orderbook/simulate", { method: "POST", body: JSON.stringify(body) }),

  orderBookImpact: (body: Record<string, unknown>) =>
    request<any>("/api/orderbook/impact", { method: "POST", body: JSON.stringify(body) }),

  runRegression: (body: Record<string, unknown>) =>
    request<any>("/api/regression/run", { method: "POST", body: JSON.stringify(body) }),

  parseStrategy: (prompt: string) =>
    request<any>("/api/ai/parse-strategy", { method: "POST", body: JSON.stringify({ prompt }) }),

  analyzeWithNemotron: (kind: string, payload: unknown, question?: string) =>
    request<{ content: string; model: string; live: boolean }>("/api/ai/analyze", {
      method: "POST",
      body: JSON.stringify({ kind, payload, question }),
    }),

  listExperiments: () => request<{ experiments: any[] }>("/api/experiments"),
};

