// Borra los planes del usuario de pruebas (y sus fotos del bucket).
// Uso: node --env-file=.env.local scripts/e2e-cleanup.mjs
// Los usuarios anónimos que crean las pruebas se borran aparte (SQL, PLAN de pruebas).
import { createClient } from "@supabase/supabase-js";

const { NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key, E2E_EMAIL, E2E_PASSWORD } =
  process.env;
if (!url || !key || !E2E_EMAIL || !E2E_PASSWORD) throw new Error("Faltan variables de entorno");

const sb = createClient(url, key, { auth: { persistSession: false } });
const { data: auth, error } = await sb.auth.signInWithPassword({ email: E2E_EMAIL, password: E2E_PASSWORD });
if (error) throw error;

const { data: plans, error: listError } = await sb
  .from("plans")
  .select("id")
  .eq("created_by", auth.user.id);
if (listError) throw listError;

let files = 0;
for (const { id } of plans) {
  const { data: photos } = await sb.from("plan_photos").select("storage_path").eq("plan_id", id);
  const paths = (photos ?? []).map((p) => p.storage_path);
  // Huérfanas incluidas: todo lo que haya en la carpeta del plan.
  const { data: listed } = await sb.storage.from("plan-photos").list(id, { limit: 1000 });
  for (const folder of listed ?? []) {
    const { data: inner } = await sb.storage.from("plan-photos").list(`${id}/${folder.name}`, { limit: 1000 });
    for (const f of inner ?? []) paths.push(`${id}/${folder.name}/${f.name}`);
  }
  const unique = [...new Set(paths)];
  if (unique.length) {
    const { error: rmError } = await sb.storage.from("plan-photos").remove(unique);
    if (rmError) console.error("fotos", id, rmError.message);
    else files += unique.length;
  }
  const { error: delError } = await sb.rpc("delete_plan", { p_plan_id: id });
  if (delError) console.error("plan", id, delError.message);
}
console.log(`planes: ${plans.length}, fotos: ${files}`);

// Cuadrillas del usuario de pruebas: salir de todas (la última persona la borra).
const { data: crews } = await sb.from("crew_members").select("crew_id").eq("user_id", auth.user.id);
for (const { crew_id } of crews ?? []) {
  const { error: leaveError } = await sb.rpc("remove_crew_member", {
    p_crew_id: crew_id,
    p_user_id: auth.user.id,
  });
  if (leaveError) console.error("cuadrilla", crew_id, leaveError.message);
}
console.log(`cuadrillas: ${(crews ?? []).length}`);

// Amigos del usuario de pruebas y modo pruebas de WhatsApp apagado.
const { data: contacts } = await sb.from("contacts").select("id").eq("owner_id", auth.user.id);
for (const { id } of contacts ?? []) {
  const { error: cError } = await sb.rpc("delete_contact", { p_id: id });
  if (cError) console.error("contacto", id, cError.message);
}
await sb.from("contacts").delete().eq("owner_id", auth.user.id);
const { error: waError } = await sb.rpc("set_wa_test", { p_on: false, p_phones: [] });
if (waError) console.error("modo pruebas", waError.message);
console.log(`amigos: ${(contacts ?? []).length}`);
