import "server-only";

import { cache } from "react";

import type { Rsvp } from "@/lib/plans/status";
import { createClient } from "@/lib/supabase/server";

export type InviteView = {
  kind: "personal" | "share";
  plan: {
    id: string;
    title: string;
    emoji: string | null;
    status: string;
    starts_at: string | null;
    all_day: boolean;
    whatsapp_group_url: string | null;
  };
  place: {
    name: string;
    address: string | null;
    lat: number | null;
    lng: number | null;
    maps_url: string | null;
    notes: string | null;
  } | null;
  key_info: { label: string; value: string; icon: string | null }[];
  organizer: string | null;
  people: { id: string; name: string; rsvp: Rsvp; claimed: boolean }[];
  invitee: {
    id: string;
    name: string | null;
    rsvp: Rsvp;
    note: string | null;
    claimed: boolean;
    is_me: boolean;
  } | null;
  my_participant_id: string | null;
};

/** Datos públicos de una invitación (enlace personal o general). null si no existe. */
export const getInvite = cache(async (token: string): Promise<InviteView | null> => {
  if (!/^[A-Za-z0-9_-]{10,64}$/.test(token)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_invite", { p_token: token });
  if (error) {
    console.error("[invites] get_invite:", error);
    return null;
  }
  return (data as InviteView | null) ?? null;
});

export type InviteLinks = {
  shareToken: string;
  people: {
    id: string;
    name: string;
    phone: string | null;
    inviteToken: string;
    rsvp: Rsvp;
    role: string;
    claimed: boolean;
  }[];
};

/** Enlaces personales y teléfonos: solo para quien organiza. */
export async function getInviteLinks(planId: string): Promise<InviteLinks | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_invite_links", { p_plan_id: planId });
  if (error) {
    if (!error.message?.includes("not_organizer"))
      console.error("[invites] get_invite_links:", error);
    return null;
  }
  const raw = data as {
    share_token: string;
    people: {
      id: string;
      name: string;
      phone: string | null;
      invite_token: string;
      rsvp: Rsvp;
      role: string;
      claimed: boolean;
    }[];
  };
  return {
    shareToken: raw.share_token,
    people: raw.people.map(({ invite_token, ...p }) => ({ ...p, inviteToken: invite_token })),
  };
}
