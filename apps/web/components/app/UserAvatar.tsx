import { initialsOf } from "@/lib/profile";

/** Foto de cuenta o iniciales sobre fondo lima pálido. */
export function UserAvatar({
  name,
  email,
  url,
  size = 32,
  className = "",
}: {
  name?: string | null;
  email?: string | null;
  url?: string | null;
  size?: number;
  className?: string;
}) {
  const style = { width: size, height: size, fontSize: Math.max(10, Math.round(size * 0.38)) };
  if (url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={url}
        alt=""
        style={style}
        className={`shrink-0 rounded-full border border-line object-cover ${className}`}
      />
    );
  }
  return (
    <span
      aria-hidden
      style={style}
      className={`inline-grid shrink-0 place-items-center rounded-full bg-lime font-heading font-medium text-lime-ink ${className}`}
    >
      {initialsOf(name ?? "", email ?? null)}
    </span>
  );
}
