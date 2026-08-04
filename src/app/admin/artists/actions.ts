"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

type ArtistType = Database["public"]["Enums"]["artist_type"];

export type ArtistFormState = { error: string | null };

type ParsedArtist =
  | {
      ok: true;
      value: {
        name: string;
        type: ArtistType;
        agency: string | null;
        debut_date: string | null;
      };
    }
  | { ok: false; error: string };

function parseArtistForm(formData: FormData): ParsedArtist {
  const name = formData.get("name");
  const type = formData.get("type");
  const agency = formData.get("agency");
  const debutDate = formData.get("debut_date");

  if (typeof name !== "string" || !name.trim()) {
    return { ok: false, error: "이름을 입력해주세요." };
  }
  if (type !== "group" && type !== "solo" && type !== "other") {
    return { ok: false, error: "활동유형을 선택해주세요." };
  }

  return {
    ok: true,
    value: {
      name: name.trim(),
      type,
      agency: typeof agency === "string" && agency.trim() ? agency.trim() : null,
      debut_date: typeof debutDate === "string" && debutDate ? debutDate : null,
    },
  };
}

export async function createArtist(
  _prevState: ArtistFormState,
  formData: FormData,
): Promise<ArtistFormState> {
  const parsed = parseArtistForm(formData);
  if (!parsed.ok) return { error: parsed.error };

  const supabase = await createClient();
  const { error } = await supabase.from("artists").insert(parsed.value);

  if (error) {
    return { error: `저장에 실패했습니다: ${error.message}` };
  }

  revalidatePath("/admin/artists");
  redirect("/admin/artists");
}

export async function updateArtist(
  id: string,
  _prevState: ArtistFormState,
  formData: FormData,
): Promise<ArtistFormState> {
  const parsed = parseArtistForm(formData);
  if (!parsed.ok) return { error: parsed.error };

  const supabase = await createClient();
  const { error } = await supabase
    .from("artists")
    .update(parsed.value)
    .eq("id", id);

  if (error) {
    return { error: `저장에 실패했습니다: ${error.message}` };
  }

  revalidatePath("/admin/artists");
  redirect("/admin/artists");
}

export async function deleteArtist(id: string) {
  const supabase = await createClient();
  await supabase.from("artists").delete().eq("id", id);
  revalidatePath("/admin/artists");
  redirect("/admin/artists");
}
