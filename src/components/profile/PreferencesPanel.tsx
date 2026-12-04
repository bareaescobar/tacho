"use client";

import { Flame, Monitor, Moon, Smile, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore, useTransition } from "react";

import { useSaleroLevel } from "@/components/tacho/VoiceProvider";
import { Segmented } from "@/components/ui/segmented";
import { type SaleroLevel } from "@/lib/voice/pick";
import { setSaleroLevel } from "@/server/preferences";

type ThemeChoice = "light" | "dark" | "system";

const subscribe = () => () => {};
/** `true` solo en el cliente, para no pintar el tema antes de conocerlo. */
function useIsClient() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}

export function ThemeSelector() {
  const { theme, setTheme } = useTheme();
  const isClient = useIsClient();

  return (
    <Segmented<ThemeChoice>
      label="Tema"
      value={isClient ? (theme as ThemeChoice) : undefined}
      onChange={setTheme}
      options={[
        { value: "light", label: "Claro", icon: <Sun className="size-4" aria-hidden /> },
        { value: "dark", label: "Oscuro", icon: <Moon className="size-4" aria-hidden /> },
        { value: "system", label: "Sistema", icon: <Monitor className="size-4" aria-hidden /> },
      ]}
    />
  );
}

export function SaleroSelector() {
  const level = useSaleroLevel();
  const [pending, startTransition] = useTransition();

  return (
    <Segmented<SaleroLevel>
      label="Nivel de salero"
      value={level}
      disabled={pending}
      onChange={(next) => startTransition(() => setSaleroLevel(next))}
      options={[
        { value: "arte", label: "Arte", icon: <Flame className="size-4" aria-hidden /> },
        { value: "normal", label: "Normal", icon: <Smile className="size-4" aria-hidden /> },
      ]}
    />
  );
}
