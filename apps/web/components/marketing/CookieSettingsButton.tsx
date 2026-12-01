"use client";

import { Button } from "@/components/ui/Button";

export function CookieSettingsButton() {
  return (
    <Button
      variant="secondary"
      onClick={() => window.dispatchEvent(new CustomEvent("ri:open-cookie-settings"))}
    >
      Configurar cookies
    </Button>
  );
}
