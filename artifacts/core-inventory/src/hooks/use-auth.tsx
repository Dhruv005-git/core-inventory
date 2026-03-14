import { createContext, useContext, ReactNode, useState, useEffect } from "react";
import { useLocation } from "wouter";
import { User, useGetMe, login, signup, LoginRequest, SignupRequest, AuthResponse } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  loginUser: (data: LoginRequest) => Promise<void>;
  signupUser: (data: SignupRequest) => Promise<void>;
  logoutUser: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(localStorage.getItem("coreinventory_token"));

  const { data: user, isLoading, error } = useGetMe({
    query: {
      enabled: !!token,
      retry: false,
    }
  });

  useEffect(() => {
    if (error) {
      handleLogout();
    }
  }, [error]);

  const handleAuthSuccess = (res: AuthResponse) => {
    localStorage.setItem("coreinventory_token", res.token);
    setToken(res.token);
    queryClient.setQueryData(["/api/auth/me"], res.user);
    setLocation("/dashboard");
  };

  const loginUser = async (data: LoginRequest) => {
    const res = await login(data);
    handleAuthSuccess(res);
  };

  const signupUser = async (data: SignupRequest) => {
    const res = await signup(data);
    handleAuthSuccess(res);
  };

  const handleLogout = () => {
    localStorage.removeItem("coreinventory_token");
    setToken(null);
    queryClient.clear();
    setLocation("/login");
  };

  return (
    <AuthContext.Provider
      value={{
        user: user || null,
        isLoading,
        loginUser,
        signupUser,
        logoutUser: handleLogout,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
