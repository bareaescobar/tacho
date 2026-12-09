"use client";

import { CalendarDays, List } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { Segmented } from "@/components/ui/segmented";
import type { PlansView } from "@/lib/plans/groups";
import { PLANS_VIEW_COOKIE, PREFERENCE_COOKIE_MAX_AGE } from "@/lib/preferences/cookies";

/** Lista | Calendario. La elección se guarda en el dispositivo. */
export function PlansViewToggle({ value }: { value: PlansView }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  return (
    <Segmented
      label="Ver planes como"
      value={value}
      className="md:max-w-xs"
      options={[
        { value: "lista", label: "Lista", icon: <List className="size-4" aria-hidden /> },
        {
          value: "calendario",
          label: "Calendario",
          icon: <CalendarDays className="size-4" aria-hidden />,
        },
      ]}
      onChange={(view) => {
        document.cookie = `${PLANS_VIEW_COOKIE}=${view}; path=/; max-age=${PREFERENCE_COOKIE_MAX_AGE}; samesite=lax`;
        startTransition(() => router.replace(`/?vista=${view}`, { scroll: false }));
      }}
    />
  );
}
