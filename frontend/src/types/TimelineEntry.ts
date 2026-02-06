
export type EntryType =
  | "Achievement"
  | "Activity"
  | "Milestone"
  | "Memory"
  | "Other";

export interface TimelineEntry {
  id: number;
  userId: number;
  title: string;
  description: string;
  eventDate: string; // ISO string from backend

  entryType: string; // or EntryType (we can tighten later)
  category: string;

  imageUrl: string;
  externalUrl: string;

  // Integration info: GitHub, Notion, Todoist
  sourceApi: string;
  externalId: string;
  metadata: string;

  createdAt: string;
  updatedAt: string;
}
