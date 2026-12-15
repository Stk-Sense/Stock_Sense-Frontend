"use client";

import React, { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BrainCircuit, Play, Sparkles } from "lucide-react";
import { api } from "@/lib/api";

interface Props {
  symbol: string;
  interval: string;
  onResult?: (res: any) => void;
}

export default function RegressionLab({ symbol, interval, onResult }: Props) {
  const [limit, setLimit] = useState(400);
  const [testRatio, setTestRatio] = useState(0.2);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  async function handleRun() {
    setLoading(true);
    setError(null);
    setAiAnalysis(null);
    try {
      const data = await api.runRegression({ symbol, interval, limit, test_ratio: testRatio });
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
      const res = await api.analyzeWithNemotron("regression", {
        symbol: result.symbol,
        interval: result.interval,
        train_samples: result.train_samples,
        test_samples: result.test_samples,
        metrics: result.metrics,
        next_forecasts: result.next_forecasts,
        top_features: result.feature_importance?.slice(0, 5),
      });
      setAiAnalysis(res.content);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setAiLoading(false);
    }
  }

  const predData = (result?.predictions || []).map((p: any) => ({
    time: new Date(p.timestamp).toLocaleDateString(undefined, { month: "short", day: "numeric", hour: "2-digit" }),
    actual: p.actual_close,
    linear: p.linear_close,
    ridge: p.ridge_close,
    rf: p.random_forest_close,
  }));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-800 bg-slate-900/60 p-5 md:grid-cols-3">
        <div>
          <label className="block text-xs text-slate-400 mb-1">Candle History Limit</label>
          <input type="number" min={100} max={1000} value={limit} onChange={(e) => setLimit(Number(e.target.value))} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1">Chronological Test Split Ratio</label>
          <input type="number" step="0.05" min={0.1} max={0.4} value={testRatio} onChange={(e) => setTestRatio(Number(e.target.value))} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm" />
        </div>
        <div className="flex items-end justify-end">
          <button
            onClick={handleRun}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg bg-sky-600 px-5 py-2 text-sm font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
          >
            <Play className="h-4 w-4" />
            {loading ? "Training Models..." : "Train & Predict"}
          </button>
        </div>
      </div>

      {error && <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 p-3 text-sm text-rose-300">{error}</div>}

      {result && (
        <>
          {/* Next Candle Forecast */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
              <div className="text-xs text-slate-400">Latest Close ({result.symbol})</div>
              <div className="mt-1 text-xl font-bold text-slate-100">${result.last_close}</div>
              <div className="mt-1 text-xs text-slate-500">
                Train: {result.train_samples} | Test: {result.test_samples}
              </div>
            </div>
            {(["linear", "ridge", "random_forest"] as const).map((m) => {
              const f = result.next_forecasts[m];
              return (
                <div key={m} className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                  <div className="text-xs uppercase text-slate-400">{m.replace("_", " ")} Next Forecast</div>
                  <div className="mt-1 text-xl font-bold text-sky-300">${f.predicted_close}</div>
                  <div className={`mt-1 text-xs font-medium ${f.predicted_return_pct >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                    {f.predicted_return_pct >= 0 ? "+" : ""}
                    {f.predicted_return_pct}% expected return
                  </div>
                </div>
              );
            })}
          </div>

          {/* Model Comparison Table */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <BrainCircuit className="h-4 w-4 text-sky-400" />
                Out-of-Sample Regression Metrics ({result.dataSource})
              </h3>
              <button
                onClick={handleAnalyze}
                disabled={aiLoading}
                className="flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-600/20 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-600/30"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {aiLoading ? "Analyzing..." : "Critique with Nemotron"}
              </button>
            </div>
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800 text-xs text-slate-400">
                <tr>
                  <th className="py-2">Model</th>
                  <th className="py-2">RMSE (Return)</th>
                  <th className="py-2">MAE (Return)</th>
                  <th className="py-2">R² Score</th>
                  <th className="py-2">Directional Accuracy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-xs">
                {(["linear", "ridge", "random_forest"] as const).map((m) => (
                  <tr key={m}>
                    <td className="py-2.5 font-semibold uppercase text-slate-200">{m.replace("_", " ")}</td>
                    <td className="py-2.5">{result.metrics[m].rmse}</td>
                    <td className="py-2.5">{result.metrics[m].mae}</td>
                    <td className="py-2.5">{result.metrics[m].r2}</td>
                    <td className="py-2.5 font-semibold text-emerald-400">{result.metrics[m].directional_accuracy_pct}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {aiAnalysis && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-5">
              <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold text-emerald-300">
                <Sparkles className="h-4 w-4" /> NVIDIA Nemotron Model Critique
              </h4>
              <pre className="whitespace-pre-wrap font-sans text-sm text-slate-200 leading-relaxed">{aiAnalysis}</pre>
            </div>
          )}

          {/* Predicted vs Actual + Feature Importance */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
              <h3 className="mb-4 text-sm font-semibold">Test Set: Actual vs. Predicted Close</h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={predData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="time" stroke="#64748b" fontSize={10} minTickGap={25} />
                    <YAxis stroke="#64748b" fontSize={11} domain={["auto", "auto"]} />
                    <Tooltip contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", fontSize: 12 }} />
                    <Legend />
                    <Line type="monotone" dataKey="actual" name="Actual" stroke="#e2e8f0" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="ridge" name="Ridge" stroke="#38bdf8" strokeWidth={1.5} dot={false} />
                    <Line type="monotone" dataKey="rf" name="Random Forest" stroke="#10b981" strokeWidth={1.5} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
              <h3 className="mb-4 text-sm font-semibold">Random Forest Feature Importance</h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={result.feature_importance} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis type="number" stroke="#64748b" fontSize={11} />
                    <YAxis dataKey="feature" type="category" stroke="#94a3b8" fontSize={11} width={95} />
                    <Tooltip contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", fontSize: 12 }} />
                    <Bar dataKey="importance" fill="#38bdf8" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

