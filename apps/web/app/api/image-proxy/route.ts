import { NextRequest, NextResponse } from "next/server";

/** Hosts exactos (sin comodines tipo *.cloudfront.net). */
const ALLOWED_HOSTS = new Set([
  "pisos.com",
  "www.pisos.com",
  "kelify.com",
  "www.kelify.com",
  "static.pisos.com",
  "images.pisos.com",
  "img.pisos.com",
  "hipoges.azureedge.net",
  "hipoges.com",
  "www.hipoges.com",
  "cdnsolvproep.solvia.es",
  "solvia.es",
  "www.solvia.es",
  "static.fotocasa.es",
  "frtassets.fotocasa.es",
  "fotocasa.es",
  "www.fotocasa.es",
  "assets.gw.habitaclia.com",
  "habitaclia.com",
  "www.habitaclia.com",
  "altamirainmuebles.com",
  "www.altamirainmuebles.com",
  "servihabitat.com",
  "www.servihabitat.com",
  "idealista.com",
  "idealista.es",
  "www.idealista.com",
  "www.idealista.es",
  "images.idealista.com",
  "img3.idealista.com",
  "img4.idealista.com",
  "fotos.imghs.net",
  "imghs.net",
  "cdn.hipoges.com",
  "cloudfront.net",
]);

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

function isBlockedHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (h === "localhost" || h.endsWith(".localhost")) return true;
  if (h === "127.0.0.1" || h.startsWith("127.")) return true;
  if (h === "169.254.169.254" || h.startsWith("169.254.")) return true;
  if (h === "::1" || h === "0.0.0.0") return true;
  if (/^(10|172\.(1[6-9]|2\d|3[01])|192\.168)\./.test(h)) return true;
  return false;
}

const ALLOWED_HOST_SUFFIXES = [".cloudfront.net", ".imghs.net"];

function allowed(u: URL) {
  if (u.protocol !== "https:" && u.protocol !== "http:") return false;
  if (isBlockedHost(u.hostname)) return false;
  const host = u.hostname.toLowerCase();
  if (ALLOWED_HOSTS.has(host)) return true;
  return ALLOWED_HOST_SUFFIXES.some((suf) => host.endsWith(suf));
}

function refererFor(hostname: string): string {
  if (hostname.includes("pisos")) return "https://www.pisos.com/";
  if (hostname.includes("fotocasa")) return "https://www.fotocasa.es/";
  if (hostname.includes("idealista")) return "https://www.idealista.com/";
  if (hostname.includes("habitaclia")) return "https://www.habitaclia.com/";
  if (hostname.includes("kelify")) return "https://www.kelify.com/";
  if (hostname.includes("hipoges")) return "https://www.hipoges.com/";
  if (hostname.includes("solvia")) return "https://www.solvia.es/";
  if (hostname.includes("servihabitat")) return "https://www.servihabitat.com/";
  if (hostname.includes("altamira")) return "https://www.altamirainmuebles.com/";
  if (hostname.includes("imghs")) return "https://www.hipoges.com/";
  return `https://${hostname}/`;
}

async function fetchImage(target: URL, referer: string) {
  return fetch(target.toString(), {
    headers: {
      "User-Agent": UA,
      Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
      Referer: referer,
    },
    redirect: "follow",
    next: { revalidate: 86400 },
  });
}

function normalizeTarget(raw: string): URL | null {
  try {
    let u = new URL(raw.trim());
    if (u.protocol === "http:") {
      u = new URL(u.toString().replace(/^http:/i, "https:"));
    }
    return u;
  } catch {
    return null;
  }
}

export async function HEAD(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("u");
  if (!raw) return new NextResponse(null, { status: 400 });
  const target = normalizeTarget(raw);
  if (!target || !allowed(target)) return new NextResponse(null, { status: 403 });
  return new NextResponse(null, {
    status: 200,
    headers: { "Cache-Control": "public, max-age=86400" },
  });
}

export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("u");
  if (!raw) return new NextResponse("Missing u", { status: 400 });
  const target = normalizeTarget(raw);
  if (!target) return new NextResponse("Bad url", { status: 400 });
  if (!allowed(target)) return new NextResponse("Forbidden host", { status: 403 });

  const referer = refererFor(target.hostname);
  let res = await fetchImage(target, referer);
  if (!res.ok) {
    res = await fetchImage(target, "");
  }
  if (!res.ok) return new NextResponse("Upstream error", { status: 502 });

  const ct = res.headers.get("content-type") ?? "image/jpeg";
  const buf = await res.arrayBuffer();
  if (buf.byteLength < 200) {
    return new NextResponse("Upstream error", { status: 502 });
  }
  return new NextResponse(buf, {
    headers: {
      "Content-Type": ct.split(";")[0]!.trim(),
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
    },
  });
}