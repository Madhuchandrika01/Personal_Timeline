import api from "./api";

export type TimelineEntry = {
  id: number;
  userId: number;
  title: string;
  description?: string | null;
  eventDate: string;
  entryType?: string | null;
  category?: string | null;
  imageUrl?: string | null;
  externalUrl?: string | null;
  sourceApi?: string | null;
  externalId?: string | null;
  metadata?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export function dateOnlyToIsoNoonUTC(dateOnly: string): string {
  const ymd = (dateOnly ?? "").slice(0, 10);
  return `${ymd}T12:00:00.000Z`;
}

export async function fetchTimeline(): Promise<TimelineEntry[]> {
  const { data } = await api.get<TimelineEntry[]>("/api/timeline");
  return data;
}

export async function createTimelineEntry(input: Partial<TimelineEntry>) {
  const payload = {
    title: input.title ?? "",
    description: input.description ?? "",
    eventDate: input.eventDate
      ? dateOnlyToIsoNoonUTC(String(input.eventDate))
      : dateOnlyToIsoNoonUTC(new Date().toISOString().slice(0, 10)),
    entryType: input.entryType ?? "manual",
    category: (input.category ?? "general") || "general",
    imageUrl: input.imageUrl ?? null,
    externalUrl: input.externalUrl ?? null,
    sourceApi: input.sourceApi ?? "manual",
    externalId: input.externalId ?? null,
    metadata: input.metadata ?? null,
  };
  const { data } = await api.post<TimelineEntry>("/api/timeline", payload);
  return data;
}

export async function updateTimelineEntry(id: number, input: Partial<TimelineEntry>) {
  const payload: Record<string, unknown> = {};
  if (input.title !== undefined) payload.title = input.title;
  if (input.description !== undefined) payload.description = input.description;
  if (input.eventDate) payload.eventDate = dateOnlyToIsoNoonUTC(String(input.eventDate));
  if (input.entryType !== undefined) payload.entryType = input.entryType;
  if (input.category !== undefined) payload.category = input.category;
  if (input.imageUrl !== undefined) payload.imageUrl = input.imageUrl;
  if (input.externalUrl !== undefined) payload.externalUrl = input.externalUrl;
  if (input.sourceApi !== undefined) payload.sourceApi = input.sourceApi;
  if (input.externalId !== undefined) payload.externalId = input.externalId;
  if (input.metadata !== undefined) payload.metadata = input.metadata;

  const { data } = await api.put<TimelineEntry>(`/api/timeline/${id}`, payload);
  return data;
}

export async function deleteTimelineEntry(id: number) {
  await api.delete(`/api/timeline/${id}`);
}

export async function uploadImageFile(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);

  const { data } = await api.post<{ url: string }>("/api/upload", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  const baseUrl = import.meta.env.VITE_API_BASE || "http://localhost:5275";
  return `${baseUrl}${data.url}`;
}