"use client";

import React, { useState } from "react";
import { Stethoscope, Upload, Activity, ShieldAlert, HeartHandshake, Loader2, CheckCircle2, XCircle, AlertCircle } from "lucide-react";
import { useRouter } from "next/navigation";

type AgentState = "pending" | "running" | "completed" | "failed";

type AgentStatusMap = {
  [key: string]: AgentState;
};

const AGENTS_LIST = [
  { key: "senior_medical_history_analyst", name: "Patient History Analyzer", description: "Extracts and builds patient clinical background" },
  { key: "clinical_symptom_specialist", name: "Symptom Interpretation Agent", description: "Analyzes symptoms cluster and vitals abnormalities" },
  { key: "medical_literature_and_guidelines_specialist", name: "Medical Knowledge Retrieval Agent", description: "Queries local FAISS RAG index for medical guidelines" },
  { key: "clinical_pharmacologist_and_drug_safety_specialist", name: "Drug Interaction Agent", description: "Evaluates drug safety, allergies, and interactions" },
  { key: "clinical_risk_stratification_expert", name: "Risk Assessment Agent", description: "Applies risk scales and computes clinical safety index" },
  { key: "senior_clinical_documentation_specialist", name: "Clinical Report Generator", description: "Assembles and formats the final clinical report" }
];

export default function NewAnalysis() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    patient_name: "",
    age: "",
    gender: "Male",
    weight: "",
    height: "",
    temperature: "",
    pulse: "",
    blood_pressure: "",
    oxygen_saturation: "",
    symptoms: "",
    current_medications: "",
    allergies: "",
    known_diseases: "",
    family_history: "",
    doctor_notes: ""
  });

  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [analysisId, setAnalysisId] = useState<number | null>(null);
  const [agentStates, setAgentStates] = useState<AgentStatusMap>({
    senior_medical_history_analyst: "pending",
    clinical_symptom_specialist: "pending",
    medical_literature_and_guidelines_specialist: "pending",
    clinical_pharmacologist_and_drug_safety_specialist: "pending",
    clinical_risk_stratification_expert: "pending",
    senior_clinical_documentation_specialist: "pending"
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setPdfFile(e.target.files[0]);
    }
  };

  const pollStatus = (id: number) => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/history/${id}`);
        if (res.ok) {
          const data = await res.json();
          setAgentStates(data.agent_states);

          if (data.status === "completed") {
            clearInterval(interval);
            setTimeout(() => {
              router.push(`/history/${id}`);
            }, 1000);
          } else if (data.status === "failed") {
            clearInterval(interval);
            setErrorMsg("The AI clinical agents encountered an execution error. Please verify the medical input details.");
            setLoading(false);
          }
        }
      } catch (err) {
        console.error("Error polling history status:", err);
      }
    }, 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);

    try {
      // Validate API configuration via health first
      const healthRes = await fetch("/api/health");
      const healthData = await healthRes.json();
      if (!healthData.api_keys_configured.openai && !healthData.api_keys_configured.groq && !healthData.api_keys_configured.gemini) {
        setErrorMsg("API Credentials missing: Please configure GEMINI_API_KEY, OPENAI_API_KEY, or GROQ_API_KEY in the .env file.");
        setLoading(false);
        return;
      }

      // 1. Submit Patient Analysis
      const submitData = {
        patient_name: formData.patient_name,
        age: parseInt(formData.age),
        gender: formData.gender,
        weight: formData.weight ? parseFloat(formData.weight) : null,
        height: formData.height ? parseFloat(formData.height) : null,
        vitals: {
          temperature: formData.temperature ? parseFloat(formData.temperature) : null,
          pulse: formData.pulse ? parseInt(formData.pulse) : null,
          blood_pressure: formData.blood_pressure || null,
          oxygen_saturation: formData.oxygen_saturation ? parseFloat(formData.oxygen_saturation) : null
        },
        symptoms: formData.symptoms,
        current_medications: formData.current_medications,
        allergies: formData.allergies,
        known_diseases: formData.known_diseases,
        family_history: formData.family_history,
        doctor_notes: formData.doctor_notes
      };

      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(submitData)
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.detail || "Failed to trigger analysis.");
      }

      const data = await res.json();
      const currentAnalysisId = data.analysis_id;
      setAnalysisId(currentAnalysisId);
      setAgentStates(data.agent_states);

      // 2. Upload Report if present
      if (pdfFile) {
        const uploadFormData = new FormData();
        uploadFormData.append("file", pdfFile);
        uploadFormData.append("patient_id", data.patient_id.toString());
        await fetch("/api/upload-report", {
          method: "POST",
          body: uploadFormData
        });
      }

      // Start Polling Status
      pollStatus(currentAnalysisId);
    } catch (err: any) {
      setErrorMsg(err.message || "An unexpected error occurred.");
      setLoading(false);
    }
  };

  const getAgentBadge = (status: AgentState) => {
    switch (status) {
      case "running":
        return (
          <span className="flex items-center gap-1 text-xs font-bold text-sky-500 bg-sky-500/10 px-2.5 py-1 rounded-full animate-pulse">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            Executing
          </span>
        );
      case "completed":
        return (
          <span className="flex items-center gap-1 text-xs font-bold text-emerald-500 bg-emerald-500/10 px-2.5 py-1 rounded-full">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Done
          </span>
        );
      case "failed":
        return (
          <span className="flex items-center gap-1 text-xs font-bold text-rose-500 bg-rose-500/10 px-2.5 py-1 rounded-full">
            <XCircle className="w-3.5 h-3.5" />
            Failed
          </span>
        );
      default:
        return (
          <span className="flex items-center gap-1 text-xs font-medium text-slate-400 bg-slate-100 dark:bg-slate-800/80 px-2.5 py-1 rounded-full">
            Pending
          </span>
        );
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto py-12 px-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800/50 shadow-xl space-y-8 flex flex-col items-center">
        <div className="text-center space-y-2">
          <Stethoscope className="w-12 h-12 text-primary animate-bounce mx-auto" />
          <h3 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Medical Crew Executing</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md">
            Our multi-agent clinical team is compiling medical history, reviewing diagnostic guidelines, cross-checking allergies, and evaluating patient risk.
          </p>
        </div>

        {/* Live Timeline */}
        <div className="w-full max-w-xl space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
          {AGENTS_LIST.map((agent, index) => {
            const status = agentStates[agent.key] || "pending";
            return (
              <div
                key={agent.key}
                className={`flex items-start gap-4 p-4 rounded-2xl border transition-all ${
                  status === "running"
                    ? "bg-sky-500/5 border-sky-500/30"
                    : status === "completed"
                    ? "bg-emerald-500/5 border-emerald-500/20"
                    : status === "failed"
                    ? "bg-rose-500/5 border-rose-500/20"
                    : "bg-slate-50/50 dark:bg-slate-900/50 border-slate-100 dark:border-slate-800/40"
                }`}
              >
                <div className="flex-1 space-y-1">
                  <div className="flex justify-between items-center">
                    <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                      {index + 1}. {agent.name}
                    </h4>
                    {getAgentBadge(status)}
                  </div>
                  <p className="text-xs text-slate-400 dark:text-slate-500 leading-relaxed">
                    {agent.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {errorMsg && (
          <div className="flex items-center gap-3 p-4 bg-rose-500/10 text-rose-500 text-sm font-semibold rounded-xl border border-rose-500/20 max-w-xl w-full">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h2 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">New Patient Analysis</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Initiate a comprehensive diagnostic decision support workflow across clinical agents.</p>
      </div>

      {errorMsg && (
        <div className="flex items-center gap-3 p-4 bg-rose-500/10 text-rose-500 text-sm font-semibold rounded-xl border border-rose-500/20">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Core Profile */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800/60 pb-3 uppercase tracking-wide">
            <HeartHandshake className="w-5 h-5 text-sky-500" />
            Demographics & Presentation
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Patient Name *</label>
              <input
                type="text"
                name="patient_name"
                required
                value={formData.patient_name}
                onChange={handleInputChange}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-sm font-semibold"
                placeholder="e.g. John Doe"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Age (Years) *</label>
              <input
                type="number"
                name="age"
                required
                value={formData.age}
                onChange={handleInputChange}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-sm font-semibold"
                placeholder="e.g. 45"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Gender *</label>
              <select
                name="gender"
                value={formData.gender}
                onChange={handleInputChange}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-sm font-semibold"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Weight (kg)</label>
              <input
                type="number"
                name="weight"
                step="0.1"
                value={formData.weight}
                onChange={handleInputChange}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-sm font-semibold"
                placeholder="e.g. 78.5"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Height (cm)</label>
              <input
                type="number"
                name="height"
                value={formData.height}
                onChange={handleInputChange}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-sm font-semibold"
                placeholder="e.g. 175"
              />
            </div>
          </div>
        </div>

        {/* Vitals Panel */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800/60 pb-3 uppercase tracking-wide">
            <Activity className="w-5 h-5 text-teal-500" />
            Clinical Vitals
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Temperature (°C)</label>
              <input
                type="number"
                name="temperature"
                step="0.1"
                value={formData.temperature}
                onChange={handleInputChange}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-sm font-semibold"
                placeholder="e.g. 37.2"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Pulse (BPM)</label>
              <input
                type="number"
                name="pulse"
                value={formData.pulse}
                onChange={handleInputChange}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-sm font-semibold"
                placeholder="e.g. 82"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Blood Pressure</label>
              <input
                type="text"
                name="blood_pressure"
                value={formData.blood_pressure}
                onChange={handleInputChange}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-sm font-semibold"
                placeholder="e.g. 120/80"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">O2 Saturation (%)</label>
              <input
                type="number"
                name="oxygen_saturation"
                value={formData.oxygen_saturation}
                onChange={handleInputChange}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-sm font-semibold"
                placeholder="e.g. 98"
              />
            </div>
          </div>
        </div>

        {/* Symptoms, Medications & History */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800/60 pb-3 uppercase tracking-wide">
            <ShieldAlert className="w-5 h-5 text-amber-500" />
            Anamnesis & Diagnosis Context
          </h3>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Symptoms / Presenting Complaints *</label>
              <textarea
                name="symptoms"
                required
                rows={3}
                value={formData.symptoms}
                onChange={handleInputChange}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-sm font-semibold resize-none"
                placeholder="Describe current symptoms, duration, triggers..."
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Current Medications</label>
                <textarea
                  name="current_medications"
                  rows={2}
                  value={formData.current_medications}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-sm font-semibold resize-none"
                  placeholder="List medications, dosage..."
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Allergies</label>
                <textarea
                  name="allergies"
                  rows={2}
                  value={formData.allergies}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-sm font-semibold resize-none"
                  placeholder="e.g. Penicillin, Pollen..."
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Known Diseases / Comorbidities</label>
                <textarea
                  name="known_diseases"
                  rows={2}
                  value={formData.known_diseases}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-sm font-semibold resize-none"
                  placeholder="e.g. Hypertension, Type 2 Diabetes..."
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Family Medical History</label>
                <textarea
                  name="family_history"
                  rows={2}
                  value={formData.family_history}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-sm font-semibold resize-none"
                  placeholder="Heart disease, stroke history..."
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Doctor's Clinical Notes</label>
              <textarea
                name="doctor_notes"
                rows={3}
                value={formData.doctor_notes}
                onChange={handleInputChange}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-sm font-semibold resize-none"
                placeholder="Observations, physical exam notes, other clinical insights..."
              />
            </div>
          </div>
        </div>

        {/* PDF Lab Report Upload */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800/60 pb-3 uppercase tracking-wide">
            <Upload className="w-5 h-5 text-primary" />
            Diagnostic Reports (PDF)
          </h3>

          <div className="border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center hover:bg-slate-50/50 dark:hover:bg-slate-900/50 transition-colors relative cursor-pointer">
            <input
              type="file"
              accept=".pdf"
              onChange={handleFileChange}
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
            <div className="flex flex-col items-center gap-2">
              <Upload className="w-10 h-10 text-slate-400" />
              <span className="text-sm font-bold text-slate-700 dark:text-slate-300">
                {pdfFile ? pdfFile.name : "Upload Lab/Imaging PDF Report"}
              </span>
              <span className="text-xs text-slate-400 dark:text-slate-500">Only PDF files up to 10MB are supported</span>
            </div>
          </div>
        </div>

        <button
          type="submit"
          className="w-full py-4 text-base font-extrabold text-white bg-primary hover:bg-primary-dark rounded-2xl shadow-lg hover:shadow-sky-500/25 transition-all flex items-center justify-center gap-2"
        >
          <Activity className="w-5 h-5" />
          Execute Automated Decision Support
        </button>
      </form>
    </div>
  );
}
