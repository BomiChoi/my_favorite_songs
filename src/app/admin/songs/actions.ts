"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  parseStagedCredits,
  resolveArtistIdsForCredits,
  resolveOptionalCategoryId,
} from "@/app/admin/_lib/quick-create";
import { createClient } from "@/lib/supabase/server";
import { isYoutubeUrl } from "@/lib/youtube";

type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>;

export type SongFormState = { error: string | null };

const SCORE_FIELD_PREFIX = "score_";

type ParsedSong =
  | {
      ok: true;
      value: {
        title: string;
        artist_id: string;
        lyrics: string | null;
        song_key: string | null;
        bpm: number | null;
        genre: string | null;
        remarks: string | null;
        music_video_url: string | null;
      };
      categoryIds: string[];
      newCategoryName: string | null;
      newCategoryClassification: string | null;
      scores: { attributeId: string; score: number }[];
    }
  | { ok: false; error: string };

function asNullableString(value: FormDataEntryValue | null): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function parseSongForm(formData: FormData): ParsedSong {
  const title = formData.get("title");
  const artistId = formData.get("artist_id");
  const bpmRaw = formData.get("bpm");
  const newCategoryName = formData.get("new_category_name");
  const newCategoryClassification = formData.get("new_category_classification");

  if (typeof title !== "string" || !title.trim()) {
    return { ok: false, error: "곡 제목을 입력해주세요." };
  }
  if (typeof artistId !== "string" || !artistId) {
    return { ok: false, error: "아티스트를 선택해주세요." };
  }

  let bpm: number | null = null;
  if (typeof bpmRaw === "string" && bpmRaw.trim()) {
    const parsedBpm = Number(bpmRaw);
    if (!Number.isFinite(parsedBpm) || parsedBpm <= 0) {
      return { ok: false, error: "BPM은 0보다 큰 숫자여야 합니다." };
    }
    bpm = parsedBpm;
  }

  const hasNewCategory =
    (typeof newCategoryName === "string" && newCategoryName.trim()) ||
    (typeof newCategoryClassification === "string" &&
      newCategoryClassification.trim());
  if (
    hasNewCategory &&
    (typeof newCategoryName !== "string" ||
      !newCategoryName.trim() ||
      typeof newCategoryClassification !== "string" ||
      !newCategoryClassification.trim())
  ) {
    return { ok: false, error: "새 카테고리명과 분류를 모두 입력해주세요." };
  }

  const musicVideoUrl = asNullableString(formData.get("music_video_url"));
  if (musicVideoUrl && !isYoutubeUrl(musicVideoUrl)) {
    return { ok: false, error: "올바른 유튜브 링크가 아닙니다." };
  }

  const categoryIds = formData
    .getAll("category_ids")
    .filter((value): value is string => typeof value === "string" && value !== "");

  const scores: { attributeId: string; score: number }[] = [];
  for (const [key, value] of formData.entries()) {
    if (!key.startsWith(SCORE_FIELD_PREFIX)) continue;
    if (typeof value !== "string" || !value.trim()) continue;
    const attributeId = key.slice(SCORE_FIELD_PREFIX.length);
    const num = Number(value);
    if (!Number.isInteger(num) || num < -50 || num > 50) {
      return { ok: false, error: "속성 점수는 -50에서 50 사이의 정수여야 합니다." };
    }
    scores.push({ attributeId, score: num });
  }

  return {
    ok: true,
    value: {
      title: title.trim(),
      artist_id: artistId,
      lyrics: asNullableString(formData.get("lyrics")),
      song_key: asNullableString(formData.get("song_key")),
      bpm,
      genre: asNullableString(formData.get("genre")),
      remarks: asNullableString(formData.get("remarks")),
      music_video_url: musicVideoUrl,
    },
    categoryIds,
    newCategoryName: hasNewCategory ? (newCategoryName as string).trim() : null,
    newCategoryClassification: hasNewCategory
      ? (newCategoryClassification as string).trim()
      : null,
    scores,
  };
}

export async function syncSongCategories(
  supabase: SupabaseServerClient,
  songId: string,
  categoryIds: string[],
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { error: deleteError } = await supabase
    .from("song_categories")
    .delete()
    .eq("song_id", songId);
  if (deleteError) {
    return { ok: false, error: `카테고리 저장에 실패했습니다: ${deleteError.message}` };
  }
  if (categoryIds.length > 0) {
    const { error } = await supabase.from("song_categories").insert(
      categoryIds.map((categoryId) => ({
        song_id: songId,
        category_id: categoryId,
      })),
    );
    if (error) {
      return { ok: false, error: `카테고리 저장에 실패했습니다: ${error.message}` };
    }
  }
  return { ok: true };
}

export async function syncSongAttributes(
  supabase: SupabaseServerClient,
  songId: string,
  scores: { attributeId: string; score: number }[],
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { error: deleteError } = await supabase
    .from("song_attributes")
    .delete()
    .eq("song_id", songId);
  if (deleteError) {
    return { ok: false, error: `속성 점수 저장에 실패했습니다: ${deleteError.message}` };
  }
  if (scores.length > 0) {
    const { error } = await supabase.from("song_attributes").insert(
      scores.map(({ attributeId, score }) => ({
        song_id: songId,
        attribute_id: attributeId,
        score,
      })),
    );
    if (error) {
      return { ok: false, error: `속성 점수 저장에 실패했습니다: ${error.message}` };
    }
  }
  return { ok: true };
}

export async function createSong(
  _prevState: SongFormState,
  formData: FormData,
): Promise<SongFormState> {
  const parsed = parseSongForm(formData);
  if (!parsed.ok) return { error: parsed.error };

  const lyricists = parseStagedCredits(formData.get("lyricists"));
  if (!lyricists.ok) return { error: lyricists.error };
  const composers = parseStagedCredits(formData.get("composers"));
  if (!composers.ok) return { error: composers.error };
  const arrangers = parseStagedCredits(formData.get("arrangers"));
  if (!arrangers.ok) return { error: arrangers.error };

  const supabase = await createClient();

  const resolved = await resolveArtistIdsForCredits(supabase, [
    ...lyricists.value,
    ...composers.value,
    ...arrangers.value,
  ]);
  if (!resolved.ok) return { error: resolved.error };
  const lyricistArtistIds = resolved.ids.slice(0, lyricists.value.length);
  const composerArtistIds = resolved.ids.slice(
    lyricists.value.length,
    lyricists.value.length + composers.value.length,
  );
  const arrangerArtistIds = resolved.ids.slice(
    lyricists.value.length + composers.value.length,
  );

  const resolvedCategory = await resolveOptionalCategoryId(supabase, {
    newName: parsed.newCategoryName,
    newClassification: parsed.newCategoryClassification,
  });
  if (!resolvedCategory.ok) return { error: resolvedCategory.error };
  const categoryIds = [
    ...parsed.categoryIds,
    ...(resolvedCategory.id ? [resolvedCategory.id] : []),
  ];

  const { data: song, error } = await supabase
    .from("songs")
    .insert(parsed.value)
    .select("id")
    .single();

  if (error || !song) {
    return { error: `저장에 실패했습니다: ${error?.message ?? "알 수 없는 오류"}` };
  }

  const categoriesSynced = await syncSongCategories(supabase, song.id, categoryIds);
  if (!categoriesSynced.ok) return { error: categoriesSynced.error };

  const attributesSynced = await syncSongAttributes(supabase, song.id, parsed.scores);
  if (!attributesSynced.ok) return { error: attributesSynced.error };

  if (lyricists.value.length > 0) {
    const { error: lyricistsError } = await supabase.from("lyricists").insert(
      lyricists.value.map((entry, index) => ({
        song_id: song.id,
        artist_id: lyricistArtistIds[index],
        credit_order: entry.order,
      })),
    );
    if (lyricistsError) {
      return { error: `작사가 저장에 실패했습니다: ${lyricistsError.message}` };
    }
  }

  if (composers.value.length > 0) {
    const { error: composersError } = await supabase.from("composers").insert(
      composers.value.map((entry, index) => ({
        song_id: song.id,
        artist_id: composerArtistIds[index],
        credit_order: entry.order,
      })),
    );
    if (composersError) {
      return { error: `작곡가 저장에 실패했습니다: ${composersError.message}` };
    }
  }

  if (arrangers.value.length > 0) {
    const { error: arrangersError } = await supabase.from("arrangers").insert(
      arrangers.value.map((entry, index) => ({
        song_id: song.id,
        artist_id: arrangerArtistIds[index],
        credit_order: entry.order,
      })),
    );
    if (arrangersError) {
      return { error: `편곡자 저장에 실패했습니다: ${arrangersError.message}` };
    }
  }

  revalidatePath("/admin/songs");
  redirect("/admin/songs");
}

export async function updateSong(
  id: string,
  _prevState: SongFormState,
  formData: FormData,
): Promise<SongFormState> {
  const parsed = parseSongForm(formData);
  if (!parsed.ok) return { error: parsed.error };

  const supabase = await createClient();

  const resolvedCategory = await resolveOptionalCategoryId(supabase, {
    newName: parsed.newCategoryName,
    newClassification: parsed.newCategoryClassification,
  });
  if (!resolvedCategory.ok) return { error: resolvedCategory.error };
  const categoryIds = [
    ...parsed.categoryIds,
    ...(resolvedCategory.id ? [resolvedCategory.id] : []),
  ];

  const { error } = await supabase
    .from("songs")
    .update(parsed.value)
    .eq("id", id);

  if (error) {
    return { error: `저장에 실패했습니다: ${error.message}` };
  }

  const categoriesSynced = await syncSongCategories(supabase, id, categoryIds);
  if (!categoriesSynced.ok) return { error: categoriesSynced.error };

  const attributesSynced = await syncSongAttributes(supabase, id, parsed.scores);
  if (!attributesSynced.ok) return { error: attributesSynced.error };

  revalidatePath("/admin/songs");
  redirect("/admin/songs");
}

export async function deleteSong(id: string) {
  const supabase = await createClient();
  await supabase.from("songs").delete().eq("id", id);
  revalidatePath("/admin/songs");
  redirect("/admin/songs");
}
