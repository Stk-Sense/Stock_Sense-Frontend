"use client";

import React, { useEffect, useState } from "react";
import { Activity, BrainCircuit, FileText, Layers, TrendingUp } from "lucide-react";
import { api } from "@/lib/api";
import BacktestLab from "@/components/BacktestLab";
import OrderBookLab from "@/components/OrderBookLab";
import RegressionLab from "@/components/RegressionLab";
import ReportAssistant from "@/components/ReportAssistant";

type Tab = "backtest" | "orderbook" | "regression" | "report";

export default function HomePage() {
  const [tab, setTab] = useState<Tab>("backtest");
  const [symbol, setSymbol] = useState("BTCUSDT");
  const [interval, setIntervalVal] = useState("1h");
  const [health, setHealth] = useState<any>(null);
  const [ticker, setTicker] = useState<any>(null);
  const [latestContext, setLatestContext] = useState<Record<string, unknown>>({});

  useEffect(() => {
    api.health().then(setHealth).catch(() => setHealth(null));
  }, []);

  useEffect(() => {
    api.ticker(symbol).then(setTicker).catch(() => setTicker(null));
  }, [symbol]);

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: "backtest", label: "1. Backtesting", icon: <TrendingUp className="h-4 w-4" /> },
    { id: "orderbook", label: "2. Order Book Sim", icon: <Layers className="h-4 w-4" /> },
    { id: "regression", label: "3. Regression ML", icon: <BrainCircuit className="h-4 w-4" /> },
    { id: "report", label: "4. Nemotron & Report", icon: <FileText className="h-4 w-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100">
      {/* Top Bar */}
      <header className="border-b border-slate-800 bg-slate-950/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-sky-400" />
              <h1 className="text-lg font-bold tracking-tight">StockSense FYP Lab</h1>
            </div>
            <p className="text-xs text-slate-400">
              Next.js + Express.js + Python FastAPI • Binance Spot + NVIDIA Nemotron
            </p>
          </div>

          {/* Market Selector + Status Pills */}
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={symbol}
              onChange={(e) => setSymbol(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm font-medium"
            >
              <option value="BTCUSDT">BTC/USDT</option>
              <option value="ETHUSDT">ETH/USDT</option>
              <option value="SOLUSDT">SOL/USDT</option>
              <option value="BNBUSDT">BNB/USDT</option>
            </select>

            <select
              value={interval}
              onChange={(e) => setIntervalVal(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm font-medium"
            >
              <option value="15m">15m</option>
              <option value="1h">1h</option>
              <option value="4h">4h</option>
              <option value="1d">1d</option>
            </select>

            {ticker && (
              <div className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs">
                <span className="text-slate-400 mr-1.5">{ticker.symbol}:</span>
                <span className="font-bold text-slate-100">${ticker.lastPrice}</span>
                <span className={`ml-2 ${ticker.priceChangePercent >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                  {ticker.priceChangePercent >= 0 ? "+" : ""}
                  {ticker.priceChangePercent}%
                </span>
              </div>
            )}

            <div className="flex items-center gap-2 text-[11px]">
              <span className={`rounded-full px-2.5 py-1 border ${health?.pythonService === "connected" ? "border-emerald-500/40 bg-emerald-950/40 text-emerald-300" : "border-rose-500/40 bg-rose-950/40 text-rose-300"}`}>
                Python: {health?.pythonService || "offline"}
              </span>
              <span className={`rounded-full px-2.5 py-1 border ${health?.nvidiaConfigured ? "border-emerald-500/40 bg-emerald-950/40 text-emerald-300" : "border-amber-500/40 bg-amber-950/40 text-amber-300"}`}>
                Nemotron: {health?.nvidiaConfigured ? "live" : "key needed"}
              </span>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto flex max-w-7xl gap-2 px-6 pb-3 overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
                tab === t.id
                  ? "bg-sky-600 text-white"
                  : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-6 py-6">
        {tab === "backtest" && (
          <BacktestLab
            symbol={symbol}
            interval={interval}
            onResult={(r) => setLatestContext((prev) => ({ ...prev, backtest: r.metrics }))}
          />
        )}
        {tab === "orderbook" && (
          <OrderBookLab
            symbol={symbol}
            onResult={(r) => setLatestContext((prev) => ({ ...prev, orderbook: r.test_order_execution }))}
          />
        )}
        {tab === "regression" && (
          <RegressionLab
            symbol={symbol}
            interval={interval}
            onResult={(r) => setLatestContext((prev) => ({ ...prev, regression: r.metrics }))}
          />
        )}
        {tab === "report" && <ReportAssistant latestContext={latestContext} />}
      </main>
    </div>
  );
}

