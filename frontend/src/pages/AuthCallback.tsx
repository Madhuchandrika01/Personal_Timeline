import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthContext } from "../context/AuthContext";

const AuthCallback: React.FC = () => {
  const navigate = useNavigate();
  const { setToken, user } = useAuthContext();

  useEffect(() => {
    const hash = window.location.hash; // "#token=..."
    const params = new URLSearchParams(hash.replace(/^#/, ""));
    const token = params.get("token");

    console.log("AuthCallback received token:", token); 

    if (token) {
      setToken(token);
      
      setTimeout(() => {
        navigate("/dashboard", { replace: true });
      }, 100);
      
    } else if (!user) {

        navigate("/login", { replace: true });
    }
  }, [navigate, setToken, user]);

  return <p>Signing you in...</p>;
};

export default AuthCallback;