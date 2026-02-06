// src/services/integrations.ts
import api from "./api";
import type { ApiProviderId } from "../types/ApiConnection";
import type { TimelineEntry } from "../types/TimelineEntry";

/**
 * Ask backend to sync a specific provider (github / notion / todoist).
 * Backend: POST /api/integrations/{provider}/sync
 * Returns the list of new/updated TimelineEntry objects.
 */
export async function syncProvider(
  provider: ApiProviderId
): Promise<TimelineEntry[]> {
  const res = await api.post<TimelineEntry[]>(
    `/api/integrations/${provider}/sync`
  );
  return res.data;
}
