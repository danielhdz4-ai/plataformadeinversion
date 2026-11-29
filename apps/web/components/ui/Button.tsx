import Link from "next/link";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/ui/cn";
import { IconChevronRight } from "./icons";

export type ButtonVariant = "primary" | "secondary" | "ghost";

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-btn font-body text-sm font-medium tracking-[0.01em] transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50";

const SIZES = {
  md: "h-11 px-5",
  lg: "h-13 px-7 text-base",
  sm: "h-9 px-4 text-[13px]",
} as const;

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-lime-300 text-lime-ink hover:bg-lime-400",
  secondary:
    "border border-[var(--ds-fg)]/40 bg-transparent text-[var(--ds-fg)] hover:border-[var(--ds-fg)] hover:bg-[var(--ds-fg)]/5",
  ghost: "bg-transparent text-[var(--ds-fg)] hover:bg-[var(--ds-fg)]/8",
};

type CommonProps = {
  variant?: ButtonVariant;
  size?: keyof typeof SIZES;
  /** Flecha `›` final. Por defecto activa en `primary`. */
  arrow?: boolean;
  children: ReactNode;
  className?: string;
};

type ButtonAsButton = CommonProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof CommonProps> & { href?: undefined };
type ButtonAsLink = CommonProps &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof CommonProps | "href"> & { href: string };

export type ButtonProps = ButtonAsButton | ButtonAsLink;

export function Button(props: ButtonProps) {
  const { variant = "primary", size = "md", arrow, children, className, ...rest } = props;
  const showArrow = arrow ?? variant === "primary";
  const classes = cn(BASE, SIZES[size], VARIANTS[variant], className);
  const content = (
    <>
      <span>{children}</span>
      {showArrow ? <IconChevronRight size={16} /> : null}
    </>
  );

  if ("href" in rest && rest.href !== undefined) {
    const { href, ...anchor } = rest as Omit<ButtonAsLink, keyof CommonProps>;
    return (
      <Link href={href} className={classes} {...anchor}>
        {content}
      </Link>
    );
  }
  const { type = "button", ...button } = rest as Omit<ButtonAsButton, keyof CommonProps>;
  return (
    <button type={type} className={classes} {...button}>
      {content}
    </button>
  );
}
