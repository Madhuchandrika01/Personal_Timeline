import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import AppLayout from "./components/layout/AppLayout";
import ProtectedRoute from "./components/auth/ProtectedRoute";

import Login from "./pages/Login";
import AuthCallback from "./pages/AuthCallback";
import DashboardPage from "./pages/DashboardPage";
import TimelinePage from "./pages/TimelinePage";
import CategoriesPage from "./pages/CategoriesPage";
import SearchPage from "./pages/SearchPage";
import SettingsPage from "./pages/SettingsPage";
import ProfilePage from "./pages/ProfilePage";


const App: React.FC = () => {
  return (
    <Routes>
      {/* ---------- Public ---------- */}
      <Route path="/login" element={<Login />} />
      <Route path="/auth/callback" element={<AuthCallback />} />

      {/* ---------- Protected shell (nav + outlet) ---------- */}
      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/timeline" element={<TimelinePage />} />
        <Route path="/categories" element={<CategoriesPage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/profile" element={<ProfilePage />} />
      </Route>

      {/* ---------- Defaults / Fallbacks ---------- */}
      {/* Land on Timeline by default (Plan-A primary flow) */}
      <Route path="/" element={<Navigate to="/timeline" replace />} />

      <Route
        path="*"
        element={
          <div className="container">
            <div className="card">
              <h2>Page not found</h2>
              <p className="muted">The page you’re looking for doesn’t exist.</p>
              <a className="btn btn-inline" href="/timeline">Go to Timeline</a>
            </div>
          </div>
        }
      />
    </Routes>
  );
};

export default App;
