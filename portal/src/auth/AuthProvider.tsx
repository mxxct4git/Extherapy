import { supabase } from "@/lib/supabase";
import type { Session } from "@supabase/supabase-js";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export interface AdminProfile {
  user_id: string;
  username: string;
  display_name: string;
  is_active: boolean;
}

interface AuthContextValue {
  session: Session | null;
  profile: AdminProfile | null;
  loading: boolean;
  isAdmin: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function getAdminProfile(userId: string) {
  const { data, error } = await supabase
    .from("admin_profiles")
    .select("user_id, username, display_name, is_active")
    .eq("user_id", userId)
    .eq("is_active", true)
    .single();

  if (error || !data) return null;
  return data as AdminProfile;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<AdminProfile | null | undefined>(undefined);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    let active = true;

    const syncSession = async (nextSession: Session | null) => {
      if (!active) return;
      setSession(nextSession);

      if (!nextSession || nextSession.user.app_metadata.role !== "site_admin") {
        setProfile(null);
        setInitialized(true);
        return;
      }

      setProfile(undefined);
      const nextProfile = await getAdminProfile(nextSession.user.id);
      if (!active) return;
      setProfile(nextProfile);
      setInitialized(true);
    };

    void supabase.auth.getSession().then(({ data }) => syncSession(data.session));

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      void syncSession(nextSession);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (error || !data.session) throw new Error("INVALID_CREDENTIALS");

    if (data.user.app_metadata.role !== "site_admin") {
      await supabase.auth.signOut();
      throw new Error("ADMIN_ACCESS_REQUIRED");
    }

    const nextProfile = await getAdminProfile(data.user.id);
    if (!nextProfile) {
      await supabase.auth.signOut();
      throw new Error("ADMIN_ACCESS_REQUIRED");
    }

    setSession(data.session);
    setProfile(nextProfile);
    setInitialized(true);
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
  }, []);

  const value = useMemo<AuthContextValue>(() => ({
    session,
    profile: profile ?? null,
    loading: !initialized || profile === undefined,
    isAdmin: Boolean(session && profile?.is_active && session.user.app_metadata.role === "site_admin"),
    signIn,
    signOut,
  }), [initialized, profile, session, signIn, signOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
