import { redirect } from "next/navigation";

/** El calendario es ahora una vista de Planes. */
export default async function CalendarPage({ searchParams }: PageProps<"/calendario">) {
  const { mes, dia } = await searchParams;
  const q = new URLSearchParams({ vista: "calendario" });
  if (typeof mes === "string") q.set("mes", mes);
  if (typeof dia === "string") q.set("dia", dia);
  redirect(`/?${q}`);
}
