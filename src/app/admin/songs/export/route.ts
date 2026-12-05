import ExcelJS from "exceljs";
import { NextResponse, type NextRequest } from "next/server";

import { createClient } from "@/lib/supabase/server";

import { buildAlbumDisplay, filterAndSortSongs, parseSongListQuery } from "../song-list";

// 곡 관리 화면의 필터/정렬 조건(q, artist, genre, category, sort, dir)을 그대로 받아
// 화면과 같은 목록·순서로 내려준다.
export async function GET(request: NextRequest) {
  const listQuery = parseSongListQuery(
    (key) => request.nextUrl.searchParams.get(key) ?? undefined,
  );

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return new NextResponse("Unauthorized", { status: 401 });
  }
  const { data: profile } = await supabase
    .from("profiles")
    .select("is_admin")
    .eq("id", user.id)
    .single();
  if (!profile?.is_admin) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  const [
    { data: songs },
    { data: artists },
    { data: categories },
    { data: songCategoriesRaw },
    { data: attributes },
    { data: songAttributesRaw },
    { data: albums },
    { data: albumTracksRaw },
    { data: lyricistsRaw },
    { data: composersRaw },
    { data: arrangersRaw },
  ] = await Promise.all([
    supabase
      .from("songs")
      .select(
        "id, title, artist_id, song_key, bpm, genre, lyrics, remarks, music_video_url",
      )
      .order("title"),
    supabase.from("artists").select("id, name"),
    supabase.from("categories").select("id, name, classification"),
    supabase.from("song_categories").select("song_id, category_id"),
    supabase.from("attributes").select("id, name").order("name"),
    supabase.from("song_attributes").select("song_id, attribute_id, score"),
    supabase.from("albums").select("id, title, release_date"),
    supabase.from("album_tracks").select("song_id, album_id, track_number"),
    supabase.from("lyricists").select("song_id, artist_id, credit_order"),
    supabase.from("composers").select("song_id, artist_id, credit_order"),
    supabase.from("arrangers").select("song_id, artist_id, credit_order"),
  ]);

  const artistNameById = new Map((artists ?? []).map((a) => [a.id, a.name]));
  const categoryById = new Map((categories ?? []).map((c) => [c.id, c]));
  // 엑셀에는 "분류:이름"으로, 정렬은 화면과 같게 이름만으로 한다.
  const categoryLabelsBySongId = new Map<string, string[]>();
  const categoryNamesBySongId = new Map<string, string[]>();
  const categoryIdsBySongId = new Map<string, string[]>();
  for (const row of songCategoriesRaw ?? []) {
    const ids = categoryIdsBySongId.get(row.song_id) ?? [];
    ids.push(row.category_id);
    categoryIdsBySongId.set(row.song_id, ids);
    const category = categoryById.get(row.category_id);
    if (!category) continue;
    const labels = categoryLabelsBySongId.get(row.song_id) ?? [];
    labels.push(`${category.classification}:${category.name}`);
    categoryLabelsBySongId.set(row.song_id, labels);
    const names = categoryNamesBySongId.get(row.song_id) ?? [];
    names.push(category.name);
    categoryNamesBySongId.set(row.song_id, names);
  }

  const attributeList = attributes ?? [];
  const scoresBySongId = new Map<string, Record<string, number>>();
  for (const row of songAttributesRaw ?? []) {
    const entry = scoresBySongId.get(row.song_id) ?? {};
    entry[row.attribute_id] = row.score;
    scoresBySongId.set(row.song_id, entry);
  }

  const albumDisplayForSong = buildAlbumDisplay(albums ?? [], albumTracksRaw ?? []);

  function orderedNamesBySongId(
    rows: { song_id: string; artist_id: string; credit_order: number }[],
  ): Map<string, string[]> {
    const bySong = new Map<string, { artist_id: string; credit_order: number }[]>();
    for (const row of rows) {
      const list = bySong.get(row.song_id) ?? [];
      list.push({ artist_id: row.artist_id, credit_order: row.credit_order });
      bySong.set(row.song_id, list);
    }
    const result = new Map<string, string[]>();
    for (const [songId, entries] of bySong) {
      const sorted = [...entries].sort((a, b) => a.credit_order - b.credit_order);
      result.set(
        songId,
        sorted
          .map((entry) => artistNameById.get(entry.artist_id) ?? "")
          .filter(Boolean),
      );
    }
    return result;
  }

  const lyricistNamesBySongId = orderedNamesBySongId(lyricistsRaw ?? []);
  const composerNamesBySongId = orderedNamesBySongId(composersRaw ?? []);
  const arrangerNamesBySongId = orderedNamesBySongId(arrangersRaw ?? []);

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("곡");

  const headers = [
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
    ...attributeList.map((attribute) => attribute.name),
  ];
  sheet.addRow(headers);

  const listedSongs = filterAndSortSongs(songs ?? [], listQuery, {
    artistNameById,
    categoryIdsBySongId,
    categoryNamesBySongId,
    albumDisplayForSong,
  });

  for (const song of listedSongs) {
    const scores = scoresBySongId.get(song.id) ?? {};
    sheet.addRow([
      song.id,
      song.title,
      artistNameById.get(song.artist_id) ?? "",
      albumDisplayForSong(song.id),
      song.song_key ?? "",
      song.bpm ?? "",
      song.genre ?? "",
      (categoryLabelsBySongId.get(song.id) ?? []).join(", "),
      (lyricistNamesBySongId.get(song.id) ?? []).join(", "),
      (composerNamesBySongId.get(song.id) ?? []).join(", "),
      (arrangerNamesBySongId.get(song.id) ?? []).join(", "),
      song.lyrics ?? "",
      song.music_video_url ?? "",
      song.remarks ?? "",
      ...attributeList.map((attribute) => scores[attribute.id] ?? ""),
    ]);
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const filename = `songs_${new Date().toISOString().slice(0, 10)}.xlsx`;

  return new NextResponse(Buffer.from(buffer), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
