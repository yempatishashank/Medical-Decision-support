"use client";

import React, { useEffect, useState } from "react";
import { Search, Filter, History, Calendar, User, Eye, FileDown, RefreshCw } from "lucide-react";
import Link from "next/link";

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

export default function PatientHistory() {
  const [history, setHistory] = useState<AnalysisItem[]>([]);
  const [filteredHistory, setFilteredHistory] = useState<AnalysisItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [riskFilter, setRiskFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/history");
      if (res.ok) {
        const data = await res.json();
        setHistory(data);
        setFilteredHistory(data);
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

  useEffect(() => {
    let filtered = history;

    if (searchQuery.trim()) {
      filtered = filtered.filter((h) =>
        h.patient_name.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (riskFilter !== "all") {
      filtered = filtered.filter((h) => h.risk_level === riskFilter);
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter((h) => h.status === statusFilter);
    }

    setFilteredHistory(filtered);
  }, [searchQuery, riskFilter, statusFilter, history]);

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">Patient Analysis History</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Audit log of all registered decisions support analyses and generated medical reviews.</p>
        </div>
        <button
          onClick={fetchHistory}
          className="flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Filters & Search */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by patient name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 text-sm font-medium focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
          />
        </div>

        <div className="flex flex-wrap w-full md:w-auto gap-3 items-center">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 text-sm font-semibold focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
            >
              <option value="all">All Risks</option>
              <option value="Low">Low Risk</option>
              <option value="Moderate">Moderate Risk</option>
              <option value="High">High Risk</option>
              <option value="Critical">Critical Risk</option>
            </select>
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 text-sm font-semibold focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="completed">Completed</option>
            <option value="running">Running</option>
            <option value="failed">Failed</option>
          </select>
        </div>
      </div>

      {/* History Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-400 uppercase tracking-wider bg-slate-50/50 dark:bg-slate-900/50">
                <th className="p-4 pl-6">Patient Name</th>
                <th className="p-4">Demographics</th>
                <th className="p-4">Risk Level</th>
                <th className="p-4">Process Status</th>
                <th className="p-4">Created At</th>
                <th className="p-4 text-right pr-6">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-855">
              {filteredHistory.map((item) => (
                <tr key={item.id} className="text-sm text-slate-700 dark:text-slate-350 hover:bg-slate-50/20 dark:hover:bg-slate-900/20 transition-colors">
                  <td className="p-4 pl-6 font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500">
                      <User className="w-4 h-4" />
                    </div>
                    {item.patient_name}
                  </td>
                  <td className="p-4">
                    {item.age} yrs / {item.gender}
                  </td>
                  <td className="p-4">
                    {item.status === "completed" ? (
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          item.risk_level === "Low"
                            ? "bg-emerald-500/10 text-emerald-500"
                            : item.risk_level === "Moderate"
                            ? "bg-amber-500/10 text-amber-500"
                            : item.risk_level === "High"
                            ? "bg-rose-500/10 text-rose-500"
                            : "bg-red-950 text-rose-450"
                        }`}
                      >
                        {item.risk_level}
                      </span>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                  <td className="p-4">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase ${
                        item.status === "completed"
                          ? "bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400"
                          : item.status === "failed"
                          ? "bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-450"
                          : "bg-blue-100 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 animate-pulse"
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td className="p-4 text-xs font-medium text-slate-400 flex items-center gap-1.5 mt-2">
                    <Calendar className="w-3.5 h-3.5" />
                    {new Date(item.created_at).toLocaleString()}
                  </td>
                  <td className="p-4 text-right pr-6">
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        href={`/history/${item.id}`}
                        className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors"
                        title="View Report Details"
                      >
                        <Eye className="w-4 h-4" />
                      </Link>
                      {item.pdf_report_path && (
                        <a
                          href={item.pdf_report_path}
                          download
                          className="p-2 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary transition-colors"
                          title="Download PDF Report"
                        >
                          <FileDown className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filteredHistory.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-sm text-slate-400 dark:text-slate-500">
                    No matching history records found.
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
