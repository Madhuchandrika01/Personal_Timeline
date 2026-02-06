import React from "react";

const Login: React.FC = () => {
  const handleGoogleLogin = () => {
    window.location.href = "http://localhost:5275/auth/google/login";
  };

  return (
    <div style={{ display: "flex", height: "100vh", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: "1rem" }}>
      <h1>Personal Timeline</h1>
      <p>Sign in to view and manage your timeline.</p>
      <button onClick={handleGoogleLogin} style={{ padding: "0.5rem 1rem", fontSize: "1rem", cursor: "pointer" }}>
        Continue with Google
      </button>
    </div>
  );
};

export default Login;
