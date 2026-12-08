"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { inviteResponseSchema } from "@/lib/plans/schema";
import { createClient } from "@/lib/supabase/server";
import { extractWhatsAppGroupUrl } from "@/lib/whatsapp/messages";
import { getSession } from "@/server/auth";

export type InviteResponseState =
  { status: "idle" } | { status: "error"; message: string; needsLogin?: boolean };

const CLAIM_ERRORS: Record<string, string> = {
  invite_taken:
    "Esta invitación ya la ha usado otra persona. Pide a quien organiza tu propio enlace.",
  plan_closed: "Este plan ya no admite respuestas.",
  name_required: "Dinos cómo te llamas.",
  invalid_token: "Este enlace ya no vale. Pide uno nuevo a quien organiza.",
};

/**
 * Responder desde un enlace (PLAN.md §6.5): si no hay sesión, entra como
 * invitado (cuenta anónima), se vincula a su sitio en el plan y responde.
 */
export async function respondToInvite(
  _prev: InviteResponseState,
  formData: FormData,
): Promise<InviteResponseState> {
  const parsed = inviteResponseSchema.safeParse({
    token: formData.get("token"),
    rsvp: formData.get("rsvp"),
    note: formData.get("note") ?? undefined,
    who: formData.get("who") ?? undefined,
    name: formData.get("name") ?? undefined,
  });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };
  const v = parsed.data;

  const supabase = await createClient();
  const { user } = await getSession();
  if (!user) {
    const { error } = await supabase.auth.signInAnonymously();
    if (error) {
      console.error("[invites] signInAnonymously:", error);
      return {
        status: "error",
        needsLogin: true,
        message: "Ahora mismo no se puede responder sin cuenta. Entra con tu email y listo.",
      };
    }
  }

  const { data: planId, error: claimError } = await supabase.rpc("claim_invite", {
    p_token: v.token,
    p_participant_id: v.who && v.who !== "new" ? v.who : undefined,
    p_name: v.name ?? undefined,
  });
  if (claimError || !planId) {
    console.error("[invites] claim_invite:", claimError);
    const key = Object.keys(CLAIM_ERRORS).find((k) => claimError?.message?.includes(k));
    return {
      status: "error",
      message: key
        ? CLAIM_ERRORS[key]
        : "No hemos podido guardar tu respuesta. Inténtalo otra vez.",
    };
  }

  const { error } = await supabase.rpc("respond_to_plan", {
    p_plan_id: planId,
    p_rsvp: v.rsvp,
    p_note: v.note ?? undefined,
  });
  if (error) {
    console.error("[invites] respond_to_plan:", error);
    return {
      status: "error",
      message: "No hemos podido guardar tu respuesta. Inténtalo otra vez.",
    };
  }

  revalidatePath(`/plan/${planId}`);
  revalidatePath("/");
  redirect(`/plan/${planId}?respondido=1`);
}

export type GroupLinkResult = { ok: true; url: string | null } | { ok: false; message: string };

/** Vincular (o quitar, con texto vacío) el grupo de WhatsApp del plan. */
export async function setWhatsAppGroup(planId: string, input: string): Promise<GroupLinkResult> {
  const url = input.trim() === "" ? null : extractWhatsAppGroupUrl(input);
  if (input.trim() !== "" && !url) {
    return {
      ok: false,
      message: "Ese enlace no es de un grupo. Debe empezar por https://chat.whatsapp.com/",
    };
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_whatsapp_group", {
    p_plan_id: planId,
    p_url: url ?? "",
  });
  if (error) {
    console.error("[invites] set_whatsapp_group:", error);
    return { ok: false, message: "No hemos podido guardar el grupo. Inténtalo otra vez." };
  }
  revalidatePath(`/plan/${planId}`);
  return { ok: true, url };
}
