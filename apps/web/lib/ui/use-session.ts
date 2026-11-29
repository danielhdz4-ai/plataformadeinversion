"use client";

import { useEffect, useState } from "react";
import { isAdminEmail } from "@/lib/admin";
import { createClient } from "@/lib/supabase/client";

export type SessionState = { loading: boolean; email: string | null; isAdmin: boolean };

function toState(user: { email?: string | null; app_metadata?: Record<string, unknown> } | null): SessionState {
  const email = user?.email ?? null;
  return {
    loading: false,
    email,
    isAdmin: user?.app_metadata?.role === "admin" || isAdminEmail(email),
  };
}

/** Estado de sesión en cliente. Sin Supabase configurado devuelve «sin sesión». */
export function useSession(): SessionState {
  const [state, setState] = useState<SessionState>({ loading: true, email: null, isAdmin: false });
  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
      setState({ loading: false, email: null, isAdmin: false });
      return;
    }
    const supabase = createClient();
    let alive = true;
    supabase.auth
      .getUser()
      .then(({ data }) => alive && setState(toState(data.user)))
      .catch(() => alive && setState({ loading: false, email: null, isAdmin: false }));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setState(toState(session?.user ?? null));
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);
  return state;
}
