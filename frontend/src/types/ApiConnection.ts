
export type ApiProviderId = "github" | "notion" | "todoist";

export interface ApiConnection {
  id: number;
  userId: number;

  apiProvider: ApiProviderId;
  accessToken: string;
  refreshToken: string;
  tokenExpiresAt: string;
  lastSyncAt: string;
  isActive: boolean;
  settings: string; 
}
