/** Bloque único por landing de captación (3 pilares diferenciadores). */
export function CaptureDifferentiator({
  headline,
  pillars,
}: {
  headline: string;
  pillars: { title: string; text: string }[];
}) {
  if (!pillars.length) return null;
  return (
    <section className="ds ds-dark border-y border-white/10 py-14">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
        <h2 className="font-heading text-title font-light text-white [text-wrap:balance]">{headline}</h2>
        <div className="mt-10 grid gap-8 md:grid-cols-3">
          {pillars.map((p) => (
            <div key={p.title} className="rounded-tile border border-white/10 bg-white/[0.03] p-6">
              <h3 className="font-heading text-lg font-medium text-lime-300">{p.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-white/70">{p.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}