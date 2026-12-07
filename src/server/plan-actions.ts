"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { resolveWhen } from "@/lib/dates";
import {
  CREATE_MODE_COOKIE,
  PREFERENCE_COOKIE_MAX_AGE,
  toCreateMode,
} from "@/lib/preferences/cookies";
import { createPlanSchema, rsvpNoteSchema, uniqueNames } from "@/lib/plans/schema";
import { isRsvpAnswer } from "@/lib/plans/status";
import { getTemplate } from "@/lib/plans/templates";
import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/server/auth";

export type CreatePlanState =
  { status: "idle" } | { status: "error"; message: string; field?: "title" | "date" | "time" };

/** Crea el plan (los dos modos envían lo mismo) y abre su ficha. */
export async function createPlan(
  _prev: CreatePlanState,
  formData: FormData,
): Promise<CreatePlanState> {
  const { user } = await getSession();
  if (!user) redirect("/entrar?next=/nuevo");

  const parsed = createPlanSchema.safeParse({
    templateKey: formData.get("templateKey") || undefined,
    title: formData.get("title") ?? "",
    emoji: formData.get("emoji") || undefined,
    when: formData.get("when") || undefined,
    date: formData.get("date") || undefined,
    time: formData.get("time") || undefined,
    guestNames: formData.getAll("guest").map(String),
    memberIds: formData.getAll("member").map(String),
  });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = issue.path[0];
    return {
      status: "error",
      message: issue.message,
      field: field === "title" || field === "date" ? field : undefined,
    };
  }
  const v = parsed.data;

  let startsAt: string | null = null;
  let allDay = false;
  if (v.when !== "undecided") {
    const resolved = resolveWhen({ shortcut: v.when, date: v.date, time: v.time });
    if (!resolved)
      return { status: "error", message: "Esa fecha u hora no es válida.", field: "time" };
    startsAt = resolved.startsAt;
    allDay = resolved.allDay;
  }

  const supabase = await createClient();
  const { data: planId, error } = await supabase.rpc("create_plan", {
    p_title: v.title,
    p_emoji: v.emoji || getTemplate(v.templateKey).emoji,
    p_template_key: v.templateKey,
    p_starts_at: startsAt ?? undefined,
    p_all_day: allDay,
    p_guest_names: uniqueNames(v.guestNames),
    p_member_ids: [...new Set(v.memberIds)],
  });
  if (error || !planId) {
    console.error("[plans] create_plan:", error);
    return { status: "error", message: "No hemos podido crear el plan. Inténtalo otra vez." };
  }

  const store = await cookies();
  store.set(CREATE_MODE_COOKIE, toCreateMode(String(formData.get("mode") ?? "")), {
    path: "/",
    maxAge: PREFERENCE_COOKIE_MAX_AGE,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });

  revalidatePath("/");
  redirect(`/plan/${planId}?nuevo=1`);
}

export type RespondResult = { ok: true; event: string | null } | { ok: false; message: string };

/** Mi respuesta a un plan (Voy / Voy un rato / Quizá / No voy + nota). */
export async function respondToPlan(
  planId: string,
  rsvp: string,
  note?: string,
): Promise<RespondResult> {
  if (!isRsvpAnswer(rsvp)) return { ok: false, message: "Respuesta no válida." };
  const parsedNote = rsvpNoteSchema.safeParse(note);
  if (!parsedNote.success) return { ok: false, message: parsedNote.error.issues[0].message };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("respond_to_plan", {
    p_plan_id: planId,
    p_rsvp: rsvp,
    p_note: parsedNote.data ?? undefined,
  });
  if (error) {
    console.error("[plans] respond_to_plan:", error);
    const closed = error.message?.includes("plan_closed");
    return {
      ok: false,
      message: closed
        ? "Este plan ya no admite respuestas."
        : "No hemos podido guardar tu respuesta. Inténtalo otra vez.",
    };
  }
  revalidatePath(`/plan/${planId}`);
  revalidatePath("/");
  return { ok: true, event: data ?? null };
}
