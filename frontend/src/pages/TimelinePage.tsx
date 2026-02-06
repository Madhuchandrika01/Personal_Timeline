import React, { useEffect, useMemo, useState } from "react";
import {
  createTimelineEntry,
  fetchTimeline,
  updateTimelineEntry,
  deleteTimelineEntry,
  uploadImageFile,
} from "../services/timeline";
import type { TimelineEntry } from "../services/timeline";
import { useLocation, useNavigate } from "react-router-dom";

// --- CATEGORIES ---
const CATEGORY_OPTIONS = [
  "internship",
  "course",
  "project",
  "work",
  "personal",
  "general",
];

// --- ENTRY TYPES ---
const ENTRY_TYPE_OPTIONS = [
  "Activity",    
  "Achievement", 
  "Milestone",   
  "Memory",      
  "Task",        
  "Document",
  "Project"
];

const normalizeCategory = (c: string | null | undefined) => {
  if (!c) return "__ALL__";
  return c.trim();
};

const isImageFile = (url: string) => {
  if (!url) return false;
  const lower = url.toLowerCase();
  return (
    lower.endsWith(".jpg") ||
    lower.endsWith(".jpeg") ||
    lower.endsWith(".png") ||
    lower.endsWith(".gif") ||
    lower.endsWith(".webp") ||
    lower.endsWith(".svg")
  );
};

const TimelinePage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [entries, setEntries] = useState<TimelineEntry[]>([]);

  // --- SEARCH STATE ---
  const [searchQuery, setSearchQuery] = useState("");

  // --- ADD FORM STATE ---
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [category, setCategory] = useState("");
  const [entryType, setEntryType] = useState("Activity"); 
  const [imageUrl, setImageUrl] = useState("");
  const [externalUrl, setExternalUrl] = useState("");
  const [metadata, setMetadata] = useState(""); 

  // --- EDIT FORM STATE ---
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editDate, setEditDate] = useState<string>("");
  const [editCategory, setEditCategory] = useState<string>("");
  const [editEntryType, setEditEntryType] = useState("Activity");
  const [editImageUrl, setEditImageUrl] = useState("");
  const [editExternalUrl, setEditExternalUrl] = useState("");
  const [editMetadata, setEditMetadata] = useState(""); // 

  const [selectedCategory, setSelectedCategory] = useState<string>("__ALL__");

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const fromUrl = normalizeCategory(params.get("category"));
    setSelectedCategory(fromUrl);
    if (fromUrl !== "__ALL__") {
      setCategory(fromUrl);
    }
  }, [location.search]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setError(null);
        setLoading(true);
        const data = await fetchTimeline();
        if (alive) setEntries(data);
      } catch {
        if (alive) setError("Failed to load timeline.");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of entries) {
      const c = (e.category ?? "").trim();
      if (!c) continue;
      counts.set(c, (counts.get(c) ?? 0) + 1);
    }
    return counts;
  }, [entries]);

  const chipCategories = useMemo(
    () =>
      Array.from(categoryCounts.keys()).sort((a, b) =>
        a.localeCompare(b, undefined, { sensitivity: "base" })
      ),
    [categoryCounts]
  );

  const filteredEntries = useMemo(() => {
    let result = entries;
    if (selectedCategory !== "__ALL__") {
        result = result.filter(
            (e) => (e.category ?? "").trim() === selectedCategory
        );
    }
    if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        result = result.filter(e => 
            e.title.toLowerCase().includes(q) || 
            (e.description || "").toLowerCase().includes(q)
        );
    }
    return result;
  }, [entries, selectedCategory, searchQuery]);

  const selectChip = (cat: string) => {
    if (cat === "__ALL__") {
      navigate("/timeline", { replace: true });
    } else {
      navigate(`/timeline?category=${encodeURIComponent(cat)}`, {
        replace: true,
      });
    }
  };

  const handleFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
    isEditMode: boolean
  ) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const file = files[0];
      try {
        const uploadedUrl = await uploadImageFile(file);
        if (isEditMode) {
          setEditImageUrl(uploadedUrl);
        } else {
          setImageUrl(uploadedUrl);
        }
      } catch (err) {
        alert("Failed to upload file.");
      }
    }
  };

  const handleRemoveAttachment = (isEditMode: boolean) => {
    if (confirm("Remove this attachment?")) {
      if (isEditMode) {
        setEditImageUrl("");
      } else {
        setImageUrl("");
      }
    }
  };

  const onAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const resolvedCategory =
        category ||
        (selectedCategory !== "__ALL__" ? selectedCategory : "general");

      const created = await createTimelineEntry({
        title,
        description,
        eventDate: date,
        entryType: entryType,
        category: resolvedCategory.trim(),
        imageUrl: imageUrl.trim(),
        externalUrl: externalUrl.trim(),
        metadata: metadata.trim(), // *** SAVE METADATA ***
        sourceApi: "manual",
      });
      setEntries((prev) => [created, ...prev]);
      
      setTitle("");
      setDescription("");
      setImageUrl("");
      setExternalUrl("");
      setMetadata("");
      setEntryType("Activity");
      if (selectedCategory === "__ALL__") {
        setCategory("");
      }
    } catch {
      setError("Failed to add entry.");
    }
  };

  const startEdit = (it: TimelineEntry) => {
    setEditingId(it.id);
    setEditTitle(it.title);
    setEditDesc(it.description ?? "");
    setEditDate(it.eventDate.slice(0, 10));
    const ec = (it.category ?? "general").toString();
    setEditCategory(ec || "general");
    
    let et = it.entryType || "Activity";
    if (et.toLowerCase() === "manual") et = "Activity";

    setEditEntryType(et);
    setEditImageUrl(it.imageUrl ?? "");
    setEditExternalUrl(it.externalUrl ?? "");
    setEditMetadata(it.metadata ?? ""); // *** LOAD METADATA ***
  };

  const saveEdit = async () => {
    if (editingId == null) return;
    try {
      const updated = await updateTimelineEntry(editingId, {
        title: editTitle,
        description: editDesc,
        eventDate: editDate,
        entryType: editEntryType,
        category: (editCategory || "general").trim(),
        imageUrl: editImageUrl.trim(),
        externalUrl: editExternalUrl.trim(),
        metadata: editMetadata.trim() // *** UPDATE METADATA ***
      });
      setEntries((prev) =>
        prev.map((e) => (e.id === updated.id ? updated : e))
      );
      setEditingId(null);
    } catch {
      setError("Failed to update entry.");
    }
  };

  const cancelEdit = () => setEditingId(null);

  const onDelete = async (id: number) => {
    if (!confirm("Delete this entry?")) return;
    try {
      await deleteTimelineEntry(id);
      setEntries((prev) => prev.filter((e) => e.id !== id));
    } catch {
      setError("Failed to delete entry.");
    }
  };

  const getTypeBadge = (type: string | null | undefined, sourceApi: string | null | undefined) => {
    let icon = "📌";
    let label = type || "Activity";
    const t = (type || "").toLowerCase();
    const s = (sourceApi || "").toLowerCase();

    if (t === "manual") { icon = "🏃"; label = "Activity"; }
    else if (!type || t === "") {
        if (s === "notion") { icon = "📄"; label = "Document"; }
        else if (s === "github") { icon = "🚀"; label = "Project"; }
        else if (s === "todoist") { icon = "✅"; label = "Task"; }
        else { icon = "🏃"; label = "Activity"; }
    }
    else if (t === "achievement") icon = "🏆";
    else if (t === "memory") icon = "🧠";
    else if (t === "milestone") icon = "🚩";
    else if (t === "task") icon = "✅";
    else if (t === "document") icon = "📄";
    else if (t === "project") icon = "🚀";
    else if (t === "activity") icon = "🏃";
    
    return <span style={{ fontSize: "0.8rem", opacity: 0.8, marginRight: "8px" }}>{icon} {label}</span>;
  };

  return (
    <div className="container">
      <h2 style={{ margin: "0 0 .75rem 0" }}>My Personal Timeline</h2>

      <div style={{ marginBottom: "1rem" }}>
        <input
            className="input"
            placeholder="🔍 Search timeline events..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ width: "100%" }}
        />
      </div>

      <div style={{ fontSize: "0.85rem", color: "#aaa", marginBottom: "0.5rem" }}>Filter by Category:</div>
      <div className="chip-row">
        <button
          className={`chip ${
            selectedCategory === "__ALL__" ? "chip-active" : ""
          }`}
          onClick={() => selectChip("__ALL__")}
        >
          <span>All</span>
          <span className="chip-count">{entries.length}</span>
        </button>
        {chipCategories.map((c) => (
          <button
            key={c}
            className={`chip ${selectedCategory === c ? "chip-active" : ""}`}
            onClick={() => selectChip(c)}
            title={`Filter by ${c}`}
          >
            <span>{c}</span>
            <span className="chip-count">{categoryCounts.get(c) ?? 0}</span>
          </button>
        ))}
      </div>

      {/* Add Form */}
      <section className="card" style={{ marginTop: "1rem" }}>
        <h3 className="section-title">Add Entry</h3>
        <form onSubmit={onAdd} className="form-grid">
          <label>
            <div className="muted">Title</div>
            <input
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Finished Assignment 5"
              required
            />
          </label>

          <label>
            <div className="muted">Description (optional)</div>
            <textarea
              className="textarea"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="details…"
              rows={3}
            />
          </label>

          <div className="row-wrap" style={{ gap: "1rem" }}>
            <label className="label-grow">
              <div className="muted">Attachment</div>
              {imageUrl ? (
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "5px" }}>
                  <span style={{ fontSize: "0.85rem", color: "#4CAF50" }}>
                    ✓ {imageUrl.split("/").pop()}
                  </span>
                  <button 
                    type="button" 
                    className="btn btn-inline btn-danger" 
                    style={{ padding: "2px 8px", fontSize: "0.75rem" }}
                    onClick={() => handleRemoveAttachment(false)}
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <input
                  className="input"
                  type="file"
                  accept="image/*,.pdf,.doc,.docx,.txt"
                  onChange={(e) => handleFileChange(e, false)}
                />
              )}
            </label>

            <label className="label-grow">
              <div className="muted">Link URL (Optional)</div>
              <input
                className="input"
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                placeholder="https://google.com"
              />
            </label>
          </div>

          {/* *** METADATA FIELD (NEW) *** */}
          <label>
            <div className="muted">Metadata / Extra Details (Optional)</div>
            <textarea
              className="input"
              value={metadata}
              onChange={(e) => setMetadata(e.target.value)}
              placeholder='e.g. Location: Chicago, Mood: Happy, or {"tag": "important"}'
              rows={2}
              style={{ fontSize: "0.85rem", fontFamily: "monospace" }}
            />
          </label>

          <div className="row-wrap" style={{ gap: "1rem" }}>
            <label className="label-grow">
              <div className="muted">Date</div>
              <input
                className="input date-input"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </label>

            <label className="label-grow">
              <div className="muted">Type</div>
              <select
                className="input"
                value={entryType}
                onChange={(e) => setEntryType(e.target.value)}
                required
              >
                {ENTRY_TYPE_OPTIONS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </label>

            <label className="label-grow">
              <div className="muted">Category</div>
              <select
                className="input"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                required
              >
                <option value="">Select a category…</option>
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div>
            <button className="btn btn-inline" type="submit">
              Add
            </button>
          </div>
        </form>
      </section>

      {/* Timeline Entries */}
      <section style={{ marginTop: "1.25rem" }}>
        <h3 className="section-title">Entries</h3>
        {loading && <p>Loading…</p>}
        {error && <p style={{ color: "salmon" }}>{error}</p>}
        {!loading && filteredEntries.length === 0 && (
          <p className="muted">
            No entries match your search.
          </p>
        )}

        {filteredEntries.map((e) => (
          <div key={e.id} className="card">
            {editingId === e.id ? (
              <div className="form-grid">
                <label>
                  <div className="muted">Title</div>
                  <input
                    className="input"
                    value={editTitle}
                    onChange={(ev) => setEditTitle(ev.target.value)}
                  />
                </label>
                <label>
                  <div className="muted">Description</div>
                  <textarea
                    className="textarea"
                    value={editDesc}
                    onChange={(ev) => setEditDesc(ev.target.value)}
                    rows={3}
                  />
                </label>

                {/* *** EDIT METADATA *** */}
                <label>
                    <div className="muted">Metadata</div>
                    <textarea
                        className="input"
                        value={editMetadata}
                        onChange={(ev) => setEditMetadata(ev.target.value)}
                        rows={2}
                        style={{ fontSize: "0.85rem", fontFamily: "monospace" }}
                    />
                </label>

                <div className="row-wrap" style={{ gap: "1rem" }}>
                  <label className="label-grow">
                    <div className="muted">Attachment</div>
                    {editImageUrl ? (
                      <div style={{ 
                        marginTop: "5px", 
                        padding: "8px", 
                        background: "#1e2330", 
                        borderRadius: "6px", 
                        border: "1px solid #2e3440",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between"
                      }}>
                        <div style={{ fontSize: "0.85rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "200px" }}>
                          📎 {editImageUrl.split("/").pop()}
                        </div>
                        <button 
                          type="button" 
                          className="btn btn-inline btn-danger"
                          style={{ padding: "4px 10px", fontSize: "0.75rem" }}
                          onClick={() => handleRemoveAttachment(true)}
                        >
                          Remove / Replace
                        </button>
                      </div>
                    ) : (
                      <input
                        className="input"
                        type="file"
                        accept="image/*,.pdf,.doc,.docx,.txt"
                        onChange={(ev) => handleFileChange(ev, true)}
                      />
                    )}
                  </label>

                  <label className="label-grow">
                    <div className="muted">Link URL</div>
                    <input
                      className="input"
                      value={editExternalUrl}
                      onChange={(ev) => setEditExternalUrl(ev.target.value)}
                    />
                  </label>
                </div>

                <div className="row-wrap" style={{ gap: "1rem" }}>
                  <label className="label-grow">
                    <div className="muted">Date</div>
                    <input
                      className="input date-input"
                      type="date"
                      value={editDate}
                      onChange={(ev) => setEditDate(ev.target.value)}
                    />
                  </label>

                  <label className="label-grow">
                    <div className="muted">Type</div>
                    <select
                      className="input"
                      value={editEntryType}
                      onChange={(e) => setEditEntryType(e.target.value)}
                      required
                    >
                      {ENTRY_TYPE_OPTIONS.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </label>

                  <label className="label-grow">
                    <div className="muted">Category</div>
                    <select
                      className="input"
                      value={editCategory}
                      onChange={(e2) => setEditCategory(e2.target.value)}
                      required
                    >
                      {CATEGORY_OPTIONS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div style={{ display: "flex", gap: ".5rem" }}>
                  <button
                    className="btn btn-inline"
                    type="button"
                    onClick={saveEdit}
                  >
                    Save
                  </button>
                  <button
                    className="btn btn-inline"
                    type="button"
                    onClick={cancelEdit}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="row-between">
                  <div
                    className="row-wrap"
                    style={{ gap: ".5rem", alignItems: "baseline" }}
                  >
                    <strong>{e.title}</strong>
                    {getTypeBadge(e.entryType, e.sourceApi)}
                    {e.category && <span className="tag">{e.category}</span>}
                    {e.sourceApi && e.sourceApi !== "manual" && e.sourceApi !== "import" && (
                      <span 
                        className="tag" 
                        style={{ 
                          backgroundColor: "transparent", 
                          border: "1px solid #444", 
                          color: "#888",
                          fontSize: "0.75rem"
                        }}
                      >
                        via {e.sourceApi}
                      </span>
                    )}
                  </div>
                  <span className="badge-date">
                    {new Date(e.eventDate).toLocaleDateString()}
                  </span>
                </div>

                {e.imageUrl && (
                  <div style={{ marginTop: "0.75rem" }}>
                    {isImageFile(e.imageUrl) ? (
                      <div style={{ borderRadius: "8px", overflow: "hidden" }}>
                        <img
                          src={e.imageUrl}
                          alt="timeline attachment"
                          style={{
                            width: "100%",
                            height: "auto",
                            display: "block",
                            maxHeight: "300px",
                            objectFit: "cover",
                          }}
                          onError={(ev) => {
                            (ev.target as HTMLImageElement).style.display = "none";
                          }}
                        />
                      </div>
                    ) : (
                      <a
                        href={e.imageUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-inline"
                        style={{
                          backgroundColor: "#2a3a66",
                          borderColor: "#3b4d80",
                          fontSize: "0.9rem",
                          textDecoration: "none",
                        }}
                      >
                        📄 View Attachment ({e.imageUrl.split(".").pop()})
                      </a>
                    )}
                  </div>
                )}

                {e.description && (
                  <p style={{ margin: ".5rem 0 0 0", whiteSpace: "pre-wrap" }}>
                    {e.description}
                  </p>
                )}
                
                {/* *** SHOW METADATA IF EXISTS (COLLAPSIBLE) *** */}
                {e.metadata && (
                    <details style={{ marginTop: "0.5rem", fontSize: "0.8rem", color: "#888" }}>
                        <summary style={{ cursor: "pointer", userSelect: "none" }}>View Metadata</summary>
                        <pre style={{ 
                            backgroundColor: "#111", 
                            padding: "8px", 
                            borderRadius: "4px", 
                            overflowX: "auto", 
                            marginTop: "4px",
                            color: "#aaa" 
                        }}>
                            {e.metadata}
                        </pre>
                    </details>
                )}

                {e.externalUrl && (
                  <div style={{ marginTop: ".6rem" }}>
                    <a
                      href={e.externalUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-inline"
                      style={{
                        fontSize: "0.85rem",
                        padding: "0.4rem 0.8rem",
                        textDecoration: "none",
                      }}
                    >
                      🔗 Visit Link
                    </a>
                  </div>
                )}

                <div style={{ marginTop: 8, display: "flex", gap: 8 }}>
                  <button
                    className="btn btn-inline"
                    type="button"
                    onClick={() => startEdit(e)}
                  >
                    Edit
                  </button>
                  <button
                    className="btn btn-inline btn-danger"
                    type="button"
                    onClick={() => onDelete(e.id)}
                  >
                    Delete
                  </button>
                </div>
              </>
            )}
          </div>
        ))}
      </section>
    </div>
  );
};

export default TimelinePage;