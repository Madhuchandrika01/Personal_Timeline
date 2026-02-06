import React, { createContext, useContext, useEffect, useState } from "react";
import { jwtDecode } from "jwt-decode";


type JwtPayload = {
  sub: string;
  email?: string;
  name?: string;
  picture?: string;
  exp?: number;
  
  [key: string]: any;
};

type AuthUser = {
  id: number;
  email?: string;
  name?: string;
  picture?: string;
};

type AuthContextType = {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setToken: (token: string | null) => void;
  logout: () => void;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [token, setTokenState] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const savedToken = localStorage.getItem("auth_token");
    if (savedToken) {
      processToken(savedToken);
    } else {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isLoading && (user || !token)) {
      setIsLoading(false);
    }
  }, [user, token, isLoading]);

  const processToken = (newToken: string) => {
    try {
      localStorage.setItem("auth_token", newToken);
      const decoded = jwtDecode<JwtPayload>(newToken);

      
      const id = decoded.sub ? parseInt(decoded.sub, 10) : NaN;
      const email =
        decoded.email ||
        decoded["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress"] ||
        "";
      const name =
        decoded.name ||
        decoded["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name"] ||
        "";
      const picture = decoded.picture;

      console.log("Decoded JWT:", decoded); 

      if (isNaN(id)) throw new Error("Invalid token sub");
      setTokenState(newToken);
      setUser({
        id: id,
        email: email,
        name: name,
        picture: picture,
      });
    } catch (error) {
      console.error("Error in processToken:", error); 
      logout();
    }
  };

  const logout = () => {
    localStorage.removeItem("auth_token");
    setTokenState(null);
    setUser(null);
    setIsLoading(false);
    window.location.href = "/login";
  };

  const setToken = (newToken: string | null) => {
    if (newToken) {
      setIsLoading(true);
      processToken(newToken);
    } else {
      logout();
    }
  };

  const isAuthenticated = !!user;

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated,
        isLoading,
        setToken,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuthContext = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuthContext must be used within AuthProvider");
  return ctx;
};
