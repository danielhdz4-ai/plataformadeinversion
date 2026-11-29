"use client";

import { useEffect, useState } from "react";
import { isAdminEmail } from "@/lib/admin";
import { profileFromUser, type Profile } from "@/lib/profile";
import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";

export type SessionState = {
  loading: boolean;
  email: string | null;
  isAdmin: boolean;
  user: User | null;
  profile: Profile | null;
};

const EMPTY: SessionState = { loading: false, email: null, isAdmin: false, user: null, profile: null };

function toState(user: User | null): SessionState {
  const email = user?.email ?? null;
  return {
    loading: false,
    email,
    isAdmin: user?.app_metadata?.role === "admin" || isAdminEmail(email),
    user,
    profile: user ? profileFromUser(user) : null,
  };
}

/** Estado de sesión en cliente. Sin Supabase configurado devuelve «sin sesión». */
export function useSession(): SessionState {
  const [state, setState] = useState<SessionState>({ ...EMPTY, loading: true });
  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
      setState(EMPTY);
      return;
    }
    const supabase = createClient();
    let alive = true;
    supabase.auth
      .getUser()
      .then(({ data }) => alive && setState(toState(data.user)))
      .catch(() => alive && setState(EMPTY));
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
