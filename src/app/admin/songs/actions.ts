"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

type SongSeason = Database["public"]["Enums"]["song_season"];

export type SongFormState = { error: string | null };

type ParsedSong =
  | {
      ok: true;
      value: {
        title: string;
        lyrics: string | null;
        song_key: string | null;
        bpm: number | null;
        genre: string | null;
        season: SongSeason | null;
        refreshing_dark_score: number | null;
        exciting_wistful_score: number | null;
      };
    }
  | { ok: false; error: string };

function asNullableString(value: FormDataEntryValue | null): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function parseScore(
  raw: FormDataEntryValue | null,
  label: string,
): { ok: true; value: number | null } | { ok: false; error: string } {
  if (typeof raw !== "string" || !raw.trim()) return { ok: true, value: null };
  const num = Number(raw);
  if (!Number.isInteger(num) || num < -50 || num > 50) {
    return { ok: false, error: `${label}는 -50에서 50 사이의 정수여야 합니다.` };
  }
  return { ok: true, value: num };
}

function parseSongForm(formData: FormData): ParsedSong {
  const title = formData.get("title");
  const bpmRaw = formData.get("bpm");
  const seasonRaw = formData.get("season");

  if (typeof title !== "string" || !title.trim()) {
    return { ok: false, error: "곡 제목을 입력해주세요." };
  }

  let bpm: number | null = null;
  if (typeof bpmRaw === "string" && bpmRaw.trim()) {
    const parsedBpm = Number(bpmRaw);
    if (!Number.isInteger(parsedBpm) || parsedBpm <= 0) {
      return { ok: false, error: "BPM은 양의 정수여야 합니다." };
    }
    bpm = parsedBpm;
  }

  let season: SongSeason | null = null;
  if (typeof seasonRaw === "string" && seasonRaw) {
    if (!["spring", "summer", "fall", "winter"].includes(seasonRaw)) {
      return { ok: false, error: "계절 값이 올바르지 않습니다." };
    }
    season = seasonRaw as SongSeason;
  }

  const refreshing = parseScore(
    formData.get("refreshing_dark_score"),
    "청량-다크 점수",
  );
  if (!refreshing.ok) return refreshing;

  const exciting = parseScore(
    formData.get("exciting_wistful_score"),
    "신남-아련 점수",
  );
  if (!exciting.ok) return exciting;

  return {
    ok: true,
    value: {
      title: title.trim(),
      lyrics: asNullableString(formData.get("lyrics")),
      song_key: asNullableString(formData.get("song_key")),
      bpm,
      genre: asNullableString(formData.get("genre")),
      season,
      refreshing_dark_score: refreshing.value,
      exciting_wistful_score: exciting.value,
    },
  };
}

export async function createSong(
  _prevState: SongFormState,
  formData: FormData,
): Promise<SongFormState> {
  const parsed = parseSongForm(formData);
  if (!parsed.ok) return { error: parsed.error };

  const supabase = await createClient();
  const { error } = await supabase.from("songs").insert(parsed.value);

  if (error) {
    return { error: `저장에 실패했습니다: ${error.message}` };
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
  const { error } = await supabase
    .from("songs")
    .update(parsed.value)
    .eq("id", id);

  if (error) {
    return { error: `저장에 실패했습니다: ${error.message}` };
  }

  revalidatePath("/admin/songs");
  redirect("/admin/songs");
}

export async function deleteSong(id: string) {
  const supabase = await createClient();
  await supabase.from("songs").delete().eq("id", id);
  revalidatePath("/admin/songs");
  redirect("/admin/songs");
}
