"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { NEW_OPTION_VALUE } from "@/app/admin/_lib/constants";
import { resolveSongId } from "@/app/admin/_lib/quick-create";
import { createClient } from "@/lib/supabase/server";

export type TrackFormState = { error: string | null };

export async function addAlbumTrack(
  albumId: string,
  _prevState: TrackFormState,
  formData: FormData,
): Promise<TrackFormState> {
  const songId = formData.get("song_id");
  const newSongTitle = formData.get("new_song_title");
  const trackNumberRaw = formData.get("track_number");
  const isTitle = formData.get("is_title") === "on";

  const isNew = songId === NEW_OPTION_VALUE;

  if (!isNew && (typeof songId !== "string" || !songId)) {
    return { error: "곡을 선택해주세요." };
  }
  if (isNew && (typeof newSongTitle !== "string" || !newSongTitle.trim())) {
    return { error: "새 곡 제목을 입력해주세요." };
  }

  const trackNumber = Number(trackNumberRaw);
  if (!Number.isInteger(trackNumber) || trackNumber < 1) {
    return { error: "트랙번호는 1 이상의 정수여야 합니다." };
  }

  const supabase = await createClient();

  let artistId: string | null = null;
  if (isNew) {
    const { data: album } = await supabase
      .from("albums")
      .select("artist_id")
      .eq("id", albumId)
      .single();
    if (!album) return { error: "앨범을 찾을 수 없습니다." };
    artistId = album.artist_id;
  }

  const resolved = await resolveSongId(supabase, {
    songId: isNew ? null : (songId as string),
    newTitle: isNew ? (newSongTitle as string).trim() : null,
    artistId,
  });
  if (!resolved.ok) return { error: resolved.error };

  const { error } = await supabase.from("album_tracks").insert({
    album_id: albumId,
    song_id: resolved.id,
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
