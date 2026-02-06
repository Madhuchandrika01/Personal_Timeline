import React from "react";
import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuthContext } from "../../context/AuthContext.tsx";

interface Props {
  children: ReactNode;
}

const ProtectedRoute: React.FC<Props> = ({ children }) => {
  const { user, isLoading } = useAuthContext();

  console.log("ProtectedRoute user:", user);
  console.log("ProtectedRoute isLoading:", isLoading);

  if (isLoading) {
    return <p style={{ padding: "2rem" }}>Loading authentication...</p>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
