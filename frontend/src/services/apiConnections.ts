// src/services/apiConnections.ts
import api from "./api";
import type {
  ApiConnection,
  ApiProviderId,
} from "../types/ApiConnection";

/**
 * Get all API connections for the current user.
 * Backend: GET /api/connections
 */
export async function fetchConnections(): Promise<ApiConnection[]> {
  const res = await api.get<ApiConnection[]>("/api/connections");
  return res.data;
}

/**
 * Connect or update a provider (github / notion / todoist)
 * Backend: POST /api/connections/{provider}
 * Body: { accessToken: string }
 */
export async function connectApi(
  provider: ApiProviderId,
  accessToken: string
): Promise<ApiConnection> {
  const res = await api.post<ApiConnection>(
    `/api/connections/${provider}`,
    { accessToken }
  );
  return res.data;
}

/**
 * Disconnect a provider.
 * Backend: DELETE /api/connections/{provider}
 * Returns the updated list of connections.
 */
export async function disconnectApi(
  provider: ApiProviderId
): Promise<ApiConnection[]> {
  const res = await api.delete<ApiConnection[]>(
    `/api/connections/${provider}`
  );
  return res.data;
}
