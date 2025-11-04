import React, { useEffect, useMemo, useState } from "react";
import "./App.css";

const WEBHOOK_URL = import.meta.env.VITE_N8N_URL;

const SAMPLE = `The quick brown fox jumps over the lazy dog. 
This sentence is often used to test fonts and keyboard setups.`;

const modes = [
  { value: "summary", label: "Summary" },
  { value: "sentiment", label: "Sentiment" },
];

function Spinner() {
  return (
    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
      <path className="opacity-75" fill="currentColor"
        d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"/>
    </svg>
  );
}

export default function App() {
  const [text, setText] = useState("");
  const [mode, setMode] = useState("summary");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [history, setHistory] = useState(() => {
    try {
      const raw = localStorage.getItem("ta_history");
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const disabled = useMemo(() => !text.trim() || loading, [text, loading]);
  const charCount = text.length;

  useEffect(() => {
    localStorage.setItem("ta_history", JSON.stringify(history.slice(0, 5)));
  }, [history]);

  async function analyze() {
    setLoading(true);
    setError("");
    setResult("");
    try {
      const res = await fetch(WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text_to_analyze: text,
          mode: mode, // n8n normalizes and trims newlines
        }),
      });
      if (!res.ok) {
        const t = await res.text().catch(() => "");
        throw new Error(`HTTP ${res.status} – ${t || "Request failed"}`);
      }
      const data = await res.json();
      const final = (data?.final_result ?? "").toString().replace(/\n+/g, " ").trim();
      const cleanMode = (data?.mode ?? mode).toString().replace(/\n+/g, " ").trim();
      setResult(final);
      setHistory((h) => [{ ts: Date.now(), mode: cleanMode, text, result: final }, ...h].slice(0, 5));
    } catch (e) {
      setError(e.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function copy(textToCopy) {
    navigator.clipboard.writeText(textToCopy).catch(() => {});
  }

  function clearAll() {
    setText("");
    setResult("");
    setError("");
  }

  function useSample() {
    setText(SAMPLE);
    setMode("summary");
    setResult("");
    setError("");
  }

  return (
    <div className="min-h-screen bg-slate-900 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8 pt-8">
          <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">
            Text Analyzer
          </h1>
          <p className="text-slate-400 text-lg">
            Powered by <span className="text-blue-400 font-semibold">n8n</span> + <span className="text-blue-400 font-semibold">Gemini AI</span>
          </p>
        </div>

        {/* Main Card */}
        <div className="main-card rounded-lg p-6 space-y-6">
          {/* Controls */}
          <div className="control-section rounded-lg p-4 mb-6">
            <div className="flex flex-col md:flex-row gap-4 md:items-center">
              <div className="flex-1">
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Analysis Mode
                </label>
                <div className="flex gap-2">
                  {modes.map((m) => (
                    <button
                      key={m.value}
                      onClick={() => setMode(m.value)}
                      className={`mode-button px-4 py-2 rounded-md text-sm font-medium
                      ${mode === m.value ? "active" : ""}`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-2">
                <button 
                  onClick={useSample}
                  className="secondary-button px-3 py-2 rounded-md text-sm font-medium"
                >
                  Use Sample
                </button>
                <button 
                  onClick={clearAll}
                  className="secondary-button px-3 py-2 rounded-md text-sm font-medium"
                >
                  Clear
                </button>
              </div>
            </div>
          </div>

          {/* Textarea */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Input Text
            </label>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste or type your text here for analysis..."
              rows={6}
              className="text-input w-full rounded-md p-3 resize-none"
            />
            <div className="mt-2 flex justify-between items-center text-sm text-slate-400">
              <span>{charCount} characters</span>
              <span>
                {mode === "summary" ? "Outputs a concise summary" : "Outputs sentiment analysis"}
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3">
            <button
              onClick={analyze}
              disabled={disabled}
              className="primary-button inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium"
            >
              {loading && <Spinner />}
              {loading ? "Analyzing..." : "Analyze"}
            </button>

            {result && (
              <button
                onClick={() => copy(result)}
                className="secondary-button px-3 py-2 rounded-md text-sm font-medium"
              >
                Copy Result
              </button>
            )}
          </div>

          {/* Error */}
          {error && (
            <div className="error-card rounded-md p-4">
              <div className="flex items-center gap-2 mb-2">
                <span className="font-semibold">Error</span>
              </div>
              <p>{error}</p>
            </div>
          )}

          {/* Result */}
          {result && (
            <div className="result-card rounded-md p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-semibold text-white">Analysis Result</h3>
                <span className="badge-primary px-2 py-1 rounded text-xs font-medium">
                  {mode === "summary" ? "Summary" : "Sentiment"}
                </span>
              </div>
              <p className="text-slate-200 leading-relaxed">{result}</p>
            </div>
          )}
        </div>

        {/* History */}
        {history.length > 0 && (
          <div className="mt-6">
            <h2 className="text-lg font-semibold text-white mb-4">Recent Analysis</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              {history.map((h) => (
                <button
                  key={h.ts}
                  onClick={() => { setText(h.text); setMode(h.mode); setResult(h.result); setError(""); }}
                  className="history-card text-left rounded-md p-4"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="badge px-2 py-1 rounded text-xs font-medium">
                      {h.mode}
                    </span>
                    <span className="text-xs text-slate-400">
                      {new Date(h.ts).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="line-clamp-2 text-sm text-slate-300 mb-2">
                    {h.text}
                  </p>
                  <div className="border-t border-slate-600 pt-2">
                    <p className="line-clamp-2 text-xs text-slate-400">
                      <span className="font-semibold">→</span> {h.result}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
