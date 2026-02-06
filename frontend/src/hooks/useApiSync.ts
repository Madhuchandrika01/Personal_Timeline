import { useState, useEffect, useCallback } from "react";
import { fetchConnections, connectApi, disconnectApi } from "../services/apiConnections";
import { syncProvider } from "../services/integrations";
import type { ApiConnection, ApiProviderId } from "../types/ApiConnection";

export const useApiSync = () => {
  const [connections, setConnections] = useState<ApiConnection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [syncingProvider, setSyncingProvider] = useState<ApiProviderId | null>(null);

  
  const refreshConnections = useCallback(async () => {
    try {
      
      const data = await fetchConnections();
      setConnections(data);
      setError(null);
    } catch (err) {
      console.error("Failed to refresh connections", err);
    } finally {
      setLoading(false); 
    }
  }, []);

  // Initial load
  useEffect(() => {
    setLoading(true);
    refreshConnections();
  }, [refreshConnections]);

  const connect = async (provider: ApiProviderId, token: string) => {
    try {
      const updated = await connectApi(provider, token);
      setConnections((prev) => {
        const others = prev.filter((c) => c.apiProvider !== provider);
        return [...others, updated];
      });
      return updated;
    } catch (err) {
      throw err;
    }
  };

  const disconnect = async (provider: ApiProviderId) => {
    try {
      const remaining = await disconnectApi(provider);
      setConnections(remaining);
    } catch (err) {
      throw err;
    }
  };

  const sync = async (provider: ApiProviderId) => {
    setSyncingProvider(provider);
    try {
      // 1. Run the sync
      await syncProvider(provider);
      
      await refreshConnections();
      
    } catch (err) {
      throw err;
    } finally {
      setSyncingProvider(null);
    }
  };

  return { 
    connections, 
    loading, 
    error, 
    connect, 
    disconnect, 
    sync, 
    syncingProvider 
  };
};