import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { LoginForm } from "@/components/auth/LoginForm";
import { Tacho } from "@/components/tacho/Tacho";
import { APP_NAME } from "@/config/app";
import { safeNextPath } from "@/lib/auth/redirect";
import { getSession } from "@/server/auth";
import { sayLine } from "@/server/voice";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage({ searchParams }: PageProps<"/entrar">) {
  const params = await searchParams;
  const next = safeNextPath(typeof params.next === "string" ? params.next : null);
  const hasError = typeof params.error === "string";

  const { user } = await getSession();
  if (user && !user.isAnonymous) redirect(next);

  const [intro, sent, errorLine] = await Promise.all([
    sayLine("loginIntro"),
    sayLine("magicLinkSent"),
    sayLine("loginError"),
  ]);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-tiles px-6 pt-safe pb-safe">
      <div className="flex w-full max-w-sm flex-col items-center gap-6 py-10 text-center">
        <Tacho pose="saluda" size="lg" priority />
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-extrabold tracking-tight text-primary">
            Entra en {APP_NAME}
          </h1>
          <p className="text-base text-balance text-muted-foreground">{intro}</p>
        </div>

        {hasError ? (
          <p
            role="alert"
            className="w-full rounded-2xl border border-destructive/40 bg-card px-4 py-3 text-sm font-medium text-destructive"
          >
            {errorLine}
          </p>
        ) : null}

        <div className="w-full rounded-3xl border bg-card/90 p-5 shadow-sm backdrop-blur">
          <LoginForm next={next} sentLine={sent} />
        </div>
        <p className="text-xs text-balance text-muted-foreground">
          Sin contraseñas: te mandamos un enlace y listo. ·{" "}
          <Link href="/privacidad" className="underline underline-offset-2">
            Privacidad
          </Link>
        </p>
      </div>
    </main>
  );
}
