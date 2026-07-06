"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Heart, Activity, FileText, AlertTriangle, ShieldCheck, HeartHandshake, FileDown, ArrowLeft, Loader2, RefreshCw } from "lucide-react";

type PatientDetails = {
  name: string;
  age: number;
  gender: string;
  weight: number | null;
  height: number | null;
  temperature: number | null;
  pulse: number | null;
  blood_pressure: string | null;
  oxygen_saturation: number | null;
  medical_history: string;
  current_medications: string;
  allergies: string;
  known_diseases: string;
  family_history: string;
  doctor_notes: string;
};

type AnalysisDetail = {
  id: number;
  patient: PatientDetails;
  status: string;
  agent_states: Record<string, string>;
  result_markdown: string | null;
  risk_level: string;
  pdf_report_path: string | null;
  created_at: string;
  completed_at: string | null;
};

export default function AnalysisDetails() {
  const params = useParams();
  const router = useRouter();
  const id = params.id;
  const [detail, setDetail] = useState<AnalysisDetail | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchDetail = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/history/${id}`);
      if (res.ok) {
        const data = await res.json();
        setDetail(data);
      }
    } catch (err) {
      console.error("Error fetching analysis details:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      fetchDetail();
    }
  }, [id]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
        <span className="text-sm font-semibold text-slate-500">Loading analysis details...</span>
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="text-center py-12 space-y-4">
        <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto" />
        <h3 className="text-xl font-bold">Analysis Record Not Found</h3>
        <button
          onClick={() => router.push("/history")}
          className="px-4 py-2 bg-primary text-white font-bold rounded-xl shadow"
        >
          Return to History
        </button>
      </div>
    );
  }

  const { patient } = detail;

  // Simple Markdown Section extractor helper
  const renderMarkdownSection = (title: string, content: string) => {
    // Look for heading title and extract paragraphs until next heading
    const regex = new RegExp(`(?:^|\\n)#{2,3}\\s*\\*?\\*?${title}\\*?\\*?\\s*\\n([\\s\\S]*?)(?=\\n#{2,3}|$)`, "i");
    const match = content.match(regex);
    if (!match) return null;

    const sectionContent = match[1].trim();
    return (
      <div className="space-y-3">
        {sectionContent.split("\n").map((line, idx) => {
          const stripped = line.trim();
          if (stripped.startsWith("- ") || stripped.startsWith("* ")) {
            return (
              <li key={idx} className="text-sm text-slate-700 dark:text-slate-300 ml-4 list-disc">
                {stripped.slice(2)}
              </li>
            );
          }
          if (stripped.match(/^\d+\.\s/)) {
            return (
              <li key={idx} className="text-sm text-slate-700 dark:text-slate-300 ml-4 list-decimal">
                {stripped.replace(/^\d+\.\s/, "")}
              </li>
            );
          }
          return (
            <p key={idx} className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {stripped}
            </p>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* Top action bar */}
      <div className="flex justify-between items-center">
        <button
          onClick={() => router.push("/history")}
          className="flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to History
        </button>

        <div className="flex gap-4">
          <button
            onClick={fetchDetail}
            className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
          >
            <RefreshCw className="w-5 h-5" />
          </button>
          {detail.pdf_report_path && (
            <a
              href={detail.pdf_report_path}
              download
              className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white font-extrabold rounded-xl shadow-lg hover:shadow-sky-500/20 transition-all text-sm"
            >
              <FileDown className="w-4.5 h-4.5" />
              Download Clinical PDF
            </a>
          )}
        </div>
      </div>

      {/* Main Header / Risk card */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-sm flex flex-col md:flex-row justify-between md:items-center gap-4">
          <div>
            <h3 className="text-2xl font-bold text-slate-800 dark:text-slate-100">{patient?.name}</h3>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-1.5 text-sm text-slate-500">
              <span>{patient?.age} Years Old</span>
              <span>•</span>
              <span>{patient?.gender}</span>
              {patient?.weight && (
                <>
                  <span>•</span>
                  <span>{patient.weight} kg</span>
                </>
              )}
              {patient?.height && (
                <>
                  <span>•</span>
                  <span>{patient.height} cm</span>
                </>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Stratified Risk:</span>
            <span
              className={`px-4 py-1.5 rounded-full text-sm font-extrabold shadow-sm ${
                detail.risk_level === "Low"
                  ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                  : detail.risk_level === "Moderate"
                  ? "bg-amber-500/10 text-amber-500 border border-amber-500/20"
                  : detail.risk_level === "High"
                  ? "bg-rose-500/10 text-rose-500 border border-rose-500/20"
                  : "bg-red-950 text-rose-400 border border-rose-900"
              }`}
            >
              {detail.risk_level} Risk
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-sm flex flex-col justify-center">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Analysis Status</span>
          <span className="text-base font-bold text-emerald-500 flex items-center gap-1.5 mt-1">
            <ShieldCheck className="w-5 h-5" />
            Decision Ready
          </span>
        </div>
      </div>

      {/* Grid panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left column: Patient clinical record & vitals */}
        <div className="space-y-6">
          {/* Patient Vitals Card */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-sm space-y-4">
            <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wide flex items-center gap-2 border-b border-slate-100 dark:border-slate-800/60 pb-3">
              <Activity className="w-4 h-4 text-teal-500" />
              Ingested Vitals
            </h4>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-50 dark:bg-slate-950 p-3.5 rounded-xl border border-slate-100 dark:border-slate-850">
                <span className="block text-xs font-semibold text-slate-400 uppercase">Temperature</span>
                <span className="text-base font-bold text-slate-800 dark:text-slate-100 mt-1 block">
                  {patient?.temperature ? `${patient.temperature} °C` : "—"}
                </span>
              </div>
              <div className="bg-slate-50 dark:bg-slate-950 p-3.5 rounded-xl border border-slate-100 dark:border-slate-850">
                <span className="block text-xs font-semibold text-slate-400 uppercase">Pulse</span>
                <span className="text-base font-bold text-slate-800 dark:text-slate-100 mt-1 block">
                  {patient?.pulse ? `${patient.pulse} BPM` : "—"}
                </span>
              </div>
              <div className="bg-slate-50 dark:bg-slate-950 p-3.5 rounded-xl border border-slate-100 dark:border-slate-850">
                <span className="block text-xs font-semibold text-slate-400 uppercase">Blood Pressure</span>
                <span className="text-base font-bold text-slate-800 dark:text-slate-100 mt-1 block">
                  {patient?.blood_pressure || "—"}
                </span>
              </div>
              <div className="bg-slate-50 dark:bg-slate-950 p-3.5 rounded-xl border border-slate-100 dark:border-slate-850">
                <span className="block text-xs font-semibold text-slate-400 uppercase">SpO2</span>
                <span className="text-base font-bold text-slate-800 dark:text-slate-100 mt-1 block">
                  {patient?.oxygen_saturation ? `${patient.oxygen_saturation} %` : "—"}
                </span>
              </div>
            </div>
          </div>

          {/* Clinical Profile Card */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-sm space-y-4">
            <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wide flex items-center gap-2 border-b border-slate-100 dark:border-slate-800/60 pb-3">
              <Heart className="w-4 h-4 text-rose-500" />
              Anamnesis Details
            </h4>
            <div className="space-y-4">
              <div>
                <span className="text-xs font-semibold text-slate-450 uppercase">Current Medications</span>
                <p className="text-sm text-slate-700 dark:text-slate-300 font-medium mt-0.5">{patient?.current_medications || "None recorded"}</p>
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-450 uppercase">Allergies</span>
                <p className="text-sm text-slate-700 dark:text-slate-300 font-medium mt-0.5 text-rose-500">{patient?.allergies || "None recorded"}</p>
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-450 uppercase">Comorbidities / Known Diseases</span>
                <p className="text-sm text-slate-700 dark:text-slate-300 font-medium mt-0.5">{patient?.known_diseases || "None recorded"}</p>
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-450 uppercase">Family History</span>
                <p className="text-sm text-slate-700 dark:text-slate-300 font-medium mt-0.5">{patient?.family_history || "None recorded"}</p>
              </div>
              {patient?.doctor_notes && (
                <div>
                  <span className="text-xs font-semibold text-slate-450 uppercase">Doctor Notes</span>
                  <p className="text-sm text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-150 dark:border-slate-850 mt-1 italic">
                    "{patient.doctor_notes}"
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right column: Synthesized Report Sections */}
        <div className="lg:col-span-2 space-y-6">
          {detail.result_markdown ? (
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-sm space-y-6">
              {/* Executive Summary Section */}
              <div className="p-4 bg-sky-500/5 border border-sky-500/10 rounded-2xl space-y-2">
                <h4 className="text-sm font-bold text-sky-600 dark:text-sky-400 uppercase tracking-wide flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  Executive Summary
                </h4>
                {renderMarkdownSection("Executive Summary", detail.result_markdown) || (
                  <p className="text-sm text-slate-650 dark:text-slate-350">Summary parsed directly in clinical PDF.</p>
                )}
              </div>

              {/* Observed Symptoms */}
              <div className="space-y-2.5">
                <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wide flex items-center gap-2 border-b border-slate-100 dark:border-slate-800/50 pb-2">
                  Observed Symptoms
                </h4>
                {renderMarkdownSection("Observed Symptoms", detail.result_markdown) || (
                  <p className="text-sm text-slate-750 dark:text-slate-350">{patient.medical_history || "See full report below."}</p>
                )}
              </div>

              {/* Possible Conditions / Differential Diagnosis */}
              <div className="space-y-2.5">
                <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wide flex items-center gap-2 border-b border-slate-100 dark:border-slate-800/50 pb-2">
                  Possible Conditions (Differential Candidates)
                </h4>
                {renderMarkdownSection("Possible Conditions", detail.result_markdown) ||
                  renderMarkdownSection("Differential Diagnosis Candidates", detail.result_markdown) || (
                    <p className="text-sm text-slate-750 dark:text-slate-350">Review candidate list in final PDF document.</p>
                  )}
              </div>

              {/* Relevant Medical Guidelines */}
              <div className="space-y-2.5">
                <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wide flex items-center gap-2 border-b border-slate-100 dark:border-slate-800/50 pb-2">
                  Retrieved local medical guidelines
                </h4>
                {renderMarkdownSection("Relevant Medical Guidelines", detail.result_markdown) || (
                  <p className="text-sm text-slate-750 dark:text-slate-350">Guidelines listed in generated report.</p>
                )}
              </div>

              {/* Medication Precautions / Drug safety */}
              <div className="space-y-2.5 p-4 bg-amber-500/5 border border-amber-500/10 rounded-2xl">
                <h4 className="text-sm font-bold text-amber-500 uppercase tracking-wide flex items-center gap-2">
                  <ShieldCheck className="w-4.5 h-4.5" />
                  Drug Safety & Medication Precautions
                </h4>
                {renderMarkdownSection("Medication Precautions", detail.result_markdown) || (
                  <p className="text-sm text-slate-750 dark:text-slate-350">Assessed by clinical pharmacologist agent.</p>
                )}
              </div>

              {/* Next recommended Actions */}
              <div className="space-y-2.5">
                <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wide flex items-center gap-2 border-b border-slate-100 dark:border-slate-800/50 pb-2">
                  Next Recommended Actions
                </h4>
                {renderMarkdownSection("Next Recommended Actions", detail.result_markdown) || (
                  <p className="text-sm text-slate-750 dark:text-slate-350">Standard diagnostic protocols recommended.</p>
                )}
              </div>

              {/* Full Raw Markdown view */}
              <div className="space-y-3 pt-6 border-t border-slate-100 dark:border-slate-800">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wide block">Raw Synthesized Clinical Report</span>
                <pre className="text-xs font-medium bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-200/60 dark:border-slate-850/60 overflow-x-auto text-slate-600 dark:text-slate-450 whitespace-pre-wrap leading-relaxed">
                  {detail.result_markdown}
                </pre>
              </div>

              {/* Disclaimer */}
              <div className="p-4 bg-rose-500/5 border border-rose-500/10 rounded-2xl space-y-1.5 mt-6">
                <span className="text-xs font-bold text-rose-500 uppercase tracking-wider flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" />
                  Clinical Disclaimer
                </span>
                <p className="text-xs text-rose-600 dark:text-rose-400 font-medium leading-relaxed">
                  This system is for educational and decision-support purposes only and is NOT a replacement for licensed medical professionals. Do not prescribe medications or perform diagnostic interventions based solely on this automated support tool output.
                </p>
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-sm text-center">
              <span className="text-sm text-slate-400">No report content available.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
