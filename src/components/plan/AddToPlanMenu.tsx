import { Camera, Info, ListChecks, type LucideIcon } from "lucide-react";
import Link from "next/link";

import type { ModuleManifest } from "@/modules/types";

import { ModuleToggle } from "./ModuleToggle";

function Row({
  icon: Icon,
  name,
  description,
  children,
}: {
  icon: LucideIcon;
  name: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <li className="flex items-center gap-3 rounded-2xl border bg-card p-3 text-card-foreground">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <Icon className="size-6" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="font-bold">{name}</h3>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {children}
    </li>
  );
}

function Go({ href, label, name }: { href: string; label: string; name: string }) {
  return (
    <Link
      href={href}
      replace
      aria-label={`${label} ${name}`}
      className="inline-flex h-9 shrink-0 items-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      {label}
    </Link>
  );
}

/**
 * «Añadir al plan»: todo lo opcional en un sitio. Las herramientas (módulos)
 * se encienden y apagan; lo demás lleva a su formulario.
 */
export function AddToPlanMenu({
  planId,
  modules,
  installed,
  isOrganizer,
  hasPhotos,
  afterPlan = false,
}: {
  planId: string;
  modules: readonly ModuleManifest[];
  installed: readonly string[];
  isOrganizer: boolean;
  hasPhotos: boolean;
  /** Plan ya hecho: sin votaciones ni datos clave. */
  afterPlan?: boolean;
}) {
  return (
    <div className="flex flex-col gap-5">
      {isOrganizer ? (
        <section aria-labelledby="add-tools" className="flex flex-col gap-2">
          <h2 id="add-tools" className="px-1 text-sm font-bold text-muted-foreground">
            Herramientas
          </h2>
          <ul className="flex flex-col gap-2">
            {modules.map((m) => (
              <Row key={m.key} icon={m.icon} name={m.name} description={m.description}>
                <ModuleToggle
                  planId={planId}
                  moduleKey={m.key}
                  name={m.name}
                  installed={installed.includes(m.key)}
                />
              </Row>
            ))}
          </ul>
        </section>
      ) : null}
      <section aria-labelledby="add-more" className="flex flex-col gap-2">
        <h2 id="add-more" className="px-1 text-sm font-bold text-muted-foreground">
          Más cosas
        </h2>
        <ul className="flex flex-col gap-2">
          {isOrganizer && !afterPlan ? (
            <Row
              icon={ListChecks}
              name="Votación"
              description="Que decida el grupo: menú, hora, lo que sea."
            >
              <Go href={`/plan/${planId}/votacion?tipo=otra`} label="Crear" name="votación" />
            </Row>
          ) : null}
          {isOrganizer && !afterPlan ? (
            <Row icon={Info} name="Dato clave" description="Pista, código de la puerta, reserva…">
              <Go href={`/plan/${planId}?anadir=dato#extras`} label="Añadir" name="dato clave" />
            </Row>
          ) : null}
          <Row
            icon={Camera}
            name="Fotos"
            description={hasPhotos ? "Ya hay álbum: sube las tuyas." : "Empieza el álbum del plan."}
          >
            <Go href={`/plan/${planId}?anadir=fotos#fotos`} label="Subir" name="fotos" />
          </Row>
        </ul>
      </section>
    </div>
  );
}
