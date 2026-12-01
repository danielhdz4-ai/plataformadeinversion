import { Prose } from "@/components/marketing/Prose";
import type { Guide } from "@/lib/marketing/guides";

export function BlogArticleBody({ guide }: { guide: Guide }) {
  return (
    <>
      {guide.coverImage ? (
        <div className="mx-auto max-w-6xl px-4 pt-6 md:px-6">
          <div className="overflow-hidden rounded-2xl border border-[var(--ds-line-strong)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={guide.coverImage}
              alt=""
              className="max-h-[min(420px,50vh)] w-full object-cover"
              loading="eager"
            />
          </div>
        </div>
      ) : null}
      <Prose>
        {guide.sections.map((s) => (
          <section key={s.h}>
            <h2>{s.h}</h2>
            {s.p?.map((t) => (
              <p key={t.slice(0, 48)}>{t}</p>
            ))}
            {s.ul ? (
              <ul>
                {s.ul.map((t) => (
                  <li key={t.slice(0, 48)}>{t}</li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}
        {guide.faq && guide.faq.length > 0 ? (
          <section aria-labelledby="blog-faq-heading">
            <h2 id="blog-faq-heading">Preguntas frecuentes</h2>
            <dl className="space-y-4">
              {guide.faq.map((item) => (
                <div key={item.q}>
                  <dt className="font-semibold text-[var(--ds-ink)]">{item.q}</dt>
                  <dd className="mt-1 text-[var(--ds-mute)]">{item.a}</dd>
                </div>
              ))}
            </dl>
          </section>
        ) : null}
        <p>
          <strong>Aviso:</strong> contenido informativo. No constituye asesoramiento financiero, fiscal ni jurídico.
        </p>
      </Prose>
    </>
  );
}