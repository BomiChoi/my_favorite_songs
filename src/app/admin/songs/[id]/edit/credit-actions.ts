"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export type CreditFormState = { error: string | null };

type ParsedCredit =
  | { ok: true; artistId: string; creditOrder: number }
  | { ok: false; error: string };

function parseCreditForm(formData: FormData): ParsedCredit {
  const artistId = formData.get("artist_id");
  const orderRaw = formData.get("credit_order");

  if (typeof artistId !== "string" || !artistId) {
    return { ok: false, error: "아티스트를 선택해주세요." };
  }

  let creditOrder = 1;
  if (typeof orderRaw === "string" && orderRaw.trim()) {
    const parsed = Number(orderRaw);
    if (!Number.isInteger(parsed) || parsed < 1) {
      return { ok: false, error: "순서는 1 이상의 정수여야 합니다." };
    }
    creditOrder = parsed;
  }

  return { ok: true, artistId, creditOrder };
}

export async function addLyricist(
  songId: string,
  _prevState: CreditFormState,
  formData: FormData,
): Promise<CreditFormState> {
  const parsed = parseCreditForm(formData);
  if (!parsed.ok) return { error: parsed.error };

  const supabase = await createClient();
  const { error } = await supabase.from("lyricists").insert({
    song_id: songId,
    artist_id: parsed.artistId,
    credit_order: parsed.creditOrder,
  });

  if (error) return { error: `추가에 실패했습니다: ${error.message}` };

  const path = `/admin/songs/${songId}/edit`;
  revalidatePath(path);
  redirect(path);
}

export async function removeLyricist(songId: string, id: string) {
  const supabase = await createClient();
  await supabase.from("lyricists").delete().eq("id", id);

  const path = `/admin/songs/${songId}/edit`;
  revalidatePath(path);
  redirect(path);
}

export async function addComposer(
  songId: string,
  _prevState: CreditFormState,
  formData: FormData,
): Promise<CreditFormState> {
  const parsed = parseCreditForm(formData);
  if (!parsed.ok) return { error: parsed.error };

  const supabase = await createClient();
  const { error } = await supabase.from("composers").insert({
    song_id: songId,
    artist_id: parsed.artistId,
    credit_order: parsed.creditOrder,
  });

  if (error) return { error: `추가에 실패했습니다: ${error.message}` };

  const path = `/admin/songs/${songId}/edit`;
  revalidatePath(path);
  redirect(path);
}

export async function removeComposer(songId: string, id: string) {
  const supabase = await createClient();
  await supabase.from("composers").delete().eq("id", id);

  const path = `/admin/songs/${songId}/edit`;
  revalidatePath(path);
  redirect(path);
}
