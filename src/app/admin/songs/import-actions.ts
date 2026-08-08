"use server";

import ExcelJS from "exceljs";
import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { isYoutubeUrl } from "@/lib/youtube";

import { syncSongAttributes, syncSongCategories } from "./actions";

export type ImportState = {
  status: "idle" | "done";
  successCount: number;
  errors: string[];
};

const RESERVED_COLUMNS = new Set([
  "곡ID",
  "제목",
  "아티스트",
  "앨범",
  "조성",
  "BPM",
  "장르",
  "카테고리",
  "작사",
  "작곡",
  "편곡",
  "가사",
  "뮤직비디오",
  "비고",
]);

type CreditTable = "lyricists" | "composers" | "arrangers";

// "정규 1집:3" -> { title: "정규 1집", order: 3 }; "정규 1집" -> { title: "정규 1집", order: null }.
// Splits on the LAST colon so album titles that happen to contain one still
// parse correctly (the suffix only counts as an order when it's a positive integer).
function parseAlbumEntry(raw: string): { title: string; order: number | null } {
  const trimmed = raw.trim();
  const lastColon = trimmed.lastIndexOf(":");
  if (lastColon === -1) return { title: trimmed, order: null };
  const titlePart = trimmed.slice(0, lastColon).trim();
  const orderPart = trimmed.slice(lastColon + 1).trim();
  const orderNum = Number(orderPart);
  if (titlePart && Number.isInteger(orderNum) && orderNum > 0) {
    return { title: titlePart, order: orderNum };
  }
  return { title: trimmed, order: null };
}

// "계절:여름" -> { classification: "계절", name: "여름" }; missing colon or an
// empty half returns null (category rows require both parts to auto-register).
function parseCategoryEntry(
  raw: string,
): { classification: string; name: string } | null {
  const idx = raw.indexOf(":");
  if (idx <= 0 || idx >= raw.length - 1) return null;
  const classification = raw.slice(0, idx).trim();
  const name = raw.slice(idx + 1).trim();
  return classification && name ? { classification, name } : null;
}

function cellToString(value: ExcelJS.CellValue): string {
  if (value == null) return "";
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "object") {
    if ("richText" in value) {
      return value.richText.map((part) => part.text).join("");
    }
    if ("result" in value) {
      return String(value.result ?? "");
    }
    if ("text" in value) {
      return String(value.text ?? "");
    }
    return "";
  }
  return String(value).trim();
}

export async function importSongsFromExcel(
  _prevState: ImportState,
  formData: FormData,
): Promise<ImportState> {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { status: "done", successCount: 0, errors: ["파일을 선택해주세요."] };
  }

  const buffer = await file.arrayBuffer();
  const workbook = new ExcelJS.Workbook();
  try {
    await workbook.xlsx.load(buffer);
  } catch {
    return { status: "done", successCount: 0, errors: ["엑셀 파일을 읽을 수 없습니다."] };
  }

  const sheet = workbook.worksheets[0];
  if (!sheet) {
    return { status: "done", successCount: 0, errors: ["시트를 찾을 수 없습니다."] };
  }

  const headerByCol = new Map<number, string>();
  sheet.getRow(1).eachCell((cell, colNumber) => {
    headerByCol.set(colNumber, cellToString(cell.value));
  });

  const rows: { rowNumber: number; values: Record<string, string> }[] = [];
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const values: Record<string, string> = {};
    row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      const header = headerByCol.get(colNumber);
      if (!header) return;
      values[header] = cellToString(cell.value);
    });
    rows.push({ rowNumber, values });
  });

  if (rows.length === 0) {
    return { status: "done", successCount: 0, errors: ["업로드할 데이터가 없습니다."] };
  }

  const supabase = await createClient();

  const [
    { data: artists },
    { data: categories },
    { data: attributes },
    { data: albums },
    { data: albumTracksRaw },
  ] = await Promise.all([
    supabase.from("artists").select("id, name"),
    supabase.from("categories").select("id, name, classification"),
    supabase.from("attributes").select("id, name"),
    supabase.from("albums").select("id, title"),
    supabase.from("album_tracks").select("song_id, album_id, track_number"),
  ]);

  const artistIdByName = new Map((artists ?? []).map((a) => [a.name, a.id]));
  const categoryIdByKey = new Map(
    (categories ?? []).map((c) => [`${c.classification}:${c.name}`, c.id]),
  );
  const albumIdByTitle = new Map((albums ?? []).map((a) => [a.title, a.id]));

  const errors: string[] = [];

  // New attribute columns (any header not one of the fixed fields and not an
  // already-known attribute name) get registered automatically.
  const attributeList = attributes ? [...attributes] : [];
  const existingAttributeNames = new Set(attributeList.map((a) => a.name));
  const headerNames = [...new Set(headerByCol.values())];
  for (const name of headerNames) {
    if (!name || RESERVED_COLUMNS.has(name) || existingAttributeNames.has(name)) {
      continue;
    }
    const { data, error } = await supabase
      .from("attributes")
      .insert({ name })
      .select("id, name")
      .single();
    if (!error && data) {
      attributeList.push(data);
      existingAttributeNames.add(name);
    } else if (error) {
      errors.push(`속성 "${name}" 자동 등록에 실패했습니다: ${error.message}`);
    }
  }

  // Existing album_tracks, used both to diff each song's target album set
  // and to hand out non-colliding track numbers for newly-added links.
  const existingTracksBySongId = new Map<
    string,
    { album_id: string; track_number: number }[]
  >();
  const nextTrackNumberByAlbumId = new Map<string, number>();
  for (const track of albumTracksRaw ?? []) {
    const list = existingTracksBySongId.get(track.song_id) ?? [];
    list.push({ album_id: track.album_id, track_number: track.track_number });
    existingTracksBySongId.set(track.song_id, list);
    const currentMax = nextTrackNumberByAlbumId.get(track.album_id) ?? 1;
    nextTrackNumberByAlbumId.set(
      track.album_id,
      Math.max(currentMax, track.track_number + 1),
    );
  }

  async function syncSongAlbums(
    songId: string,
    entries: { albumId: string; order: number | null }[],
  ): Promise<{ ok: true; warnings: string[] } | { ok: false; error: string }> {
    const existing = existingTracksBySongId.get(songId) ?? [];
    const existingByAlbumId = new Map(existing.map((t) => [t.album_id, t]));
    const targetAlbumIds = new Set(entries.map((e) => e.albumId));
    const warnings: string[] = [];

    // Detach albums no longer listed for this song.
    const toRemove = existing.filter((t) => !targetAlbumIds.has(t.album_id));
    if (toRemove.length > 0) {
      const { error } = await supabase
        .from("album_tracks")
        .delete()
        .eq("song_id", songId)
        .in(
          "album_id",
          toRemove.map((t) => t.album_id),
        );
      if (error) {
        return { ok: false, error: `앨범 연결 저장에 실패했습니다: ${error.message}` };
      }
    }

    const finalTracks: { album_id: string; track_number: number }[] = [];

    for (const entry of entries) {
      const existingTrack = existingByAlbumId.get(entry.albumId);

      if (existingTrack) {
        // Already linked: only touch the track number if an order was given
        // and it actually differs, otherwise leave the existing order as-is.
        if (entry.order != null && entry.order !== existingTrack.track_number) {
          const { error } = await supabase
            .from("album_tracks")
            .update({ track_number: entry.order })
            .eq("song_id", songId)
            .eq("album_id", entry.albumId);
          if (error) {
            warnings.push(
              `트랙 번호를 ${entry.order}(으)로 바꾸지 못해 기존 번호(${existingTrack.track_number})를 유지했습니다 (이미 사용 중인 번호일 수 있어요).`,
            );
            finalTracks.push({
              album_id: entry.albumId,
              track_number: existingTrack.track_number,
            });
          } else {
            finalTracks.push({ album_id: entry.albumId, track_number: entry.order });
          }
        } else {
          finalTracks.push({
            album_id: entry.albumId,
            track_number: existingTrack.track_number,
          });
        }
        continue;
      }

      // New link.
      const requestedNumber =
        entry.order ?? nextTrackNumberByAlbumId.get(entry.albumId) ?? 1;
      const { error } = await supabase.from("album_tracks").insert({
        song_id: songId,
        album_id: entry.albumId,
        track_number: requestedNumber,
        is_title: false,
      });
      if (!error) {
        nextTrackNumberByAlbumId.set(
          entry.albumId,
          Math.max(nextTrackNumberByAlbumId.get(entry.albumId) ?? 1, requestedNumber + 1),
        );
        finalTracks.push({ album_id: entry.albumId, track_number: requestedNumber });
        continue;
      }

      if (entry.order == null) {
        return { ok: false, error: `앨범 연결 저장에 실패했습니다: ${error.message}` };
      }

      // Requested track number was already taken; fall back to the next
      // available slot in that album instead of failing the whole row.
      const fallbackNumber = nextTrackNumberByAlbumId.get(entry.albumId) ?? 1;
      const { error: fallbackError } = await supabase.from("album_tracks").insert({
        song_id: songId,
        album_id: entry.albumId,
        track_number: fallbackNumber,
        is_title: false,
      });
      if (fallbackError) {
        return { ok: false, error: `앨범 연결 저장에 실패했습니다: ${fallbackError.message}` };
      }
      nextTrackNumberByAlbumId.set(entry.albumId, fallbackNumber + 1);
      finalTracks.push({ album_id: entry.albumId, track_number: fallbackNumber });
      warnings.push(
        `트랙 번호 ${entry.order}은(는) 이미 사용 중이라 ${fallbackNumber}번으로 대신 등록했습니다.`,
      );
    }

    existingTracksBySongId.set(songId, finalTracks);
    return { ok: true, warnings };
  }

  async function syncSongCredits(
    table: CreditTable,
    songId: string,
    artistIds: string[],
  ): Promise<{ ok: true } | { ok: false; error: string }> {
    const { error: deleteError } = await supabase
      .from(table)
      .delete()
      .eq("song_id", songId);
    if (deleteError) {
      return { ok: false, error: `크레딧 저장에 실패했습니다: ${deleteError.message}` };
    }
    if (artistIds.length > 0) {
      const { error } = await supabase.from(table).insert(
        artistIds.map((artistId, index) => ({
          song_id: songId,
          artist_id: artistId,
          credit_order: index + 1,
        })),
      );
      if (error) {
        return { ok: false, error: `크레딧 저장에 실패했습니다: ${error.message}` };
      }
    }
    return { ok: true };
  }

  // Auto-register lookups: a name/title/classification+name that doesn't
  // already exist gets created on the fly (and cached so repeats within the
  // same upload reuse it instead of inserting duplicates).
  async function resolveArtistId(
    name: string,
    newArtistType: "solo" | "other",
  ): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
    const existing = artistIdByName.get(name);
    if (existing) return { ok: true, id: existing };
    const { data, error } = await supabase
      .from("artists")
      .insert({ name, type: newArtistType })
      .select("id")
      .single();
    if (error || !data) {
      return {
        ok: false,
        error: `아티스트 "${name}" 자동 등록에 실패했습니다: ${error?.message ?? "알 수 없는 오류"}`,
      };
    }
    artistIdByName.set(name, data.id);
    return { ok: true, id: data.id };
  }

  async function resolveAlbumId(
    title: string,
    artistId: string,
  ): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
    const existing = albumIdByTitle.get(title);
    if (existing) return { ok: true, id: existing };
    const { data, error } = await supabase
      .from("albums")
      .insert({ title, artist_id: artistId, album_type: "미정" })
      .select("id")
      .single();
    if (error || !data) {
      return {
        ok: false,
        error: `앨범 "${title}" 자동 등록에 실패했습니다: ${error?.message ?? "알 수 없는 오류"}`,
      };
    }
    albumIdByTitle.set(title, data.id);
    return { ok: true, id: data.id };
  }

  async function resolveCategoryId(
    classification: string,
    name: string,
  ): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
    const key = `${classification}:${name}`;
    const existing = categoryIdByKey.get(key);
    if (existing) return { ok: true, id: existing };
    const { data, error } = await supabase
      .from("categories")
      .insert({ classification, name })
      .select("id")
      .single();
    if (error || !data) {
      return {
        ok: false,
        error: `카테고리 "${key}" 자동 등록에 실패했습니다: ${error?.message ?? "알 수 없는 오류"}`,
      };
    }
    categoryIdByKey.set(key, data.id);
    return { ok: true, id: data.id };
  }

  async function resolveCreditColumn(
    raw: string,
  ): Promise<{ artistIds: string[]; errors: string[] }> {
    const artistIds: string[] = [];
    const creditErrors: string[] = [];
    for (const part of raw
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean)) {
      const resolved = await resolveArtistId(part, "other");
      if (resolved.ok) {
        if (!artistIds.includes(resolved.id)) artistIds.push(resolved.id);
      } else {
        creditErrors.push(resolved.error);
      }
    }
    return { artistIds, errors: creditErrors };
  }

  let successCount = 0;

  for (const { rowNumber, values } of rows) {
    const label = `${rowNumber}행`;

    const title = (values["제목"] ?? "").trim();
    if (!title) {
      errors.push(`${label}: 제목이 없어 건너뛰었습니다.`);
      continue;
    }

    const artistName = (values["아티스트"] ?? "").trim();
    if (!artistName) {
      errors.push(`${label}: 아티스트가 없어 건너뛰었습니다.`);
      continue;
    }
    const resolvedArtist = await resolveArtistId(artistName, "solo");
    if (!resolvedArtist.ok) {
      errors.push(`${label}: ${resolvedArtist.error}`);
      continue;
    }
    const artistId = resolvedArtist.id;

    const bpmRaw = (values["BPM"] ?? "").trim();
    let bpm: number | null = null;
    if (bpmRaw) {
      const parsedBpm = Number(bpmRaw);
      if (!Number.isFinite(parsedBpm) || parsedBpm <= 0) {
        errors.push(`${label}: BPM 값이 올바르지 않아 건너뛰었습니다.`);
        continue;
      }
      bpm = parsedBpm;
    }

    let hasScoreError = false;
    const scores: { attributeId: string; score: number }[] = [];
    for (const attribute of attributeList) {
      const raw = (values[attribute.name] ?? "").trim();
      if (!raw) continue;
      const num = Number(raw);
      if (!Number.isInteger(num) || num < -50 || num > 50) {
        errors.push(
          `${label}: "${attribute.name}" 점수는 -50에서 50 사이의 정수여야 합니다.`,
        );
        hasScoreError = true;
        break;
      }
      scores.push({ attributeId: attribute.id, score: num });
    }
    if (hasScoreError) continue;

    const categoryText = (values["카테고리"] ?? "").trim();
    const categoryIds: string[] = [];
    if (categoryText) {
      for (const part of categoryText
        .split(",")
        .map((entry) => entry.trim())
        .filter(Boolean)) {
        const parsed = parseCategoryEntry(part);
        if (!parsed) {
          errors.push(
            `${label}: 카테고리 "${part}" 형식이 올바르지 않아 건너뛰었습니다 ("분류:이름" 형식으로 입력해주세요).`,
          );
          continue;
        }
        const resolved = await resolveCategoryId(parsed.classification, parsed.name);
        if (resolved.ok) {
          categoryIds.push(resolved.id);
        } else {
          errors.push(`${label}: ${resolved.error}`);
        }
      }
    }

    const albumText = (values["앨범"] ?? "").trim();
    const albumEntries: { albumId: string; order: number | null }[] = [];
    if (albumText) {
      for (const part of albumText.split(",").filter((entry) => entry.trim())) {
        const { title: albumTitle, order } = parseAlbumEntry(part);
        const resolved = await resolveAlbumId(albumTitle, artistId);
        if (resolved.ok) {
          albumEntries.push({ albumId: resolved.id, order });
        } else {
          errors.push(`${label}: ${resolved.error}`);
        }
      }
    }

    const lyricists = await resolveCreditColumn((values["작사"] ?? "").trim());
    const composers = await resolveCreditColumn((values["작곡"] ?? "").trim());
    const arrangers = await resolveCreditColumn((values["편곡"] ?? "").trim());

    const musicVideoUrl = (values["뮤직비디오"] ?? "").trim() || null;
    if (musicVideoUrl && !isYoutubeUrl(musicVideoUrl)) {
      errors.push(`${label}: 뮤직비디오 링크가 올바른 유튜브 링크가 아니어서 건너뛰었습니다.`);
      continue;
    }

    const songValue = {
      title,
      artist_id: artistId,
      song_key: (values["조성"] ?? "").trim() || null,
      bpm,
      genre: (values["장르"] ?? "").trim() || null,
      lyrics: (values["가사"] ?? "").trim() || null,
      music_video_url: musicVideoUrl,
      remarks: (values["비고"] ?? "").trim() || null,
    };

    const existingId = (values["곡ID"] ?? "").trim();
    let songId = existingId;
    if (existingId) {
      const { error } = await supabase
        .from("songs")
        .update(songValue)
        .eq("id", existingId);
      if (error) {
        errors.push(`${label}: 저장에 실패했습니다 (${error.message}).`);
        continue;
      }
    } else {
      const { data, error } = await supabase
        .from("songs")
        .insert(songValue)
        .select("id")
        .single();
      if (error || !data) {
        errors.push(
          `${label}: 저장에 실패했습니다 (${error?.message ?? "알 수 없는 오류"}).`,
        );
        continue;
      }
      songId = data.id;
    }

    const categoriesSynced = await syncSongCategories(supabase, songId, categoryIds);
    if (!categoriesSynced.ok) {
      errors.push(`${label}: ${categoriesSynced.error}`);
    }

    const attributesSynced = await syncSongAttributes(supabase, songId, scores);
    if (!attributesSynced.ok) {
      errors.push(`${label}: ${attributesSynced.error}`);
    }

    const albumsSynced = await syncSongAlbums(songId, albumEntries);
    if (!albumsSynced.ok) {
      errors.push(`${label}: ${albumsSynced.error}`);
    } else if (albumsSynced.warnings.length > 0) {
      for (const warning of albumsSynced.warnings) {
        errors.push(`${label}: ${warning}`);
      }
    }

    const lyricistsSynced = await syncSongCredits("lyricists", songId, lyricists.artistIds);
    if (!lyricistsSynced.ok) {
      errors.push(`${label}: 작사 ${lyricistsSynced.error}`);
    }

    const composersSynced = await syncSongCredits("composers", songId, composers.artistIds);
    if (!composersSynced.ok) {
      errors.push(`${label}: 작곡 ${composersSynced.error}`);
    }

    const arrangersSynced = await syncSongCredits("arrangers", songId, arrangers.artistIds);
    if (!arrangersSynced.ok) {
      errors.push(`${label}: 편곡 ${arrangersSynced.error}`);
    }

    for (const err of lyricists.errors) errors.push(`${label}: 작사 ${err}`);
    for (const err of composers.errors) errors.push(`${label}: 작곡 ${err}`);
    for (const err of arrangers.errors) errors.push(`${label}: 편곡 ${err}`);

    successCount++;
  }

  revalidatePath("/admin/songs");
  revalidatePath("/admin/albums");
  revalidatePath("/admin/artists");
  revalidatePath("/admin/categories");
  revalidatePath("/songs");
  revalidatePath("/albums");
  revalidatePath("/artists");

  return { status: "done", successCount, errors };
}
