import React, { useState } from "react";
import { useApiSync } from "../hooks/useApiSync";
import type { ApiProviderId } from "../types/ApiConnection";

const PROVIDERS: {
  id: ApiProviderId;
  label: string;
  description: string;
}[] = [
  {
    id: "github",
    label: "GitHub",
    description: "Pull commits and repository activity into your personal timeline.",
  },
  {
    id: "notion",
    label: "Notion",
    description: "Turn pages / database entries into documents.",
  },
  {
    id: "todoist",
    label: "Todoist",
    description: "Convert completed tasks into timeline activities.",
  },
];

const SettingsPage: React.FC = () => {
  const { 
    connections, 
    loading, 
    error: hookError, 
    connect, 
    disconnect, 
    sync, 
    syncingProvider 
  } = useApiSync();

  const [tokens, setTokens] = useState<Record<ApiProviderId, string>>({
    github: "",
    notion: "",
    todoist: "",
  });
  const [uiError, setUiError] = useState<string | null>(null);

  const [savingProvider, setSavingProvider] = useState<ApiProviderId | null>(null);
  const [disconnectingProvider, setDisconnectingProvider] = useState<ApiProviderId | null>(null);

  
  const formatTime = (isoString: string) => {
     const dateStr = isoString.endsWith("Z") ? isoString : isoString + "Z";
     return new Date(dateStr).toLocaleString("en-US", {
        timeZone: "America/Chicago",
        year: 'numeric', month: 'numeric', day: 'numeric',
        hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true
     });
  };

  const getConnection = (provider: ApiProviderId) =>
    connections.find((c) => c.apiProvider === provider);

  const handleTokenChange = (provider: ApiProviderId, value: string) => {
    setTokens((prev) => ({ ...prev, [provider]: value }));
  };

  const handleConnect = async (provider: ApiProviderId) => {
    const token = tokens[provider].trim();
    if (!token) {
      setUiError("Please enter an access token.");
      return;
    }
    try {
      setUiError(null);
      setSavingProvider(provider);
      await connect(provider, token);
    } catch (err) {
      setUiError(`Failed to connect ${provider}.`);
    } finally {
      setSavingProvider(null);
    }
  };

  const handleDisconnect = async (provider: ApiProviderId) => {
    try {
      setUiError(null);
      setDisconnectingProvider(provider);
      await disconnect(provider);
      setTokens((prev) => ({ ...prev, [provider]: "" }));
    } catch (err) {
      setUiError(`Failed to disconnect ${provider}.`);
    } finally {
      setDisconnectingProvider(null);
    }
  };

  const handleSync = async (provider: ApiProviderId) => {
    try {
      setUiError(null);
      await sync(provider);
    } catch (err) {
      setUiError(`Failed to sync ${provider}.`);
    }
  };

  return (
    
    <div className="container" style={{ width: "100%", maxWidth: "100%", padding: "0 20px" }}>
      
      <div style={{ marginBottom: "2rem" }}>
        <h2 style={{ marginTop: 0 }}>Settings</h2>
        <p className="muted">
          Manage API Connections.
        </p>

        {(hookError || uiError) && (
          <div className="alert alert-error" style={{ marginTop: "1rem" }}>
            {hookError || uiError}
          </div>
        )}
      </div>

      {loading && connections.length === 0 ? (
        <p className="muted">Loading connections...</p>
      ) : (
        <div className="settings-grid" style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          {PROVIDERS.map((p) => {
            const connection = getConnection(p.id);
            const isConnected = connection?.isActive ?? false;

            return (
              <div key={p.id} className="card" style={{ padding: "30px", border: "1px solid #333", width: "100%" }}>
                <h3 style={{ margin: "0 0 10px 0", fontSize: "1.2rem" }}>{p.label}</h3>
                <p className="muted" style={{ margin: "0 0 20px 0", fontSize: "0.95rem" }}>{p.description}</p>

                <p style={{ margin: "0 0 15px 0" }}>
                  <strong>Status: </strong>
                  <span style={{ color: isConnected ? "#4CAF50" : "#aaa", fontWeight: "bold" }}>
                      {isConnected ? "Connected" : "Not connected"}
                  </span>
                </p>

                {connection?.lastSyncAt && (
                  <p className="muted" style={{ fontSize: "0.9rem", marginBottom: "20px" }}>
                    Last sync: {formatTime(connection.lastSyncAt)}
                  </p>
                )}

                <div style={{ marginBottom: "1.5rem" }}>
                  <label className="label" htmlFor={`${p.id}-token`} style={{ display: "block", marginBottom: "8px" }}>
                    Access token
                  </label>
                  <input
                    id={`${p.id}-token`}
                    type="password"
                    className="input"
                    placeholder="Paste token here"
                    value={tokens[p.id]}
                    onChange={(e) => handleTokenChange(p.id, e.target.value)}
                    style={{ width: "100%", padding: "12px" }}
                  />
                </div>

                <div style={{ display: "flex", gap: "12px" }}>
                  <button
                    className="btn"
                    onClick={() => handleConnect(p.id)}
                    disabled={savingProvider === p.id}
                    style={{ padding: "10px 20px" }}
                  >
                    {savingProvider === p.id ? "Saving..." : isConnected ? "Update Token" : "Connect"}
                  </button>

                  {isConnected && (
                    <>
                      <button
                        className="btn btn-inline btn-danger"
                        onClick={() => handleDisconnect(p.id)}
                        disabled={disconnectingProvider === p.id}
                        style={{ padding: "10px 20px" }}
                      >
                        {disconnectingProvider === p.id ? "Disconnecting..." : "Disconnect"}
                      </button>

                      <button
                        className="btn btn-inline"
                        style={{ borderColor: "#7aa2ff", color: "#7aa2ff", padding: "10px 20px" }}
                        onClick={() => handleSync(p.id)}
                        disabled={syncingProvider === p.id}
                      >
                        {syncingProvider === p.id ? "Syncing..." : "Sync now"}
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default SettingsPage;