import React, { useEffect, useMemo, useState } from "react";
import { fetchTimeline, deleteTimelineEntry } from "../services/timeline";
import type { TimelineEntry } from "../services/timeline";

const CATEGORY_OPTIONS = [
  "internship",
  "course",
  "project",
  "achievement",
  "personal",
  "general",
];

const SearchPage: React.FC = () => {
  const [all, setAll] = useState<TimelineEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string>("__ANY__");
  const [from, setFrom] = useState<string>("");
  const [to, setTo] = useState<string>("");

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        setError(null);
        setLoading(true);
        const data = await fetchTimeline();
        if (live) setAll(data);
      } catch {
        if (live) setError("Failed to load entries.");
      } finally {
        if (live) setLoading(false);
      }
    })();
    return () => {
      live = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const qNorm = q.trim().toLowerCase();
    const fromTs = from ? Date.parse(from) : Number.NEGATIVE_INFINITY;
    const toTs = to ? Date.parse(to) + 24 * 60 * 60 * 1000 - 1 : Number.POSITIVE_INFINITY;

    return all
      .filter((e) => {
        const inCat = cat === "__ANY__" ? true : (e.category ?? "").trim() === cat;
        const when = Date.parse(e.eventDate);
        const inDate = when >= fromTs && when <= toTs;
        const text = `${e.title} ${e.description ?? ""} ${e.category ?? ""}`.toLowerCase();
        const inText = qNorm ? text.includes(qNorm) : true;
        return inCat && inDate && inText;
      })
      .sort((a, b) => Date.parse(b.eventDate) - Date.parse(a.eventDate));
  }, [all, q, cat, from, to]);

  const onDelete = async (id: number) => {
    if (!confirm("Delete this entry?")) return;
    try {
      await deleteTimelineEntry(id);
      setAll((prev) => prev.filter((e) => e.id !== id));
    } catch {
      setError("Failed to delete entry.");
    }
  };

  return (
    <div className="container">
      <h2 style={{ margin: "0 0 .75rem 0" }}>Search</h2>

      <div className="card" style={{ marginBottom: "1rem" }}>
        <div className="row-wrap" style={{ gap: "12px" }}>
          <input
            className="input"
            placeholder="Search text…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            style={{ flex: 2, minWidth: 220 }}
          />

          <select
            className="input"
            value={cat}
            onChange={(e) => setCat(e.target.value)}
            style={{ flex: 1, minWidth: 180, textTransform: "capitalize" }}
          >
            <option value="__ANY__">Any category</option>
            {CATEGORY_OPTIONS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <label className="label-grow" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div className="muted" style={{ width: '40px' }}>From</div>
            <input
              className="input date-input"
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </label>

          <label className="label-grow" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div className="muted" style={{ width: '40px' }}>To</div>
            <input
              className="input date-input"
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </label>
        </div>
      </div>

      {loading && <p>Loading…</p>}
      {error && <p style={{ color: "salmon" }}>{error}</p>}
      {!loading && filtered.length === 0 && (
        <p className="muted">No matching entries.</p>
      )}

      {filtered.map((e) => (
        <div key={e.id} className="card">
          <div className="row-between">
            <div className="row-wrap" style={{ gap: ".5rem", alignItems: "baseline" }}>
              <strong>{e.title}</strong>
              {e.category && <span className="tag">{e.category}</span>}
            </div>
            <span className="badge-date">
              {new Date(e.eventDate).toLocaleDateString()}
            </span>
          </div>
          {e.description && (
            <p style={{ margin: ".5rem 0 0 0", whiteSpace: "pre-wrap" }}>
              {e.description}
            </p>
          )}
          <div style={{ marginTop: 8, display: "flex", gap: 8 }}>
            <a
              className="btn btn-inline"
              href={`/timeline?category=${encodeURIComponent(e.category ?? "")}`}
            >
              View in Timeline
            </a>
            <button
              className="btn btn-inline btn-danger"
              onClick={() => onDelete(e.id)}
            >
              Delete
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};

export default SearchPage;