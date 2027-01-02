import type { Metadata } from "next";
import Link from "next/link";
import { Heart, LogOut } from "lucide-react";

import { GuestUpgrade } from "@/components/auth/GuestUpgrade";
import { PageHeader } from "@/components/layout/PageHeader";
import { ProfileForm } from "@/components/profile/ProfileForm";
import { WaTestCard } from "@/components/profile/WaTestCard";
import { NotificationsCard } from "@/components/push/NotificationsCard";
import { SaleroSelector, ThemeSelector } from "@/components/profile/PreferencesPanel";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { APP_CREDITS } from "@/config/app";
import { requireOnboardedProfile } from "@/server/auth";
import { signOut } from "@/server/auth-actions";
import { getWaTest } from "@/server/contacts";
import { WishlistForm } from "@/components/profile/WishlistForm";
import { getMyWishlist } from "@/modules/gift-pot/data";
import { getNotificationPrefs } from "@/server/push";
import { sayLine } from "@/server/voice";

export const metadata: Metadata = { title: "Perfil" };

export default async function ProfilePage({ searchParams }: PageProps<"/perfil">) {
  const { user, profile } = await requireOnboardedProfile();
  const params = await searchParams;
  const [savedLine, guestLine, sentLine, errorLine, prefs, waTest, wishlist] = await Promise.all([
    sayLine("profileSaved"),
    sayLine("guestUpgrade"),
    sayLine("magicLinkSent"),
    sayLine("loginError"),
    getNotificationPrefs(),
    getWaTest(),
    getMyWishlist(),
  ]);

  return (
    <>
      <PageHeader title="Perfil" tacho={await sayLine("tipProfile")} />
      <div className="grid max-w-2xl gap-4">
        {typeof params.error === "string" ? (
          <p
            role="alert"
            className="rounded-2xl border border-destructive/40 bg-card px-4 py-3 text-sm font-medium text-destructive"
          >
            {errorLine}
          </p>
        ) : null}

        {user.isAnonymous ? (
          <Card className="border-primary/40">
            <CardHeader>
              <CardTitle>Crea tu cuenta</CardTitle>
              <CardDescription>{guestLine}</CardDescription>
            </CardHeader>
            <CardContent>
              <GuestUpgrade sentLine={sentLine} />
            </CardContent>
          </Card>
        ) : null}

        <Card>
          <CardHeader>
            <CardTitle>Tus datos</CardTitle>
            {user.email ? <CardDescription>{user.email}</CardDescription> : null}
          </CardHeader>
          <CardContent>
            <ProfileForm
              mode="edit"
              savedLine={savedLine}
              defaults={{
                displayName: profile.display_name,
                phone: profile.phone,
                avatarUrl: profile.avatar_url,
              }}
            />
          </CardContent>
        </Card>

        <Card id="avisos" className="scroll-mt-24">
          <CardHeader>
            <CardTitle>Avisos</CardTitle>
            <CardDescription>
              Te avisamos si alguien se cae, si cambia el sitio o la hora y antes de cada plan.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <NotificationsCard prefs={prefs} />
          </CardContent>
        </Card>

        {user.isAnonymous ? null : (
          <Card>
            <CardHeader>
              <CardTitle>Para tu cumple</CardTitle>
              <CardDescription>
                Si tu gente monta un bote para tu regalo, verán esta lista. Tú no verás el bote. 🤫
              </CardDescription>
            </CardHeader>
            <CardContent>
              <WishlistForm initial={wishlist} />
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Apariencia</CardTitle>
            <CardDescription>Claro, oscuro o lo que diga tu dispositivo.</CardDescription>
          </CardHeader>
          <CardContent>
            <ThemeSelector />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Nivel de salero</CardTitle>
            <CardDescription>
              Arte: andaluz a tope. Normal: cercano, pero más neutro. Los botones son iguales en los
              dos.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <SaleroSelector />
          </CardContent>
        </Card>

        <Card id="pruebas" className="scroll-mt-24">
          <CardHeader>
            <CardTitle>Modo pruebas de WhatsApp</CardTitle>
            <CardDescription>
              Para probar Tacho sin mandar mensajes a nadie por error.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <WaTestCard defaults={waTest} myPhone={profile.phone} />
          </CardContent>
        </Card>

        <Button asChild variant="outline" size="lg" className="w-full">
          <Link href="/resumen">🎉 Mi resumen del año</Link>
        </Button>
        {user.isAnonymous ? null : (
          <Button asChild variant="outline" size="lg" className="w-full">
            <Link href="/puntos">⚖️ Family points</Link>
          </Button>
        )}

        <form action={signOut}>
          <Button type="submit" variant="outline" size="lg" className="w-full">
            <LogOut aria-hidden />
            Cerrar sesión
          </Button>
        </form>

        <p className="flex items-center justify-center gap-1.5 py-6 text-sm text-muted-foreground">
          Hecho con cariño por {APP_CREDITS.madeBy}
          <Heart className="size-4 fill-primary text-primary" aria-label="cariño" />
          <span aria-hidden>·</span>
          <Link href="/privacidad" className="underline underline-offset-2">
            Privacidad
          </Link>
        </p>
      </div>
    </>
  );
}
