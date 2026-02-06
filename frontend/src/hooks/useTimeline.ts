import { useState, useEffect, useCallback } from "react";
import { 
  fetchTimeline, 
  createTimelineEntry, 
  updateTimelineEntry, 
  deleteTimelineEntry,
  type TimelineEntry 
} from "../services/timeline";

export const useTimeline = () => {
  const [entries, setEntries] = useState<TimelineEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshTimeline = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchTimeline();
      setEntries(data);
      setError(null);
    } catch (err) {
      setError("Failed to load timeline.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshTimeline();
  }, [refreshTimeline]);

  const addEntry = async (entry: Partial<TimelineEntry>) => {
    try {
      const newEntry = await createTimelineEntry(entry);
      setEntries((prev) => [newEntry, ...prev]);
      return newEntry;
    } catch (err) {
      throw new Error("Failed to create entry");
    }
  };

  const editEntry = async (id: number, entry: Partial<TimelineEntry>) => {
    try {
      const updated = await updateTimelineEntry(id, entry);
      setEntries((prev) => prev.map((e) => (e.id === id ? updated : e)));
      return updated;
    } catch (err) {
      throw new Error("Failed to update entry");
    }
  };

  const removeEntry = async (id: number) => {
    try {
      await deleteTimelineEntry(id);
      setEntries((prev) => prev.filter((e) => e.id !== id));
    } catch (err) {
      throw new Error("Failed to delete entry");
    }
  };

  return { entries, loading, error, refreshTimeline, addEntry, editEntry, removeEntry };
};