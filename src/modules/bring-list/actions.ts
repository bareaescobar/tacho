"use server";

import { revalidatePath } from "next/cache";

import { bringItemSchema, guessCategory, type BringSuggestion } from "@/lib/bring";
import { createClient } from "@/lib/supabase/server";

export type BringResult = { ok: true } | { ok: false; message: string };

const ERRORS: Record<string, string> = {
  already_taken: "Otra persona ya se ha pedido esto.",
  plan_closed: "Este plan ya no admite cambios.",
  too_many_items: "La lista está llena (máximo 100 cosas).",
  module_not_installed: "Este plan no tiene la lista de quién trae qué.",
  not_allowed: "Solo quien lo añadió o quien organiza puede quitarlo.",
  not_yours: "Eso lo lleva otra persona.",
};

function fail(error: { message?: string }, fallback: string): BringResult {
  console.error("[bring]", error);
  const key = Object.keys(ERRORS).find((k) => error.message?.includes(k));
  return { ok: false, message: key ? ERRORS[key] : fallback };
}

/** Añadir una cosa a la lista (cualquiera del plan). */
export async function addBringItem(
  planId: string,
  input: { name: string; quantity?: string },
): Promise<BringResult> {
  const parsed = bringItemSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { error } = await supabase.rpc("add_bring_items", {
    p_plan_id: planId,
    p_items: [
      {
        name: parsed.data.name,
        quantity: parsed.data.quantity,
        category: parsed.data.category ?? guessCategory(parsed.data.name),
      },
    ],
  });
  if (error) return fail(error, "No hemos podido añadirlo. Inténtalo otra vez.");
  revalidatePath(`/plan/${planId}`);
  return { ok: true };
}

/** Añadir de golpe las sugerencias de la plantilla. */
export async function addBringSuggestions(
  planId: string,
  items: BringSuggestion[],
): Promise<BringResult> {
  const clean = items
    .map((i) => bringItemSchema.safeParse(i))
    .filter((r) => r.success)
    .map((r) => ({ ...r.data, category: r.data.category ?? guessCategory(r.data.name) }))
    .slice(0, 30);
  if (clean.length === 0) return { ok: false, message: "No hay nada que añadir." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("add_bring_items", { p_plan_id: planId, p_items: clean });
  if (error) return fail(error, "No hemos podido añadir las sugerencias.");
  revalidatePath(`/plan/${planId}`);
  return { ok: true };
}

export async function takeBringItem(
  planId: string,
  itemId: string,
  take: boolean,
): Promise<BringResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("take_bring_item", { p_item_id: itemId, p_take: take });
  if (error) return fail(error, "No hemos podido guardarlo.");
  revalidatePath(`/plan/${planId}`);
  return { ok: true };
}

export async function setBringItemDone(
  planId: string,
  itemId: string,
  done: boolean,
): Promise<BringResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_bring_item_done", { p_item_id: itemId, p_done: done });
  if (error) return fail(error, "No hemos podido guardarlo.");
  revalidatePath(`/plan/${planId}`);
  return { ok: true };
}

export async function deleteBringItem(planId: string, itemId: string): Promise<BringResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_bring_item", { p_item_id: itemId });
  if (error) return fail(error, "No hemos podido quitarlo.");
  revalidatePath(`/plan/${planId}`);
  return { ok: true };
}
