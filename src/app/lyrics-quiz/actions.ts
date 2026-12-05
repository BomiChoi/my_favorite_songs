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

export type LyricsQuizArtist = {
  id: string;
  name: string;
};

export type LyricsQuizFilterOptions = {
  artists: LyricsQuizArtist[];
  // 발매국가 목록. 빈 문자열은 발매국가가 없는 곡(미지정)을 뜻한다.
  countries: string[];
};

export type LyricsQuizQuestionFilter = {
  excludeSongIds?: string[];
  // 주지 않으면 해당 조건으로 거르지 않는다(전체 선택).
  artistIds?: string[];
  countries?: string[];
};

type QuizSong = {
  id: string;
  artistId: string;
  lines: string[];
  countries: Set<string>;
};

// 곡의 발매국가는 수록 앨범들의 발매국가로 정한다. 앨범이 없거나 발매국가가
// 비어 있는 앨범에 수록된 경우는 미지정("")으로 본다.
async function loadQuizSongs(artistIds?: string[]): Promise<QuizSong[]> {
  const supabase = await createClient();
  let songQuery = supabase
    .from("songs")
    .select("id, artist_id, lyrics")
    .not("lyrics", "is", null);
  if (artistIds) songQuery = songQuery.in("artist_id", artistIds);

  const [{ data: songs }, { data: tracks }, { data: albums }] =
    await Promise.all([
      songQuery,
      supabase.from("album_tracks").select("song_id, album_id"),
      supabase.from("albums").select("id, country"),
    ]);

  const countryByAlbumId = new Map(
    (albums ?? []).map((album) => [album.id, album.country?.trim() ?? ""]),
  );
  const countriesBySongId = new Map<string, Set<string>>();
  for (const track of tracks ?? []) {
    const set = countriesBySongId.get(track.song_id) ?? new Set<string>();
    set.add(countryByAlbumId.get(track.album_id) ?? "");
    countriesBySongId.set(track.song_id, set);
  }

  return (songs ?? [])
    .map((song) => ({
      id: song.id,
      artistId: song.artist_id,
      lines: extractQuizLines(song.lyrics ?? ""),
      countries: countriesBySongId.get(song.id) ?? new Set([""]),
    }))
    .filter((song) => song.lines.length > 0);
}

// 퀴즈로 낼 수 있는 곡(가사에 쓸 만한 줄이 있는 곡)이 하나라도 있는
// 아티스트와 발매국가만 선택지로 보여준다.
export async function getLyricsQuizFilterOptions(): Promise<LyricsQuizFilterOptions> {
  const supabase = await createClient();
  const [quizSongs, { data: artists }] = await Promise.all([
    loadQuizSongs(),
    supabase.from("artists").select("id, name"),
  ]);

  const artistIds = new Set(quizSongs.map((song) => song.artistId));
  const countries = new Set(quizSongs.flatMap((song) => [...song.countries]));

  return {
    artists: (artists ?? [])
      .filter((artist) => artistIds.has(artist.id))
      .sort((a, b) => a.name.localeCompare(b.name)),
    // 미지정은 맨 뒤에 둔다.
    countries: [...countries].sort((a, b) => {
      if (!a) return 1;
      if (!b) return -1;
      return a.localeCompare(b);
    }),
  };
}

export async function getRandomLyricsQuizQuestion(
  filter: LyricsQuizQuestionFilter = {},
): Promise<LyricsQuizQuestion | null> {
  const { excludeSongIds = [], artistIds, countries } = filter;
  if (artistIds?.length === 0 || countries?.length === 0) return null;

  const countrySet = countries ? new Set(countries) : null;
  const quizzable = (await loadQuizSongs(artistIds)).filter(
    (song) =>
      !countrySet || [...song.countries].some((country) => countrySet.has(country)),
  );

  if (quizzable.length === 0) return null;

  // 이미 낸 곡은 다시 내지 않되, 조건에 맞는 곡을 다 냈으면 다시 낸다.
  const excluded = new Set(excludeSongIds);
  const pool = quizzable.filter((song) => !excluded.has(song.id));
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
