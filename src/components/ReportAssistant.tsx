"use client";

import React, { useEffect, useState } from "react";
import { FileText, RefreshCw, Sparkles } from "lucide-react";
import { api } from "@/lib/api";

interface Props {
  latestContext: Record<string, unknown>;
}

export default function ReportAssistant({ latestContext }: Props) {
  const [question, setQuestion] = useState(
    "Summarize my latest backtest, order book simulation, and regression results for Chapter 5 (Experimental Evaluation) of my Final Year Project report."
  );
  const [answer, setAnswer] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [experiments, setExperiments] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function loadHistory() {
    try {
      const res = await api.listExperiments();
      setExperiments(res.experiments || []);
    } catch {
      // ignore if backend not up yet
    }
  }

  useEffect(() => {
    loadHistory();
  }, []);

  async function handleAsk() {
    setLoading(true);
    setError(null);
    try {
      const res = await api.analyzeWithNemotron(
        "custom",
        { latestContext, recentExperiments: experiments.slice(0, 6) },
        question
      );
      setAnswer(res.content);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Nemotron Report Copilot */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-emerald-400">
          <Sparkles className="h-4 w-4" />
          <span>NVIDIA Nemotron FYP Report Copilot</span>
        </div>
        <textarea
          rows={3}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
        />
        <div className="flex justify-end">
          <button
            onClick={handleAsk}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" />
            {loading ? "Generating..." : "Ask Nemotron"}
          </button>
        </div>

        {error && <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 p-3 text-sm text-rose-300">{error}</div>}

        {answer && (
          <div className="rounded-lg border border-emerald-500/30 bg-slate-950 p-4">
            <pre className="whitespace-pre-wrap font-sans text-sm text-slate-200 leading-relaxed">{answer}</pre>
          </div>
        )}
      </div>

      {/* Saved Experiment History */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <FileText className="h-4 w-4 text-sky-400" />
            Saved Experiment Log (For FYP Report Tables)
          </h3>
          <button
            onClick={loadHistory}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>
        {experiments.length === 0 ? (
          <p className="text-xs text-slate-500">No experiments recorded yet. Run a Backtest, Order Book simulation, or Regression model to log results.</p>
        ) : (
          <div className="max-h-72 overflow-y-auto space-y-2">
            {experiments.map((exp) => (
              <div key={exp.id} className="rounded-lg border border-slate-800 bg-slate-950 p-3 text-xs">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-semibold uppercase text-sky-400">
                    {exp.type} — {exp.symbol}
                  </span>
                  <span className="text-slate-500">{new Date(exp.createdAt).toLocaleString()}</span>
                </div>
                <pre className="overflow-x-auto text-[11px] text-slate-300">{JSON.stringify(exp.summary, null, 2)}</pre>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

