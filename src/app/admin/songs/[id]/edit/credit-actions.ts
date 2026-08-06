"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { NEW_OPTION_VALUE } from "@/app/admin/_lib/constants";
import { resolveArtistId } from "@/app/admin/_lib/quick-create";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

type ArtistType = Database["public"]["Enums"]["artist_type"];

export type CreditFormState = { error: string | null };

type ParsedCredit =
  | {
      ok: true;
      creditOrder: number;
      artistId: string | null;
      newArtistName: string | null;
      newArtistType: ArtistType | null;
    }
  | { ok: false; error: string };

function parseCreditForm(formData: FormData): ParsedCredit {
  const artistId = formData.get("artist_id");
  const newArtistName = formData.get("new_artist_name");
  const newArtistType = formData.get("new_artist_type");
  const orderRaw = formData.get("credit_order");

  const isNew = artistId === NEW_OPTION_VALUE;

  if (!isNew && (typeof artistId !== "string" || !artistId)) {
    return { ok: false, error: "아티스트를 선택해주세요." };
  }
  if (isNew) {
    if (typeof newArtistName !== "string" || !newArtistName.trim()) {
      return { ok: false, error: "새 아티스트 이름을 입력해주세요." };
    }
    if (
      newArtistType !== "group" &&
      newArtistType !== "solo" &&
      newArtistType !== "other"
    ) {
      return { ok: false, error: "새 아티스트의 활동유형을 선택해주세요." };
    }
  }

  let creditOrder = 1;
  if (typeof orderRaw === "string" && orderRaw.trim()) {
    const parsed = Number(orderRaw);
    if (!Number.isInteger(parsed) || parsed < 1) {
      return { ok: false, error: "순서는 1 이상의 정수여야 합니다." };
    }
    creditOrder = parsed;
  }

  return {
    ok: true,
    creditOrder,
    artistId: isNew ? null : (artistId as string),
    newArtistName: isNew ? (newArtistName as string).trim() : null,
    newArtistType: isNew ? (newArtistType as ArtistType) : null,
  };
}

export async function addLyricist(
  songId: string,
  _prevState: CreditFormState,
  formData: FormData,
): Promise<CreditFormState> {
  const parsed = parseCreditForm(formData);
  if (!parsed.ok) return { error: parsed.error };

  const supabase = await createClient();
  const resolved = await resolveArtistId(supabase, {
    artistId: parsed.artistId,
    newName: parsed.newArtistName,
    newType: parsed.newArtistType,
  });
  if (!resolved.ok) return { error: resolved.error };

  const { error } = await supabase.from("lyricists").insert({
    song_id: songId,
    artist_id: resolved.id,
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
  const resolved = await resolveArtistId(supabase, {
    artistId: parsed.artistId,
    newName: parsed.newArtistName,
    newType: parsed.newArtistType,
  });
  if (!resolved.ok) return { error: resolved.error };

  const { error } = await supabase.from("composers").insert({
    song_id: songId,
    artist_id: resolved.id,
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

export async function addArranger(
  songId: string,
  _prevState: CreditFormState,
  formData: FormData,
): Promise<CreditFormState> {
  const parsed = parseCreditForm(formData);
  if (!parsed.ok) return { error: parsed.error };

  const supabase = await createClient();
  const resolved = await resolveArtistId(supabase, {
    artistId: parsed.artistId,
    newName: parsed.newArtistName,
    newType: parsed.newArtistType,
  });
  if (!resolved.ok) return { error: resolved.error };

  const { error } = await supabase.from("arrangers").insert({
    song_id: songId,
    artist_id: resolved.id,
    credit_order: parsed.creditOrder,
  });

  if (error) return { error: `추가에 실패했습니다: ${error.message}` };

  const path = `/admin/songs/${songId}/edit`;
  revalidatePath(path);
  redirect(path);
}

export async function removeArranger(songId: string, id: string) {
  const supabase = await createClient();
  await supabase.from("arrangers").delete().eq("id", id);

  const path = `/admin/songs/${songId}/edit`;
  revalidatePath(path);
  redirect(path);
}
