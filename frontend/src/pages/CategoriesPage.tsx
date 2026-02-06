import React, { useEffect, useMemo, useState } from "react";
import { fetchTimeline } from "../services/timeline";
import type { TimelineEntry } from "../services/timeline";

type CategorySummary = {
  name: string;
  count: number;
  latestDate?: string;
};


const VALID_API_SOURCES = ["github", "todoist", "notion"];

const formatSourceName = (source: string) => {
  const s = source.toLowerCase();
  if (s === "github") return "GitHub";
  if (s === "todoist") return "Todoist";
  if (s === "notion") return "Notion";
  return s.charAt(0).toUpperCase() + s.slice(1);
};

const CategoriesPage: React.FC = () => {
  const [entries, setEntries] = useState<TimelineEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        setError(null);
        setLoading(true);
        const data = await fetchTimeline();
        if (!live) return;

        setEntries(data);

        const firstWithCat = data.find((e) => (e.category ?? "").trim().length > 0);
        if (firstWithCat?.category) {
          setSelectedCategory(firstWithCat.category);
        }
      } catch (err) {
        if (live) {
          console.error("Failed to load timeline entries", err);
          setError("Failed to load entries.");
        }
      } finally {
        if (live) setLoading(false);
      }
    })();
    return () => {
      live = false;
    };
  }, []);

  const summaries: CategorySummary[] = useMemo(() => {
    const map = new Map<string, CategorySummary>();

    const addToMap = (name: string, dateStr: string) => {
      const existing = map.get(name);
      const ts = Date.parse(dateStr);

      if (!existing) {
        map.set(name, {
          name,
          count: 1,
          latestDate: isNaN(ts) ? undefined : dateStr,
        });
      } else {
        existing.count += 1;
        if (!existing.latestDate) {
          if (!isNaN(ts)) existing.latestDate = dateStr;
        } else {
          const existingTs = Date.parse(existing.latestDate);
          if (!isNaN(ts) && ts > existingTs) {
            existing.latestDate = dateStr;
          }
        }
      }
    };

    for (const e of entries) {
      const rawCat = (e.category ?? "").trim();
      
      // 1. Add by Category (Topic)
      if (rawCat.length > 0) {
        addToMap(rawCat, e.eventDate);
      } else {
        addToMap("Uncategorized", e.eventDate);
      }

      // 2. Add by Source (STRICT FILTER)
      // Only add to list if it is one of the 3 real APIs
      if (e.sourceApi) {
        const sLower = e.sourceApi.toLowerCase();
        if (VALID_API_SOURCES.includes(sLower)) {
            const sourceName = formatSourceName(e.sourceApi);
            // Don't double count if category name is same as source
            if (sourceName.toLowerCase() !== rawCat.toLowerCase()) {
              addToMap(sourceName, e.eventDate);
            }
        }
      }
    }

    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [entries]);

  const visibleEntries = useMemo(() => {
    if (!selectedCategory) return [];
    const target = selectedCategory.toLowerCase();

    return entries
      .filter((e) => {
        const cat = (e.category ?? "").trim().toLowerCase();
        
        // Match Category
        if (cat === target) return true;
        if (target === "uncategorized" && cat.length === 0) return true;

        // Match Source (Strict)
        if (e.sourceApi) {
           const sLower = e.sourceApi.toLowerCase();
           // Only allow matching against valid APIs
           if (VALID_API_SOURCES.includes(sLower)) {
               const sourceName = formatSourceName(e.sourceApi).toLowerCase();
               if (sourceName === target) return true;
           }
        }
        return false;
      })
      .sort((a, b) => Date.parse(b.eventDate) - Date.parse(a.eventDate));
  }, [entries, selectedCategory]);

  return (
    <div className="container">
      <h2 style={{ margin: "0 0 1rem 0" }}>Categories & Sources</h2>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: "1rem" }}>
          {error}
        </div>
      )}

      {loading && <p className="muted">Loading...</p>}

      {!loading && summaries.length === 0 && (
        <p className="muted">You don&apos;t have any entries yet.</p>
      )}

      {!loading && summaries.length > 0 && (
        <div className="row-wrap" style={{ alignItems: "flex-start", gap: "1.5rem" }}>
          {/* LEFT: List */}
          <div className="card" style={{ flex: "0 0 260px", padding: "1rem 1.25rem" }}>
            <h3 style={{ marginTop: 0, marginBottom: ".75rem" }}>Browse by</h3>
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: ".5rem" }}>
              {summaries.map((c) => {
                const isActive = c.name === selectedCategory;
                return (
                  <li key={c.name}>
                    <button
                      type="button"
                      onClick={() => setSelectedCategory(c.name)}
                      style={{
                        width: "100%",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        border: "none",
                        borderRadius: 9999,
                        padding: ".5rem .9rem",
                        backgroundColor: isActive ? "#27272f" : "transparent",
                        cursor: "pointer",
                        fontSize: "0.98rem",
                        fontWeight: 600,
                        color: "#ffffff",
                      }}
                    >
                      <span style={{ textTransform: "capitalize" }}>{c.name}</span>
                      <span className="tag" style={{ minWidth: "1.5rem", textAlign: "center", fontSize: ".8rem", color: "#ffffff" }}>
                        {c.count}
                      </span>
                    </button>
                    {c.latestDate && (
                      <div className="muted" style={{ fontSize: ".8rem", marginLeft: ".9rem", marginTop: ".15rem", color: "#9CA3AF" }}>
                        Latest: {new Date(c.latestDate).toLocaleDateString("en-US")}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>

          {/* RIGHT: Entries */}
          <div style={{ flex: 1, minWidth: 0 }}>
            {selectedCategory && (
              <h3 style={{ marginTop: 0, marginBottom: ".5rem" }}>
                {selectedCategory === "Uncategorized" ? "Uncategorized entries" : `Entries in “${selectedCategory}”`}
              </h3>
            )}

            {!selectedCategory && <p className="muted">Select a category or source on the left.</p>}
            {selectedCategory && visibleEntries.length === 0 && <p className="muted">No entries found.</p>}

            {visibleEntries.map((e) => (
              <div key={e.id} className="card" style={{ marginBottom: ".75rem" }}>
                <div className="row-between">
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center'}}>
                    <strong>{e.title}</strong>
                    
                    {/* Category Tag */}
                    {e.category && <span className="tag">{e.category}</span>}
                    
                    {/* Source Tag (Strict: Only show if valid API) */}
                    {e.sourceApi && 
                     VALID_API_SOURCES.includes(e.sourceApi.toLowerCase()) && 
                     e.sourceApi.toLowerCase() !== (e.category||'').toLowerCase() && (
                      <span className="tag" style={{opacity: 0.6, border: '1px solid #444'}}>via {e.sourceApi}</span>
                    )}
                  </div>
                  <span className="badge-date">{new Date(e.eventDate).toLocaleDateString()}</span>
                </div>
                {e.description && (
                  <p style={{ marginTop: ".4rem", marginBottom: 0, whiteSpace: "pre-wrap" }}>
                    {e.description}
                  </p>
                )}
                <div style={{ marginTop: ".5rem" }}>
                  <a className="btn btn-inline" href={`/timeline?category=${encodeURIComponent(e.category ?? "")}`}>
                    View in Timeline
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default CategoriesPage;