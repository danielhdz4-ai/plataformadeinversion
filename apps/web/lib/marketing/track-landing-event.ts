export type LandingEventName =
  | "landing_cta_click"
  | "signup_started"
  | "signup_completed"
  | "first_listing_viewed"
  | "upgrade_clicked";

export function trackLandingEvent(name: LandingEventName | string, props?: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  void fetch("/api/events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, path: window.location.pathname, props: props ?? {} }),
    keepalive: true,
  }).catch(() => {});
}