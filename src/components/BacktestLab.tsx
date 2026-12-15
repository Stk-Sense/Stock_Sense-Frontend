"use client";

import React, { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Sparkles, Play, TrendingUp } from "lucide-react";
import { api } from "@/lib/api";

interface Props {
  symbol: string;
  interval: string;
  onResult?: (res: any) => void;
}

export default function BacktestLab({ symbol, interval, onResult }: Props) {
  const [strategy, setStrategy] = useState("sma_crossover");
  const [initialCapital, setInitialCapital] = useState(10000);
  const [feeBps, setFeeBps] = useState(10);
  const [useObImpact, setUseObImpact] = useState(false);

  // Strategy params
  const [fastWindow, setFastWindow] = useState(10);
  const [slowWindow, setSlowWindow] = useState(30);
  const [rsiPeriod, setRsiPeriod] = useState(14);
  const [oversold, setOversold] = useState(30);
  const [overbought, setOverbought] = useState(70);
  const [bbPeriod, setBbPeriod] = useState(20);
  const [bbStd, setBbStd] = useState(2.0);

  // Nemotron NL parser
  const [nlPrompt, setNlPrompt] = useState("");
  const [nlInfo, setNlInfo] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  async function handleParsePrompt() {
    if (!nlPrompt.trim()) return;
    setError(null);
    try {
      const res = await api.parseStrategy(nlPrompt);
      const p = res.parsed;
      if (p.strategy) setStrategy(p.strategy);
      if (p.params?.fast_window) setFastWindow(Number(p.params.fast_window));
      if (p.params?.slow_window) setSlowWindow(Number(p.params.slow_window));
      if (p.params?.rsi_period) setRsiPeriod(Number(p.params.rsi_period));
      if (p.params?.oversold) setOversold(Number(p.params.oversold));
      if (p.params?.overbought) setOverbought(Number(p.params.overbought));
      if (p.params?.bb_period) setBbPeriod(Number(p.params.bb_period));
      if (p.params?.bb_std) setBbStd(Number(p.params.bb_std));
      setNlInfo(p.explanation || `Parsed by ${res.model}`);
    } catch (e: any) {
      setError(e.message);
    }
  }

  async function handleRun() {
    setLoading(true);
    setError(null);
    setAiAnalysis(null);
    try {
      const params =
        strategy === "sma_crossover"
          ? { fast_window: fastWindow, slow_window: slowWindow }
          : strategy === "rsi_reversion"
          ? { rsi_period: rsiPeriod, oversold, overbought }
          : strategy === "bollinger_reversion"
          ? { bb_period: bbPeriod, bb_std: bbStd }
          : {};

      const data = await api.runBacktest({
        symbol,
        interval,
        limit: 300,
        strategy,
        initial_capital: initialCapital,
        fee_bps: feeBps,
        use_order_book_impact: useObImpact,
        params,
      });
      setResult(data);
      onResult?.(data);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleAnalyze() {
    if (!result) return;
    setAiLoading(true);
    try {
      const res = await api.analyzeWithNemotron("backtest", {
        symbol: result.symbol,
        interval: result.interval,
        strategy: result.strategy,
        effective_slippage_bps: result.effective_slippage_bps,
        metrics: result.metrics,
      });
      setAiAnalysis(res.content);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setAiLoading(false);
    }
  }

  const chartData = (result?.equity_curve || []).map((p: any) => ({
    time: new Date(p.timestamp).toLocaleDateString(undefined, { month: "short", day: "numeric", hour: "2-digit" }),
    equity: p.equity,
    drawdown: p.drawdown_pct,
  }));

  return (
    <div className="space-y-6">
      {/* Nemotron NL-to-Strategy bar */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="flex items-center gap-2 text-sm font-medium text-emerald-400">
            <Sparkles className="h-4 w-4" />
            <span>Nemotron Strategy Parser</span>
          </div>
          <input
            type="text"
            value={nlPrompt}
            onChange={(e) => setNlPrompt(e.target.value)}
            placeholder='e.g. "Use RSI mean reversion buying below 30 and selling above 70"'
            className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
          />
          <button
            onClick={handleParsePrompt}
            className="rounded-lg bg-emerald-600/20 border border-emerald-500/40 px-4 py-2 text-sm font-medium text-emerald-300 hover:bg-emerald-600/30"
          >
            Parse with AI
          </button>
        </div>
        {nlInfo && <p className="mt-2 text-xs text-slate-400">{nlInfo}</p>}
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-800 bg-slate-900/60 p-5 md:grid-cols-4">
        <div>
          <label className="block text-xs text-slate-400 mb-1">Strategy</label>
          <select
            value={strategy}
            onChange={(e) => setStrategy(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
          >
            <option value="sma_crossover">SMA Crossover</option>
            <option value="rsi_reversion">RSI Mean Reversion</option>
            <option value="bollinger_reversion">Bollinger Bands Reversion</option>
            <option value="buy_and_hold">Buy & Hold (Benchmark)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs text-slate-400 mb-1">Initial Capital ($)</label>
          <input
            type="number"
            value={initialCapital}
            onChange={(e) => setInitialCapital(Number(e.target.value))}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs text-slate-400 mb-1">Fee (bps)</label>
          <input
            type="number"
            value={feeBps}
            onChange={(e) => setFeeBps(Number(e.target.value))}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
          />
        </div>

        <div className="flex items-end justify-between gap-2">
          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer pb-2">
            <input
              type="checkbox"
              checked={useObImpact}
              onChange={(e) => setUseObImpact(e.target.checked)}
              className="rounded border-slate-600 bg-slate-950 text-sky-500"
            />
            Order-Book Slippage
          </label>
          <button
            onClick={handleRun}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg bg-sky-600 px-5 py-2 text-sm font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
          >
            <Play className="h-4 w-4" />
            {loading ? "Running..." : "Run Backtest"}
          </button>
        </div>

        {/* Dynamic Strategy Params */}
        {strategy === "sma_crossover" && (
          <>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Fast SMA Window</label>
              <input type="number" value={fastWindow} onChange={(e) => setFastWindow(Number(e.target.value))} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm" />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Slow SMA Window</label>
              <input type="number" value={slowWindow} onChange={(e) => setSlowWindow(Number(e.target.value))} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm" />
            </div>
          </>
        )}
        {strategy === "rsi_reversion" && (
          <>
            <div>
              <label className="block text-xs text-slate-400 mb-1">RSI Period</label>
              <input type="number" value={rsiPeriod} onChange={(e) => setRsiPeriod(Number(e.target.value))} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm" />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Oversold (&lt;)</label>
              <input type="number" value={oversold} onChange={(e) => setOversold(Number(e.target.value))} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm" />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Overbought (&gt;)</label>
              <input type="number" value={overbought} onChange={(e) => setOverbought(Number(e.target.value))} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm" />
            </div>
          </>
        )}
        {strategy === "bollinger_reversion" && (
          <>
            <div>
              <label className="block text-xs text-slate-400 mb-1">BB Period</label>
              <input type="number" value={bbPeriod} onChange={(e) => setBbPeriod(Number(e.target.value))} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm" />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Std Dev Multiplier</label>
              <input type="number" step="0.1" value={bbStd} onChange={(e) => setBbStd(Number(e.target.value))} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm" />
            </div>
          </>
        )}
      </div>

      {error && <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 p-3 text-sm text-rose-300">{error}</div>}

      {result && (
        <>
          {/* Metrics */}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            {[
              { label: "Total Return", val: `${result.metrics.total_return_pct}%`, color: result.metrics.total_return_pct >= 0 ? "text-emerald-400" : "text-rose-400" },
              { label: "Buy & Hold", val: `${result.metrics.benchmark_return_pct}%`, color: "text-slate-200" },
              { label: "Sharpe Ratio", val: result.metrics.sharpe_ratio, color: "text-sky-400" },
              { label: "Max Drawdown", val: `${result.metrics.max_drawdown_pct}%`, color: "text-rose-400" },
              { label: "Win Rate / Trades", val: `${result.metrics.win_rate_pct}% (${result.metrics.total_trades})`, color: "text-amber-300" },
            ].map((m) => (
              <div key={m.label} className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                <div className="text-xs text-slate-400">{m.label}</div>
                <div className={`mt-1 text-xl font-bold ${m.color}`}>{m.val}</div>
              </div>
            ))}
          </div>

          {/* Equity Chart */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-sky-400" />
                <h3 className="text-sm font-semibold">
                  Equity Curve — {result.symbol} ({result.interval}) | Source: {result.dataSource} | Slippage: {result.effective_slippage_bps} bps
                </h3>
              </div>
              <button
                onClick={handleAnalyze}
                disabled={aiLoading}
                className="flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-600/20 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-600/30"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {aiLoading ? "Analyzing..." : "Critique with Nemotron"}
              </button>
            </div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="eqGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#38bdf8" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="time" stroke="#64748b" fontSize={11} minTickGap={30} />
                  <YAxis stroke="#64748b" fontSize={11} domain={["auto", "auto"]} />
                  <Tooltip contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", fontSize: 12 }} />
                  <Area type="monotone" dataKey="equity" stroke="#38bdf8" fillOpacity={1} fill="url(#eqGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {aiAnalysis && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-5">
              <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold text-emerald-300">
                <Sparkles className="h-4 w-4" /> NVIDIA Nemotron FYP Critique
              </h4>
              <pre className="whitespace-pre-wrap font-sans text-sm text-slate-200 leading-relaxed">{aiAnalysis}</pre>
            </div>
          )}

          {/* Recent Trades */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
            <h3 className="mb-3 text-sm font-semibold">Recent Trades ({result.trades.length})</h3>
            <div className="max-h-56 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="py-2">Entry Time</th>
                    <th className="py-2">Entry Price</th>
                    <th className="py-2">Exit Price</th>
                    <th className="py-2">PnL ($)</th>
                    <th className="py-2">Return (%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {result.trades.slice(-15).reverse().map((t: any, idx: number) => (
                    <tr key={idx}>
                      <td className="py-2 text-slate-300">{new Date(t.entry_timestamp).toLocaleString()}</td>
                      <td className="py-2">${t.entry_price}</td>
                      <td className="py-2">${t.exit_price}</td>
                      <td className={`py-2 font-medium ${t.pnl >= 0 ? "text-emerald-400" : "text-rose-400"}`}>${t.pnl}</td>
                      <td className={`py-2 ${t.return_pct >= 0 ? "text-emerald-400" : "text-rose-400"}`}>{t.return_pct}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

