"use server";

import { createClient } from "@/lib/supabase/server";

export type LyricsQuizQuestion = {
  songId: string;
  lyricLine: string;
};

export type LyricsQuizAnswer = {
  songTitle: string;
  artistName: string;
  albumTitle: string | null;
  songHref: string;
};

const MIN_LYRIC_LINE_LENGTH = 10;

// 괄호로만 된 구성 표시줄([Verse 1], (Chorus) 등)은 곡을 유추할 정보가
// 없어 퀴즈 문제로 쓰지 않는다. 너무 짧은 줄도 단서가 부족해 제외한다.
function extractQuizLines(lyrics: string): string[] {
  return lyrics
    .split("\n")
    .map((line) => line.trim())
    .filter(
      (line) =>
        line.length >= MIN_LYRIC_LINE_LENGTH && !/^[[(].*[\])]$/.test(line),
    );
}

export async function getRandomLyricsQuizQuestion(
  excludeSongId?: string,
): Promise<LyricsQuizQuestion | null> {
  const supabase = await createClient();
  const { data: songs } = await supabase
    .from("songs")
    .select("id, lyrics")
    .not("lyrics", "is", null);

  const quizzable = (songs ?? [])
    .map((song) => ({ id: song.id, lines: extractQuizLines(song.lyrics ?? "") }))
    .filter((song) => song.lines.length > 0);

  if (quizzable.length === 0) return null;

  // 바로 전과 같은 곡이 다시 나오지 않도록 하되, 퀴즈 낼 곡이 하나뿐이면
  // 그 곡을 다시 낸다.
  const pool = quizzable.filter((song) => song.id !== excludeSongId);
  const candidates = pool.length > 0 ? pool : quizzable;
  const song = candidates[Math.floor(Math.random() * candidates.length)];

  return {
    songId: song.id,
    lyricLine: song.lines[Math.floor(Math.random() * song.lines.length)],
  };
}

export async function getLyricsQuizAnswer(
  songId: string,
): Promise<LyricsQuizAnswer | null> {
  const supabase = await createClient();
  const { data: song } = await supabase
    .from("songs")
    .select("id, title, artist_id")
    .eq("id", songId)
    .single();

  if (!song) return null;

  const [{ data: artist }, { data: tracksRaw }] = await Promise.all([
    supabase.from("artists").select("name").eq("id", song.artist_id).single(),
    supabase.from("album_tracks").select("album_id").eq("song_id", songId),
  ]);

  const albumIds = (tracksRaw ?? []).map((track) => track.album_id);
  const { data: albumsRaw } = albumIds.length
    ? await supabase
        .from("albums")
        .select("id, title, release_date")
        .in("id", albumIds)
    : { data: [] };

  // 곡 상세 화면과 같은 기준으로, 가장 먼저 발매된 앨범을 대표 앨범으로 쓴다.
  const mainAlbum = (albumsRaw ?? []).sort((a, b) => {
    if (a.release_date && b.release_date) {
      return a.release_date.localeCompare(b.release_date);
    }
    if (a.release_date) return -1;
    if (b.release_date) return 1;
    return 0;
  })[0];

  return {
    songTitle: song.title,
    artistName: artist?.name ?? "-",
    albumTitle: mainAlbum?.title ?? null,
    songHref: mainAlbum
      ? `/songs/${song.id}?album=${mainAlbum.id}`
      : `/songs/${song.id}`,
  };
}
