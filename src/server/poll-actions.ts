"use server";

import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";

import { createPollSchema, isPollAnswer } from "@/lib/polls";
import { createClient } from "@/lib/supabase/server";

export type CreatePollState = { status: "idle" } | { status: "error"; message: string };

const ERRORS: Record<string, string> = {
  poll_already_open: "Ya hay una votación abierta de este tipo. Ciérrala antes de abrir otra.",
  plan_closed: "Este plan ya no admite cambios.",
  duplicate_options: "Hay opciones repetidas.",
  not_organizer: "Solo quien organiza puede hacer esto.",
  poll_closed: "Esta votación ya está cerrada.",
};

function friendly(message: string | undefined, fallback: string): string {
  const key = Object.keys(ERRORS).find((k) => message?.includes(k));
  return key ? ERRORS[key] : fallback;
}

/** Abrir una votación de fecha, sitio o genérica (quien organiza). */
export async function createPoll(
  _prev: CreatePollState,
  formData: FormData,
): Promise<CreatePollState> {
  const planId = String(formData.get("planId") ?? "");
  const times = formData.getAll("time").map(String);
  const parsed = createPollSchema.safeParse({
    kind: formData.get("kind"),
    question: formData.get("question") ?? undefined,
    dates: formData.getAll("date").map((d, i) => ({ date: String(d), time: times[i] ?? "" })),
    places: formData.getAll("place").map(String),
    labels: formData.getAll("label").map(String),
  });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.rpc("create_poll", {
    p_plan_id: planId,
    p_kind: parsed.data.kind,
    p_question: parsed.data.question ?? "",
    p_options: parsed.data.options,
  });
  if (error) {
    console.error("[polls] create_poll:", error);
    return {
      status: "error",
      message: friendly(error.message, "No hemos podido abrir la votación. Inténtalo otra vez."),
    };
  }
  revalidatePath(`/plan/${planId}`);
  revalidatePath("/");
  redirect(`/plan/${planId}?votacion=1#votaciones`, RedirectType.replace);
}

export type PollActionResult = { ok: true } | { ok: false; message: string };

/** Votar Sí / Si hace falta / No (o quitar el voto con null). */
export async function votePoll(
  planId: string,
  optionId: string,
  answer: string | null,
): Promise<PollActionResult> {
  if (answer !== null && !isPollAnswer(answer)) return { ok: false, message: "Voto no válido." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("vote_poll", {
    p_option_id: optionId,
    // null quita el voto (la RPC lo admite aunque el tipo generado no).
    p_answer: answer as string,
  });
  if (error) {
    console.error("[polls] vote_poll:", error);
    return { ok: false, message: friendly(error.message, "No hemos podido guardar tu voto.") };
  }
  revalidatePath(`/plan/${planId}`);
  return { ok: true };
}

/** Cerrar la votación; con opción, fija la fecha o el sitio (quien organiza). */
export async function closePoll(
  planId: string,
  pollId: string,
  optionId: string | null,
): Promise<PollActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("close_poll", {
    p_poll_id: pollId,
    p_option_id: optionId ?? undefined,
  });
  if (error) {
    console.error("[polls] close_poll:", error);
    return { ok: false, message: friendly(error.message, "No hemos podido cerrar la votación.") };
  }
  revalidatePath(`/plan/${planId}`);
  revalidatePath("/");
  return { ok: true };
}

/** Borrar una votación (quien organiza). */
export async function deletePoll(planId: string, pollId: string): Promise<PollActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_poll", { p_poll_id: pollId });
  if (error) {
    console.error("[polls] delete_poll:", error);
    return { ok: false, message: friendly(error.message, "No hemos podido borrar la votación.") };
  }
  revalidatePath(`/plan/${planId}`);
  revalidatePath("/");
  return { ok: true };
}
