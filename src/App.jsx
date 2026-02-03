import React, { useState, useEffect } from "react";
import { Download, RefreshCw, Search, AlertCircle,FileText, Calendar, ArrowLeft } from "lucide-react";

export default function App() {
  const [boardId, setBoardId] = useState("");
  const [spaceName, setSpaceName] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [showDateRange, setShowDateRange] = useState(false);
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedKey, setSelectedKey] = useState("");
  const [singleCard, setSingleCard] = useState(null);

  useEffect(() => {
    const saved = localStorage.getItem("kanban_prefs");
    if (saved) {
      const { boardId: b, spaceName: s } = JSON.parse(saved);
      setBoardId(b || "");
      setSpaceName(s || "");
    }
  }, []);

  useEffect(() => {
    if (boardId || spaceName) {
      localStorage.setItem("kanban_prefs", JSON.stringify({ boardId, spaceName }));
    }
  }, [boardId, spaceName]);

  const API_BASE = "/api";

  const fetchCards = async () => {
    if (!boardId.trim()) return setError("Please enter Board ID");

    setLoading(true);
    setError(null);
    setCards([]);
    setSingleCard(null);

    try {
      const params = new URLSearchParams();
      if (from) params.set("from", from);
      if (to) params.set("to", to);

      const res = await fetch(`${API_BASE}/connect/jira/${encodeURIComponent(boardId)}?${params}`);
      if (!res.ok) throw new Error(`Error ${res.status}`);
      const data = await res.json();
      setCards(data.cards || []);
    } catch (err) {
      setError(err.message || "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const fetchSingle = async () => {
    if (!boardId.trim()) return setError("Board ID required");
    if (!selectedKey.trim()) return setError("Enter issue key (e.g. PROJ-123)");

    setError(null);
    setLoading(true);
    setCards([]); // Hide table

    try {
      const res = await fetch(
        `${API_BASE}/connect/jira/${encodeURIComponent(boardId)}/issue/${encodeURIComponent(selectedKey.trim())}`
      );
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || "Issue not found");
      }
      const data = await res.json();
      setSingleCard(data.card || null);
    } catch (err) {
      setError(err.message);
      setSingleCard(null);
    } finally {
      setLoading(false);
    }
  };

  const downloadCsv = (full = false) => {
    if (!boardId) return setError("Board ID required");
    const params = new URLSearchParams();
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    if (spaceName) params.set("spaceName", spaceName);

    const path = full ? "csv/data" : "csv";
    const url = `${API_BASE}/connect/jira/${encodeURIComponent(boardId)}/${path}?${params}`;

    const a = document.createElement("a");
    a.href = url;
    a.download = "";
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const doneCount = cards.filter(c =>
    (c.column || "").toLowerCase().includes("done") || c.done_at
  ).length;

  const isSingleView = !!singleCard;

  return (
    <div className="min-h-screen py-12 px-6 bg-gradient-to-br from-indigo-50 to-purple-50">
      <div className="max-w-7xl mx-auto">

        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-6xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent mb-3">
            Kanban - JIRA
          </h1>
          <p className="text-xl text-gray-600">Professional Jira Analytics Dashboard</p>
        </div>

        {/* Configuration Card */}
        <div className="card mb-8">
          <h2 className="text-2xl font-bold mb-8 flex items-center gap-3 text-indigo-700">
            <FileText size={32} /> Kanban Board Configuration
          </h2>

          {/* Board ID + Date Toggle */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <div>
              <label className="label">Board ID <span className="text-red-500">*</span></label>
              <input
                className="input-field"
                value={boardId}
                onChange={e => setBoardId(e.target.value)}
                placeholder="e.g. 102"
              />
            </div>

            <div className="flex items-end">
              <label className="flex items-center gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showDateRange}
                  onChange={e => setShowDateRange(e.target.checked)}
                  className="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500"
                />
                <span className="font-medium text-gray-700 flex items-center gap-2">
                  <Calendar size={19} />
                     Date Range
                </span>
              </label>
            </div>

            <div className="flex justify-end items-end">
              <button
                onClick={fetchCards}
                disabled={loading || !boardId.trim()}
                className="btn btn-primary px-10 py-4 text-lg font-semibold flex items-center gap-3 min-w-[240px] justify-center shadow-lg"
              >
                {loading ? <RefreshCw className="animate-spin" size={24} /> : <RefreshCw size={24} />}
                {loading ? "Loading..." : "Generate Report"}
              </button>
            </div>
          </div>

          {/* Date Range - Always Side by Side */}
          {/* Date Range Section — THIS IS THE KEY FIX */}
{showDateRange && (
  <div className="date-range-container mb-8">
    <div className="date-range-grid">
      <div>
        <label className="label">From Date</label>
        <input 
          type="date" 
          className="input-premium" 
          value={from} 
          onChange={(e) => setFrom(e.target.value)} 
        />
      </div>
      <div>
        <label className="label">To Date</label>
        <input 
          type="date" 
          className="input-premium" 
          value={to} 
          onChange={(e) => setTo(e.target.value)} 
        />
      </div>
    </div>
  </div>
)}
        </div>

        {/* Quick Lookup - Perfectly Aligned */}
        {!isSingleView && cards.length > 0 && (
          <div className="card mb-8">
            <div className="flex flex-col sm:flex-row gap-4 items-stretch">
              <input
                className="input-field flex-1"
                placeholder="Quick lookup: PROJ-123"
                value={selectedKey}
                onChange={e => setSelectedKey(e.target.value)}
                onKeyDown={e => e.key === "Enter" && fetchSingle()}
              />
              <button
                onClick={fetchSingle}
                disabled={loading}
                className="btn btn-ghost min-w-[160px] flex items-center justify-center gap-2"
              >
                <Search size={20} /> View Issue
              </button>
            </div>
          </div>
        )}

        {/* Back Button in Single View */}
        {isSingleView && (
          <div className="mb-6">
            <button
              onClick={() => {
                setSingleCard(null);
                setSelectedKey("");
                setError(null);
              }}
              className="btn btn-ghost flex items-center gap-2 text-lg"
            >
              <ArrowLeft size={22} /> Back to Board
            </button>
          </div>
        )}

        {/* Stats & Export */}
        {!isSingleView && cards.length > 0 && (
          <div className="card mb-8">
            <div className="flex flex-wrap justify-between items-center gap-6">
              <div className="flex gap-10 text-lg">
                <div><strong className="text-indigo-600">{cards.length}</strong> Total Issues</div>
                <div><strong className="text-green-600">{doneCount}</strong> Done</div>
              </div>
              <div className="flex gap-4">
                <button onClick={() => downloadCsv(false)} className="btn btn-success">
                  <Download size={20} /> Export Report
                </button>
                <button onClick={() => downloadCsv(true)} className="btn btn-accent">
                  <Download size={20} /> Full Export
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="error mb-8">
            <AlertCircle size={24} />
            <span>{error}</span>
          </div>
        )}

        {/* Table */}
        {!isSingleView && cards.length > 0 && (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Key</th>
                  <th>Summary</th>
                  <th>Status</th>
                  <th>Assignees</th>
                  <th>Labels</th>
                  <th>Done Date</th>
                </tr>
              </thead>
              <tbody>
                {cards.map(card => (
                  <tr key={card.key}>
                    <td className="font-bold text-indigo-600">{card.key}</td>
                    <td>{card.title}</td>
                    <td>
                      <span className={card.column?.toLowerCase().includes("done") ? "status-done" : "status-other"}>
                        {card.column || "—"}
                      </span>
                    </td>
                    <td>{(card.assignees || []).join(", ") || "—"}</td>
                    <td>{(card.labels || []).slice(0, 3).join(", ") || "—"}</td>
                    <td>{card.done_at || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Single Issue View */}
        {isSingleView && singleCard && (
          <div className="card mt-8">
            <h3 className="text-4xl font-bold text-indigo-700 mb-6">
              {singleCard.key} <span className="text-2xl text-gray-600">— {singleCard.title}</span>
            </h3>

            <div className="grid md:grid-cols-2 gap-10">
              <div>
                <p className="text-lg"><strong>Status:</strong> <span className="text-indigo-600 font-medium">{singleCard.column}</span></p>
                <p className="mt-4"><strong>Assignees:</strong> {(singleCard.assignees || []).join(", ") || "Unassigned"}</p>
                <p className="mt-4"><strong>Labels:</strong> {(singleCard.labels || []).join(", ") || "None"}</p>
                {singleCard.done_at && (
                  <p className="mt-4"><strong>Done Date:</strong> <span className="text-green-600 font-medium">{singleCard.done_at}</span></p>
                )}
              </div>
              <div>
                <strong className="text-lg block mb-3">Description:</strong>
                <pre className="p-6 bg-gray-50 rounded-xl text-sm whitespace-pre-wrap font-sans border">
                  {singleCard.description || "No description provided."}
                </pre>
              </div>
            </div>
          </div>
        )}
      </div>

      <footer className="text-center mt-16 text-gray-500">
        Kanban Report • Built for teams • Nextrow Digital Pvt Ltd
      </footer>
    </div>
  );
}