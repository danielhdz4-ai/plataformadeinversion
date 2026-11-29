"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export type SessionState = { loading: boolean; email: string | null };

/** Estado de sesión en cliente. Sin Supabase configurado devuelve «sin sesión». */
export function useSession(): SessionState {
  const [state, setState] = useState<SessionState>({ loading: true, email: null });
  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
      setState({ loading: false, email: null });
      return;
    }
    const supabase = createClient();
    let alive = true;
    supabase.auth
      .getUser()
      .then(({ data }) => alive && setState({ loading: false, email: data.user?.email ?? null }))
      .catch(() => alive && setState({ loading: false, email: null }));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setState({ loading: false, email: session?.user?.email ?? null });
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);
  return state;
}
