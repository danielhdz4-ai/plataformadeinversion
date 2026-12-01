import { latestBlogPosts } from "@/lib/marketing/blog-feed";
import Link from "next/link";

function formatBlogDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" }).toUpperCase();
}

export function LatestArticlesSection() {
  const posts = latestBlogPosts(3);
  return (
    <section className="brasa-rise space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">Radar editorial</p>
          <h2 className="text-lg font-bold tracking-tight text-ink">Últimos artículos</h2>
          <p className="mt-0.5 text-xs text-ink-muted">Guías y análisis del equipo para invertir con criterio.</p>
        </div>
        <Link href="/blog" className="text-xs font-semibold text-lime hover:underline">
          Ver el blog →
        </Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((p) => (
          <Link
            key={p.slug}
            href={p.href}
            className="group overflow-hidden rounded-2xl border border-line bg-surface transition hover:border-lime/40"
          >
            <div className="relative h-36 overflow-hidden bg-deep">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={p.imageUrl}
                alt=""
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                loading="lazy"
              />
              <span className="absolute left-2 top-2 rounded-full bg-void/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-lime">
                {p.categoryLabel}
              </span>
            </div>
            <div className="space-y-2 p-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">
                {formatBlogDate(p.publishedAt)}
              </p>
              <h3 className="line-clamp-2 text-sm font-bold leading-snug text-ink group-hover:text-lime">
                {p.title}
              </h3>
              <p className="line-clamp-2 text-xs leading-relaxed text-ink-muted">{p.excerpt}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}