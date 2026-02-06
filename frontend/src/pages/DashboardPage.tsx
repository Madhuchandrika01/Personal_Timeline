import React, { useEffect, useMemo, useState } from "react";
import { fetchTimeline, type TimelineEntry } from "../services/timeline";

const DashboardPage: React.FC = () => {
  const [entries, setEntries] = useState<TimelineEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;

    (async () => {
      try {
        setError(null);
        setLoading(true);
        const data = await fetchTimeline();
        if (live) {
          setEntries(data);
        }
      } catch (err) {
        console.error("Failed to load dashboard data", err);
        if (live) setError("Failed to load timeline data.");
      } finally {
        if (live) setLoading(false);
      }
    })();

    return () => {
      live = false;
    };
  }, []);

  // ---------- Stats ----------
  const {
    totalEntries,
    entriesThisWeek,
    sourceStats,
    categoryStats,
    recentEntries,
  } = useMemo(() => {
    if (!entries || entries.length === 0) {
      return {
        totalEntries: 0,
        entriesThisWeek: 0,
        sourceStats: [] as { label: string; key: string; count: number }[],
        categoryStats: [] as { category: string; count: number }[],
        recentEntries: [] as TimelineEntry[],
      };
    }

    const now = new Date();
    const nowTs = now.getTime();
    const weekAgoTs = nowTs - 7 * 24 * 60 * 60 * 1000;

    let total = entries.length;
    let weekCount = 0;

    const sourceMap = new Map<string, number>();
    const categoryMap = new Map<string, number>();

    const parsedEntries: { entry: TimelineEntry; ts: number }[] = [];

    for (const e of entries) {
      const ts = Date.parse(e.eventDate);
      if (!Number.isNaN(ts)) {
        parsedEntries.push({ entry: e, ts });
        if (ts >= weekAgoTs && ts <= nowTs) {
          weekCount += 1;
        }
      }

      const rawSource = (e as any).sourceApi as string | undefined;
      let sourceKey = "manual";

      if (rawSource && rawSource.trim() !== "") {
        sourceKey = rawSource.toLowerCase();
      }

    
      if (sourceKey === "import") {

        sourceKey = "manual";
      }

      sourceMap.set(sourceKey, (sourceMap.get(sourceKey) ?? 0) + 1);

      const catKey =
        (e.category && e.category.trim() !== ""
          ? e.category.trim()
          : "uncategorized");
      categoryMap.set(catKey, (categoryMap.get(catKey) ?? 0) + 1);
    }

    const sourceStatsArr: { label: string; key: string; count: number }[] = [];

    const pushSource = (key: string, label: string) => {
      const count = sourceMap.get(key) ?? 0;
      if (count > 0) {
        sourceStatsArr.push({ key, label, count });
      }
    };

    // Known sources + manual
    pushSource("manual", "Manual");
    pushSource("github", "GitHub");
    pushSource("todoist", "Todoist");
    pushSource("notion", "Notion");

    
    for (const [key, count] of sourceMap.entries()) {
      if (!["manual", "github", "todoist", "notion", "import"].includes(key)) {
        sourceStatsArr.push({
          key,
          label: key.charAt(0).toUpperCase() + key.slice(1),
          count,
        });
      }
    }

    const categoryStatsArr = Array.from(categoryMap.entries())
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count);

    const recentEntries = parsedEntries
      .sort((a, b) => b.ts - a.ts)
      .slice(0, 5)
      .map((x) => x.entry);

    return {
      totalEntries: total,
      entriesThisWeek: weekCount,
      sourceStats: sourceStatsArr,
      categoryStats: categoryStatsArr,
      recentEntries,
    };
  }, [entries]);

  return (
    <div className="container">
      <h2 style={{ marginBottom: ".75rem" }}>Dashboard</h2>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: "1rem" }}>
          {error}
        </div>
      )}

      {loading ? (
        <p className="muted">Loading dashboard…</p>
      ) : (
        <>
          {/* Top stats row */}
          <div className="row-wrap" style={{ gap: "1rem", marginBottom: "1.25rem" }}>
            <div className="card" style={{ flex: 1, minWidth: 220 }}>
              <div className="muted" style={{ fontSize: ".8rem" }}>
                Total entries
              </div>
              <div style={{ fontSize: "1.8rem", fontWeight: 600, marginTop: ".25rem" }}>
                {totalEntries}
              </div>
              <p className="muted" style={{ marginTop: ".4rem", fontSize: ".85rem" }}>
                All items in your personal timeline.
              </p>
            </div>

            <div className="card" style={{ flex: 1, minWidth: 220 }}>
              <div className="muted" style={{ fontSize: ".8rem" }}>
                Entries this week
              </div>
              <div style={{ fontSize: "1.8rem", fontWeight: 600, marginTop: ".25rem" }}>
                {entriesThisWeek}
              </div>
              <p className="muted" style={{ marginTop: ".4rem", fontSize: ".85rem" }}>
                Based on activity from the last 7 days.
              </p>
            </div>

            <div className="card" style={{ flex: 1, minWidth: 220 }}>
              <div className="muted" style={{ fontSize: ".8rem" }}>
                By source
              </div>
              {sourceStats.length === 0 ? (
                <p className="muted" style={{ marginTop: ".4rem", fontSize: ".85rem" }}>
                  No entries yet. Connect GitHub, Todoist, or Notion to get started.
                </p>
              ) : (
                <ul
                  style={{
                    listStyle: "none",
                    padding: 0,
                    margin: ".4rem 0 0 0",
                    fontSize: ".9rem",
                  }}
                >
                  {sourceStats.map((s) => (
                    <li
                      key={s.key}
                      className="row-between"
                      style={{ marginBottom: ".15rem" }}
                    >
                      <span className="muted">{s.label}</span>
                      <span style={{ fontWeight: 600 }}>{s.count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Category breakdown & recent activity */}
          <div className="row-wrap" style={{ gap: "1rem" }}>
            {/* Categories */}
            <div className="card" style={{ flex: 1, minWidth: 260 }}>
              <h3 style={{ marginTop: 0, marginBottom: ".5rem" }}>By category</h3>
              {categoryStats.length === 0 ? (
                <p className="muted">No entries yet.</p>
              ) : (
                <ul
                  style={{
                    listStyle: "none",
                    padding: 0,
                    margin: 0,
                    fontSize: ".9rem",
                  }}
                >
                  {categoryStats.map((c) => (
                    <li
                      key={c.category}
                      className="row-between"
                      style={{ padding: ".25rem 0" }}
                    >
                      <span style={{ textTransform: "capitalize" }}>
                        {c.category}
                      </span>
                      <span className="tag">{c.count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Recent activity */}
            <div className="card" style={{ flex: 2, minWidth: 320 }}>
              <h3 style={{ marginTop: 0, marginBottom: ".5rem" }}>Recent activity</h3>
              {recentEntries.length === 0 ? (
                <p className="muted">Nothing here yet. Add an entry on the Timeline page.</p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: ".5rem" }}>
                  {recentEntries.map((e) => {
                    const dateLabel = new Date(e.eventDate).toLocaleDateString();

                    const sourceKey =
                      ((e as any).sourceApi as string | undefined)?.toLowerCase() ??
                      "";

                    let sourceLabel: string | null = null;
                    if (sourceKey === "github") sourceLabel = "GitHub";
                    else if (sourceKey === "todoist") sourceLabel = "Todoist";
                    else if (sourceKey === "notion") sourceLabel = "Notion";

                    const categoryLabel = e.category ?? "";
                    const showSourceBadge =
                      sourceLabel &&
                      sourceLabel.toLowerCase() !== categoryLabel.toLowerCase();

                    return (
                      <div
                        key={e.id}
                        className="card"
                        style={{
                          margin: 0,
                          padding: ".6rem .75rem",
                          backgroundColor: "transparent",
                          border: "1px solid rgba(255,255,255,0.06)",
                        }}
                      >
                        <div className="row-between" style={{ gap: ".5rem" }}>
                          <div className="row-wrap" style={{ gap: ".4rem" }}>
                            <strong>{e.title}</strong>
                            {categoryLabel && (
                              <span className="tag">
                                {categoryLabel}
                              </span>
                            )}
                            {showSourceBadge && (
                              <span className="tag" style={{ opacity: 0.6, border: '1px solid #444' }}>
                                {sourceLabel}
                              </span>
                            )}
                          </div>
                          <span className="badge-date">{dateLabel}</span>
                        </div>
                        {e.description && (
                          <p
                            className="muted"
                            style={{
                              marginTop: ".35rem",
                              whiteSpace: "nowrap",
                              textOverflow: "ellipsis",
                              overflow: "hidden",
                              maxWidth: "100%",
                            }}
                          >
                            {e.description}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default DashboardPage;