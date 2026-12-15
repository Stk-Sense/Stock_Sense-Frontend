import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "StockSense — Quant Backtesting, Order Book & Regression Lab",
  description: "Final Year Project: Backtesting, Limit Order Book Simulation, Regression Prediction & NVIDIA Nemotron Copilot",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#090d16] text-slate-100 antialiased">{children}</body>
    </html>
  );
}

