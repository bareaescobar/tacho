import type { Metadata } from "next";
import Link from "next/link";

import { APP_CREDITS, APP_NAME } from "@/config/app";

export const metadata: Metadata = { title: "Privacidad" };

/** Política de privacidad (la pide Google para publicar el inicio de sesión). */
export default function PrivacyPage() {
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-5 px-5 py-10 text-foreground">
      <h1 className="text-3xl font-extrabold">Privacidad en {APP_NAME}</h1>
      <p className="text-muted-foreground">Última actualización: 2 de enero de 2027.</p>

      <p>
        {APP_NAME} es una app sin ánimo de lucro para organizar planes con amigos, hecha por{" "}
        {APP_CREDITS.madeBy}. No tiene anuncios, no vende datos y no los comparte con nadie para
        fines comerciales.
      </p>

      <section className="flex flex-col gap-2">
        <h2 className="text-xl font-bold">Qué datos guardamos</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>Tu cuenta:</strong> nombre, correo y foto de perfil. Si entras con Google, solo
            recibimos esos datos básicos (nombre, correo y foto); nunca tus contactos, tu calendario
            ni tus archivos de Google.
          </li>
          <li>
            <strong>Tu teléfono</strong>, si lo añades: solo lo ven quienes organizan los planes a
            los que vas, para avisarte por WhatsApp.
          </li>
          <li>
            <strong>Lo que creas en la app:</strong> planes, respuestas, gastos, fotos, votaciones y
            demás. Lo ven las personas de cada plan o cuadrilla.
          </li>
          <li>
            <strong>Lo privado es privado:</strong> tus valoraciones, tus family points y a quién te
            toca en el amigo invisible solo los ves tú.
          </li>
          <li>
            <strong>Avisos:</strong> si los activas, guardamos la suscripción de tu dispositivo para
            mandarte notificaciones. Puedes desactivarlos en Perfil.
          </li>
        </ul>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-xl font-bold">Dónde se guardan</h2>
        <p>
          Los datos se guardan en Supabase (base de datos y fotos) y la app se sirve desde Vercel.
          Solo usamos cookies necesarias para mantener tu sesión y tus preferencias (tema, etc.),
          sin cookies de publicidad ni de seguimiento.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-xl font-bold">Tus derechos</h2>
        <p>
          Puedes ver y cambiar tus datos en Perfil, salirte de cualquier plan o cuadrilla y borrar
          lo que hayas creado. Si quieres que borremos tu cuenta y todos tus datos, pídeselo a{" "}
          {APP_CREDITS.madeBy} y se hará en un plazo máximo de 30 días.
        </p>
      </section>

      <p>
        <Link href="/" className="font-semibold text-primary underline-offset-4 hover:underline">
          Volver a {APP_NAME}
        </Link>
      </p>
    </main>
  );
}
