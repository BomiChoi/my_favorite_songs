"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export type TrackFormState = { error: string | null };

export async function addAlbumTrack(
  albumId: string,
  _prevState: TrackFormState,
  formData: FormData,
): Promise<TrackFormState> {
  const songId = formData.get("song_id");
  const trackNumberRaw = formData.get("track_number");
  const isTitle = formData.get("is_title") === "on";

  if (typeof songId !== "string" || !songId) {
    return { error: "곡을 선택해주세요." };
  }

  const trackNumber = Number(trackNumberRaw);
  if (!Number.isInteger(trackNumber) || trackNumber < 1) {
    return { error: "트랙번호는 1 이상의 정수여야 합니다." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("album_tracks").insert({
    album_id: albumId,
    song_id: songId,
    track_number: trackNumber,
    is_title: isTitle,
  });

  if (error) {
    return { error: `추가에 실패했습니다: ${error.message}` };
  }

  const path = `/admin/albums/${albumId}/edit`;
  revalidatePath(path);
  redirect(path);
}

export async function removeAlbumTrack(albumId: string, trackId: string) {
  const supabase = await createClient();
  await supabase.from("album_tracks").delete().eq("id", trackId);

  const path = `/admin/albums/${albumId}/edit`;
  revalidatePath(path);
  redirect(path);
}

export async function toggleAlbumTrackTitle(
  albumId: string,
  trackId: string,
  nextValue: boolean,
) {
  const supabase = await createClient();
  await supabase
    .from("album_tracks")
    .update({ is_title: nextValue })
    .eq("id", trackId);

  const path = `/admin/albums/${albumId}/edit`;
  revalidatePath(path);
  redirect(path);
}
