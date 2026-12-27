import "server-only";

import { cache } from "react";

import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/server/auth";

export type CrewMember = {
  userId: string;
  name: string;
  avatarUrl: string | null;
  role: "admin" | "member";
  isMe: boolean;
};

export type CrewGuest = {
  id: string;
  name: string;
  /** Solo si lo añadí yo (el teléfono vive en mi agenda). */
  phone: string | null;
  addedByMe: boolean;
};

export type CrewView = {
  id: string;
  name: string;
  emoji: string | null;
  members: CrewMember[];
  /** Gente sin cuenta de la cuadrilla. */
  guests: CrewGuest[];
  amAdmin: boolean;
  /** «Premio Plantón» en el resumen del año. */
  plantonAward: boolean;
};

/** Mis cuadrillas, con sus miembros. */
export const getMyCrews = cache(async (): Promise<CrewView[]> => {
  const { user } = await getSession();
  if (!user) return [];
  const supabase = await createClient();
  const { data: mine, error } = await supabase
    .from("crew_members")
    .select("crew_id, crew:crews(id, name, emoji, planton_award)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true });
  if (error) {
    console.error("[crews] Mis cuadrillas:", error);
    return [];
  }
  const ids = (mine ?? []).map((r) => r.crew_id);
  if (!ids.length) return [];
  const [{ data: members, error: mError }, { data: guests, error: gError }] = await Promise.all([
    supabase
      .from("crew_members")
      .select("crew_id, user_id, role, created_at, profile:profiles(display_name, avatar_url)")
      .in("crew_id", ids)
      .order("created_at", { ascending: true }),
    supabase.rpc("get_my_crew_guests"),
  ]);
  if (mError) console.error("[crews] Miembros:", mError);
  if (gError) console.error("[crews] Invitados:", gError);
  return (mine ?? []).flatMap((r) => {
    if (!r.crew) return [];
    const list: CrewMember[] = (members ?? [])
      .filter((m) => m.crew_id === r.crew_id)
      .map((m) => ({
        userId: m.user_id,
        name: m.profile?.display_name || "Alguien",
        avatarUrl: m.profile?.avatar_url ?? null,
        role: m.role as "admin" | "member",
        isMe: m.user_id === user.id,
      }));
    return [
      {
        id: r.crew.id,
        name: r.crew.name,
        emoji: r.crew.emoji,
        members: list,
        guests: (guests ?? [])
          .filter((g) => g.crew_id === r.crew_id)
          .map((g) => ({
            id: g.id,
            name: g.name,
            phone: g.phone ?? null,
            addedByMe: !!g.added_by_me,
          })),
        amAdmin: list.some((m) => m.isMe && m.role === "admin"),
        plantonAward: r.crew.planton_award,
      },
    ];
  });
});

export async function getCrew(
  crewId: string,
): Promise<(CrewView & { inviteToken: string | null }) | null> {
  const crew = (await getMyCrews()).find((c) => c.id === crewId);
  if (!crew) return null;
  const supabase = await createClient();
  const { data: token, error } = await supabase.rpc("get_crew_invite_token", { p_crew_id: crewId });
  if (error) console.error("[crews] Token:", error);
  return { ...crew, inviteToken: token ?? null };
}

export type CrewInvite = {
  crewId: string;
  name: string;
  emoji: string | null;
  memberCount: number;
  members: string[];
  isMember: boolean;
};

export const getCrewInvite = cache(async (token: string): Promise<CrewInvite | null> => {
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(token)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_crew_invite", { p_token: token }).maybeSingle();
  if (error) console.error("[crews] Invitación:", error);
  if (!data) return null;
  return {
    crewId: data.crew_id,
    name: data.name,
    emoji: data.emoji,
    memberCount: data.member_count,
    members: data.members ?? [],
    isMember: data.is_member,
  };
});
