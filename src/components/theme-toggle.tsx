"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export function ThemeToggle() {
  const [light, setLight] = React.useState(false);

  React.useEffect(() => {
    setLight(!document.documentElement.classList.contains("dark"));
  }, []);

  const toggle = () => {
    const root = document.documentElement;
    const nextLight = !light;
    root.classList.toggle("light", nextLight);
    root.classList.toggle("dark", !nextLight);
    try {
      localStorage.setItem("aether-theme", nextLight ? "light" : "dark");
    } catch {
      /* ignore */
    }
    setLight(nextLight);
  };

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          onClick={toggle}
          className="rounded-md p-1.5 text-muted-foreground transition hover:bg-white/[0.06] hover:text-foreground"
          aria-label="Toggle theme"
        >
          {light ? <Moon className="size-3.5" /> : <Sun className="size-3.5" />}
        </button>
      </TooltipTrigger>
      <TooltipContent>Toggle theme</TooltipContent>
    </Tooltip>
  );
}
