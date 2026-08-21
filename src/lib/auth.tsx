import { useEffect, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { useRouter } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { getApiSession, onApiSessionChange, setApiSession, type ApiSession } from "@/lib/api-auth";

export type AppRole = "admin" | "counselor" | "viewer";

export function useSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [apiSession, setApiSessionState] = useState<ApiSession | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setLoading(false);
    });
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    setApiSessionState(getApiSession());
    const off = onApiSessionChange(setApiSessionState);
    return () => {
      sub.subscription.unsubscribe();
      off();
    };
  }, []);

  return {
    session,
    apiSession,
    authed: Boolean(session) || Boolean(apiSession),
    user: session?.user ?? null,
    loading,
  };
}


export function useProfile(user: User | null) {
  const [profile, setProfile] = useState<{
    full_name: string;
    username: string | null;
    school_name: string;
  } | null>(null);

  useEffect(() => {
    if (!user) {
      setProfile(null);
      return;
    }
    let active = true;
    supabase
      .from("profiles")
      .select("full_name, username, school_name")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (active) setProfile(data ?? null);
      });
    return () => {
      active = false;
    };
  }, [user]);

  return profile;
}

export function useSignOut() {
  const router = useRouter();
  return async function signOut() {
    setApiSession(null);
    await supabase.auth.signOut();

    await router.navigate({ to: "/auth", replace: true });
  };
}

/** Sanitize a post-auth redirect target: same-origin relative paths only. */
export function safeRedirect(value: unknown): string {
  if (typeof value !== "string") return "/dashboard";
  if (!value.startsWith("/") || value.startsWith("//")) return "/dashboard";
  return value;
}
