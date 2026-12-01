"use client";

import type { GeocodeHit } from "@/lib/map/geocode-spain";
import { extractPostalFromQuery } from "@/lib/map/geocode-spain";
import { useEffect, useRef, useState } from "react";

export function useSpainGeocodeSuggestions(query: string, debounceMs = 320) {
  const [suggestions, setSuggestions] = useState<GeocodeHit[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const seqRef = useRef(0);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setSuggestions([]);
      setLoading(false);
      setError(null);
      return;
    }

    const onlyDigits = /^\d+$/.test(q);
    if (onlyDigits && q.length < 4) {
      setSuggestions([]);
      setLoading(false);
      setError(null);
      return;
    }

    const fetchSuggestions = async (query: string) => {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(query)}`, {
        signal: AbortSignal.timeout(18_000),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as { results?: GeocodeHit[] };
      return data.results ?? [];
    };

    const t = setTimeout(async () => {
      const seq = ++seqRef.current;
      setLoading(true);
      setError(null);
      try {
        let results = await fetchSuggestions(q);
        if (seq !== seqRef.current) return;
        if (!results?.length && /[^\x00-\x7F]/.test(q)) {
          const ascii = q.normalize("NFD").replace(/\p{M}/gu, "");
          if (ascii !== q) results = (await fetchSuggestions(ascii)) ?? [];
        }
        if (seq !== seqRef.current) return;
        if (!results) {
          setSuggestions([]);
          setError("Búsqueda no disponible");
          return;
        }
        setSuggestions(results);
        if (results.length === 0) setError(null);
      } catch {
        if (seq !== seqRef.current) return;
        setSuggestions([]);
        setError("Tiempo de espera agotado — pulsa Enter para reintentar");
      } finally {
        if (seq === seqRef.current) setLoading(false);
      }
    }, debounceMs);

    return () => clearTimeout(t);
  }, [query, debounceMs]);

  return { suggestions, loading, error, isCompleteCp: Boolean(extractPostalFromQuery(query.trim())) };
}
