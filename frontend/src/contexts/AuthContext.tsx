import React, { createContext, useContext, useEffect, useState } from "react";
import { api } from "@/lib/api";

export interface User {
  id: string;
  email: string;
  name: string;
  role: string;
}

interface AuthContextType {
  user: User | null;
  profile: { id: string; name: string; avatar_url: string | null; user_id: string } | null;
  isAdmin: boolean;
  loading: boolean;
  signUp: (email: string, password: string, name: string) => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  adminSignIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  googleSignIn: (token: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<AuthContextType["profile"]>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  // We load User from LocalStorage on mount for persistence
  useEffect(() => {
    const token = localStorage.getItem("token");
    const storedUser = localStorage.getItem("user");
    if (token && storedUser) {
      const u = JSON.parse(storedUser);
      setUser(u);
      setIsAdmin(u.role === "admin");
      setProfile({
        id: u.id || u._id,
        user_id: u.id || u._id,
        name: u.name,
        avatar_url: u.avatar_url || null
      });
    }
    setLoading(false);
  }, []);

  const signUp = async (email: string, password: string, name: string) => {
    try {
      const data = await api.post("/auth/signup", { email, password, name });
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      setUser(data.user);
      setIsAdmin(data.user.role === "admin");
      setProfile({ id: data.user.id || data.user._id, user_id: data.user.id || data.user._id, name: data.user.name, avatar_url: data.user.avatar_url || null });
      return { error: null };
    } catch (err: any) {
      return { error: new Error(err.message) };
    }
  };

  const adminSignIn = async (email: string, password: string) => {
    try {
      const data = await api.post("/auth/admin-login", { email, password });
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      setUser(data.user);
      setIsAdmin(true);
      setProfile({ id: data.user.id || data.user._id, user_id: data.user.id || data.user._id, name: data.user.name, avatar_url: data.user.avatar_url || null });
      return { error: null };
    } catch (err: any) {
      return { error: new Error(err.message) };
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const data = await api.post("/auth/login", { email, password });
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      setUser(data.user);
      setIsAdmin(data.user.role === "admin");
      setProfile({ id: data.user.id || data.user._id, user_id: data.user.id || data.user._id, name: data.user.name, avatar_url: data.user.avatar_url || null });
      return { error: null };
    } catch (err: any) {
      return { error: new Error(err.message) };
    }
  };

  const googleSignIn = async (token: string) => {
    try {
      const data = await api.post("/auth/google-login", { token });
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      setUser(data.user);
      setIsAdmin(data.user.role === "admin");
      setProfile({ id: data.user.id || data.user._id, user_id: data.user.id || data.user._id, name: data.user.name, avatar_url: data.user.avatar_url || null });
      return { error: null };
    } catch (err: any) {
      return { error: new Error(err.message) };
    }
  };

  const signOut = async () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setProfile(null);
    setIsAdmin(false);
  };

  return (
    <AuthContext.Provider value={{ user, profile, isAdmin, loading, signUp, signIn, adminSignIn, googleSignIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};
