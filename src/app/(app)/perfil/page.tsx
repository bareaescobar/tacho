import type { Metadata } from "next";
import { Heart } from "lucide-react";

import { PageHeader } from "@/components/layout/PageHeader";
import { SaleroSelector, ThemeSelector } from "@/components/profile/PreferencesPanel";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { APP_CREDITS } from "@/config/app";

export const metadata: Metadata = { title: "Perfil" };

export default function ProfilePage() {
  return (
    <>
      <PageHeader title="Perfil" />
      <div className="grid max-w-2xl gap-4">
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

        <p className="flex items-center justify-center gap-1.5 py-6 text-sm text-muted-foreground">
          Hecho con cariño por {APP_CREDITS.madeBy}
          <Heart className="size-4 fill-primary text-primary" aria-label="cariño" />
        </p>
      </div>
    </>
  );
}
