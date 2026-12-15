"use client";

import React, { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Layers, Play } from "lucide-react";
import { api } from "@/lib/api";

interface Props {
  symbol: string;
  onResult?: (res: any) => void;
}

export default function OrderBookLab({ symbol, onResult }: Props) {
  const [steps, setSteps] = useState(40);
  const [testSide, setTestSide] = useState<"buy" | "sell">("buy");
  const [testQty, setTestQty] = useState(2.5);
  const [useLiveDepth, setUseLiveDepth] = useState(true);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [simResult, setSimResult] = useState<any>(null);
  const [impactResult, setImpactResult] = useState<any>(null);

  async function handleSimulate() {
    setLoading(true);
    setError(null);
    try {
      const [sim, imp] = await Promise.all([
        api.simulateOrderBook({
          symbol,
          useLiveDepth,
          steps,
          test_order_side: testSide,
          test_order_qty: testQty,
        }),
        api.orderBookImpact({
          symbol,
          side: testSide,
          sizes: [0.1, 0.5, 1.0, 2.5, 5.0, 10.0, 25.0],
        }),
      ]);
      setSimResult(sim);
      setImpactResult(imp);
      onResult?.(sim);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  const snap = simResult?.post_simulation_snapshot;
  const depthChartData = snap
    ? [
        ...snap.bids
          .slice()
          .reverse()
          .map((b: any) => ({ price: b.price, bidCum: b.cumulative, askCum: null })),
        ...snap.asks.map((a: any) => ({ price: a.price, bidCum: null, askCum: a.cumulative })),
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-800 bg-slate-900/60 p-5 md:grid-cols-5">
        <div>
          <label className="block text-xs text-slate-400 mb-1">Simulation Steps</label>
          <input type="number" value={steps} onChange={(e) => setSteps(Number(e.target.value))} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1">Test Order Side</label>
          <select value={testSide} onChange={(e) => setTestSide(e.target.value as "buy" | "sell")} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm">
            <option value="buy">Market BUY</option>
            <option value="sell">Market SELL</option>
          </select>
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1">Test Order Qty</label>
          <input type="number" step="0.1" value={testQty} onChange={(e) => setTestQty(Number(e.target.value))} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm" />
        </div>
        <div className="flex items-end pb-2">
          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input type="checkbox" checked={useLiveDepth} onChange={(e) => setUseLiveDepth(e.target.checked)} className="rounded border-slate-600 bg-slate-950" />
            Seed from Live Binance L2
          </label>
        </div>
        <div className="flex items-end justify-end">
          <button
            onClick={handleSimulate}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg bg-sky-600 px-5 py-2 text-sm font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
          >
            <Play className="h-4 w-4" />
            {loading ? "Simulating..." : "Simulate LOB"}
          </button>
        </div>
      </div>

      {error && <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 p-3 text-sm text-rose-300">{error}</div>}

      {simResult && (
        <>
          {/* Execution Summary */}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            {[
              { label: "Mid Price", val: `$${snap.mid_price}` },
              { label: "Spread", val: `$${snap.spread}` },
              { label: "Order Book Imbalance", val: snap.obi },
              { label: "Test Order Slippage", val: `${simResult.test_order_execution.slippage_bps} bps` },
              { label: "Fill Ratio", val: `${simResult.test_order_execution.fill_ratio_pct}%` },
            ].map((m) => (
              <div key={m.label} className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                <div className="text-xs text-slate-400">{m.label}</div>
                <div className="mt-1 text-xl font-bold text-sky-300">{m.val}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Cumulative Depth Chart */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
              <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold">
                <Layers className="h-4 w-4 text-emerald-400" />
                Simulated L2 Order Book Depth ({simResult.dataSource})
              </h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={depthChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="price" stroke="#64748b" fontSize={10} />
                    <YAxis stroke="#64748b" fontSize={11} />
                    <Tooltip contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", fontSize: 12 }} />
                    <Bar dataKey="bidCum" name="Bid Depth" fill="#10b981" />
                    <Bar dataKey="askCum" name="Ask Depth" fill="#f43f5e" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Market Impact / Slippage Curve */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
              <h3 className="mb-4 text-sm font-semibold">Market Impact Curve (Slippage bps vs Order Size)</h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={impactResult?.impact_curve || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="order_size" stroke="#64748b" fontSize={11} />
                    <YAxis stroke="#64748b" fontSize={11} />
                    <Tooltip contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", fontSize: 12 }} />
                    <Line type="monotone" dataKey="slippage_bps" name="Slippage (bps)" stroke="#f59e0b" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* OBI Timeline */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
            <h3 className="mb-4 text-sm font-semibold">Order Book Imbalance (OBI) Across Simulation Steps</h3>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={simResult.timeline}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="step" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} domain={[-1, 1]} />
                  <Tooltip contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", fontSize: 12 }} />
                  <Line type="monotone" dataKey="obi" name="OBI" stroke="#38bdf8" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

