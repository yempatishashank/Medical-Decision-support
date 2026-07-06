"use client";

import React, { useEffect, useState } from "react";
import { Users, ClipboardList, AlertTriangle, Activity, FileText, ChevronRight, RefreshCw } from "lucide-react";
import Link from "next/link";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, PieChart, Pie, Cell } from "recharts";

type AnalysisItem = {
  id: number;
  patient_name: string;
  age: number;
  gender: string;
  status: string;
  risk_level: string;
  pdf_report_path: string | null;
  created_at: string;
  completed_at: string | null;
};

export default function Dashboard() {
  const [history, setHistory] = useState<AnalysisItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/history");
      if (res.ok) {
        const data = await res.json();
        setHistory(data);
      }
    } catch (err) {
      console.error("Error fetching analysis history:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  // Compute metrics
  const totalPatients = new Set(history.map((h) => h.patient_name)).size;
  const todayAnalyses = history.filter((h) => {
    const today = new Date().toDateString();
    return new Date(h.created_at).toDateString() === today;
  }).length;
  
  const highRiskPatients = history.filter((h) => h.risk_level === "High" || h.risk_level === "Critical").length;
  
  // Calculate average risk score
  const riskWeights: Record<string, number> = { "Low": 1, "Moderate": 2, "High": 3, "Critical": 4 };
  const completedAnalyses = history.filter((h) => h.status === "completed" && h.risk_level !== "Unknown");
  const averageRiskWeight = completedAnalyses.length
    ? completedAnalyses.reduce((acc, curr) => acc + (riskWeights[curr.risk_level] || 1), 0) / completedAnalyses.length
    : 0;

  const getRiskLabel = (weight: number) => {
    if (weight <= 1.5) return "Low";
    if (weight <= 2.5) return "Moderate";
    if (weight <= 3.5) return "High";
    return "Critical";
  };

  const averageRisk = getRiskLabel(averageRiskWeight);

  // Prepare chart data (analyses over time)
  const last7DaysData = Array.from({ length: 7 }).map((_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dateString = date.toDateString();
    const count = history.filter((h) => new Date(h.created_at).toDateString() === dateString).length;
    return {
      day: date.toLocaleDateString("en-US", { weekday: "short" }),
      Analyses: count,
    };
  }).reverse();

  // Prepare Pie Chart data
  const riskCounts = { Low: 0, Moderate: 0, High: 0, Critical: 0 };
  completedAnalyses.forEach((h) => {
    if (h.risk_level in riskCounts) {
      riskCounts[h.risk_level as keyof typeof riskCounts]++;
    }
  });

  const pieData = [
    { name: "Low", value: riskCounts.Low, color: "#10b981" },
    { name: "Moderate", value: riskCounts.Moderate, color: "#f59e0b" },
    { name: "High", value: riskCounts.High, color: "#ef4444" },
    { name: "Critical", value: riskCounts.Critical, color: "#7f1d1d" },
  ].filter(d => d.value > 0);

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">Clinical Dashboard</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Real-time patient monitoring and automated clinical decisions support analytics.</p>
        </div>
        <button
          onClick={fetchHistory}
          className="flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Widgets */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        {/* Total Patients */}
        <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-sm flex items-center gap-5">
          <div className="p-3 bg-sky-500/10 dark:bg-sky-500/5 text-sky-500 rounded-xl">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Patients</span>
            <h3 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mt-0.5">{totalPatients}</h3>
          </div>
        </div>

        {/* Today's Analyses */}
        <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-sm flex items-center gap-5">
          <div className="p-3 bg-emerald-500/10 dark:bg-emerald-500/5 text-emerald-500 rounded-xl">
            <ClipboardList className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Today's Analyses</span>
            <h3 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mt-0.5">{todayAnalyses}</h3>
          </div>
        </div>

        {/* High Risk Patients */}
        <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-sm flex items-center gap-5">
          <div className="p-3 bg-rose-500/10 dark:bg-rose-500/5 text-rose-500 rounded-xl">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">High/Critical Risk</span>
            <h3 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mt-0.5">{highRiskPatients}</h3>
          </div>
        </div>

        {/* Average Risk */}
        <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-sm flex items-center gap-5">
          <div className="p-3 bg-amber-500/10 dark:bg-amber-500/5 text-amber-500 rounded-xl">
            <Activity className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Avg Risk Index</span>
            <h3 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mt-0.5">{averageRisk || "None"}</h3>
          </div>
        </div>

        {/* Recent Reports count */}
        <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-sm flex items-center gap-5">
          <div className="p-3 bg-teal-500/10 dark:bg-teal-500/5 text-teal-500 rounded-xl">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Reports</span>
            <h3 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mt-0.5">{completedAnalyses.length}</h3>
          </div>
        </div>
      </div>

      {/* Analytics charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Trend Area Chart */}
        <div className="lg:col-span-2 p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-sm">
          <h4 className="text-base font-bold text-slate-800 dark:text-slate-100 mb-4 uppercase tracking-wide">Analysis Ingestion Trend (Last 7 Days)</h4>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={last7DaysData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorAnalyses" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0284c7" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#0284c7" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="day" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                <Tooltip contentStyle={{ background: "#0f172a", border: "none", borderRadius: "12px", color: "#fff" }} />
                <Area type="monotone" dataKey="Analyses" stroke="#0284c7" strokeWidth={2} fillOpacity={1} fill="url(#colorAnalyses)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Risk Distribution Pie Chart */}
        <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-sm">
          <h4 className="text-base font-bold text-slate-800 dark:text-slate-100 mb-4 uppercase tracking-wide">Risk Stratification Breakout</h4>
          <div className="h-64 w-full flex items-center justify-center">
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value, name) => [`${value} Patients`, name]} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-sm text-slate-400 dark:text-slate-500">No risk data recorded yet. Run a new analysis.</div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Analyses list */}
      <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-sm">
        <div className="flex justify-between items-center mb-6">
          <h4 className="text-base font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wide">Recent Support Actions</h4>
          <Link href="/history" className="text-sm font-semibold text-primary hover:underline flex items-center gap-1">
            View All History
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                <th className="pb-3 font-semibold">Patient Name</th>
                <th className="pb-3 font-semibold">Age / Gender</th>
                <th className="pb-3 font-semibold">Risk Level</th>
                <th className="pb-3 font-semibold">Status</th>
                <th className="pb-3 font-semibold">Initiated At</th>
                <th className="pb-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
              {history.slice(0, 5).map((item) => (
                <tr key={item.id} className="text-sm text-slate-700 dark:text-slate-300">
                  <td className="py-4 font-semibold text-slate-900 dark:text-slate-100">{item.patient_name}</td>
                  <td className="py-4">{item.age} yrs / {item.gender}</td>
                  <td className="py-4">
                    {item.status === "completed" ? (
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          item.risk_level === "Low"
                            ? "bg-emerald-500/10 text-emerald-500"
                            : item.risk_level === "Moderate"
                            ? "bg-amber-500/10 text-amber-500"
                            : item.risk_level === "High"
                            ? "bg-rose-500/10 text-rose-500"
                            : "bg-red-950 text-rose-400"
                        }`}
                      >
                        {item.risk_level}
                      </span>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                  <td className="py-4">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase ${
                        item.status === "completed"
                          ? "bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400"
                          : item.status === "failed"
                          ? "bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400"
                          : "bg-blue-100 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 animate-pulse"
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td className="py-4 text-xs font-medium text-slate-400">
                    {new Date(item.created_at).toLocaleString()}
                  </td>
                  <td className="py-4 text-right">
                    <Link
                      href={`/history/${item.id}`}
                      className="px-3.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 transition-colors inline-block"
                    >
                      View Support Details
                    </Link>
                  </td>
                </tr>
              ))}
              {history.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-sm text-slate-400 dark:text-slate-500">
                    No clinical decisions registered. Click "New Analysis" to run the assistant.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
