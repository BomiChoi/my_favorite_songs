import Link from "next/link";

import { SEASON_LABEL } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";

const inputClass =
  "rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-black dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50";

export default async function SongsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const artistFilter = typeof params.artist === "string" ? params.artist : "";
  const genreFilter = typeof params.genre === "string" ? params.genre : "";
  const seasonFilter = typeof params.season === "string" ? params.season : "";
  const titleOnly = params.title_only === "on";

  const supabase = await createClient();
  const [
    { data: songs, error },
    { data: tracks },
    { data: albums },
    { data: artists },
  ] = await Promise.all([
    supabase
      .from("songs")
      .select("id, title, genre, season, bpm")
      .order("title"),
    supabase.from("album_tracks").select("song_id, album_id, is_title"),
    supabase.from("albums").select("id, artist_id"),
    supabase.from("artists").select("id, name"),
  ]);

  const artistNameById = new Map(
    (artists ?? []).map((artist) => [artist.id, artist.name]),
  );
  const artistIdByAlbumId = new Map(
    (albums ?? []).map((album) => [album.id, album.artist_id]),
  );

  const artistIdsBySongId = new Map<string, Set<string>>();
  const titleSongIds = new Set<string>();
  for (const track of tracks ?? []) {
    const artistId = artistIdByAlbumId.get(track.album_id);
    if (artistId) {
      const ids = artistIdsBySongId.get(track.song_id) ?? new Set<string>();
      ids.add(artistId);
      artistIdsBySongId.set(track.song_id, ids);
    }
    if (track.is_title) {
      titleSongIds.add(track.song_id);
    }
  }
  const artistsBySongId = new Map(
    [...artistIdsBySongId.entries()].map(([songId, ids]) => [
      songId,
      [...ids]
        .map((id) => {
          const name = artistNameById.get(id);
          return name ? { id, name } : null;
        })
        .filter((entry): entry is { id: string; name: string } => entry !== null),
    ]),
  );

  const allSongs = songs ?? [];
  const genreOptions = [
    ...new Set(allSongs.map((song) => song.genre).filter((g): g is string => Boolean(g))),
  ].sort();
  const songArtistIds = new Set([...artistIdsBySongId.values()].flatMap((s) => [...s]));
  const artistOptions = (artists ?? [])
    .filter((artist) => songArtistIds.has(artist.id))
    .sort((a, b) => a.name.localeCompare(b.name));

  const filteredSongs = allSongs.filter((song) => {
    if (genreFilter && song.genre !== genreFilter) return false;
    if (seasonFilter && song.season !== seasonFilter) return false;
    if (titleOnly && !titleSongIds.has(song.id)) return false;
    if (artistFilter && !artistIdsBySongId.get(song.id)?.has(artistFilter)) {
      return false;
    }
    if (q) {
      const names = (artistsBySongId.get(song.id) ?? [])
        .map((a) => a.name)
        .join(" ");
      const haystack = `${song.title} ${names}`.toLowerCase();
      if (!haystack.includes(q.toLowerCase())) return false;
    }
    return true;
  });

  const hasActiveFilter = Boolean(
    q || artistFilter || genreFilter || seasonFilter || titleOnly,
  );

  return (
    <div className="flex flex-1 flex-col gap-6 px-6 py-8">
      <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">
        곡
      </h1>

      <form className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="q" className="text-sm text-zinc-700 dark:text-zinc-300">
            검색
          </label>
          <input
            id="q"
            name="q"
            type="text"
            placeholder="곡 제목 또는 아티스트"
            defaultValue={q}
            className={inputClass}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label
            htmlFor="artist"
            className="text-sm text-zinc-700 dark:text-zinc-300"
          >
            아티스트
          </label>
          <select
            id="artist"
            name="artist"
            defaultValue={artistFilter}
            className={inputClass}
          >
            <option value="">전체</option>
            {artistOptions.map((artist) => (
              <option key={artist.id} value={artist.id}>
                {artist.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label
            htmlFor="genre"
            className="text-sm text-zinc-700 dark:text-zinc-300"
          >
            장르
          </label>
          <select
            id="genre"
            name="genre"
            defaultValue={genreFilter}
            className={inputClass}
          >
            <option value="">전체</option>
            {genreOptions.map((genre) => (
              <option key={genre} value={genre}>
                {genre}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label
            htmlFor="season"
            className="text-sm text-zinc-700 dark:text-zinc-300"
          >
            계절
          </label>
          <select
            id="season"
            name="season"
            defaultValue={seasonFilter}
            className={inputClass}
          >
            <option value="">전체</option>
            {Object.entries(SEASON_LABEL).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <label className="flex items-center gap-1 pb-2 text-sm text-zinc-700 dark:text-zinc-300">
          <input type="checkbox" name="title_only" defaultChecked={titleOnly} />
          타이틀곡만
        </label>
        <button
          type="submit"
          className="rounded-md bg-black px-4 py-2 text-sm text-white dark:bg-white dark:text-black"
        >
          검색
        </button>
        {hasActiveFilter ? (
          <Link
            href="/songs"
            className="text-sm text-zinc-500 underline dark:text-zinc-500"
          >
            초기화
          </Link>
        ) : null}
      </form>

      {error ? (
        <p className="text-red-600 dark:text-red-400">{error.message}</p>
      ) : allSongs.length === 0 ? (
        <p className="text-zinc-500 dark:text-zinc-500">
          등록된 곡이 없습니다.
        </p>
      ) : filteredSongs.length === 0 ? (
        <p className="text-zinc-500 dark:text-zinc-500">
          조건에 맞는 곡이 없습니다.
        </p>
      ) : (
        <table className="w-full max-w-3xl border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
              <th className="py-2 font-medium">곡 제목</th>
              <th className="py-2 font-medium">아티스트</th>
              <th className="py-2 font-medium">장르</th>
              <th className="py-2 font-medium">계절</th>
              <th className="py-2 font-medium">BPM</th>
            </tr>
          </thead>
          <tbody>
            {filteredSongs.map((song) => (
              <tr
                key={song.id}
                className="border-b border-zinc-100 dark:border-zinc-900"
              >
                <td className="py-2">
                  <Link
                    href={`/songs/${song.id}`}
                    className="text-black hover:underline dark:text-zinc-50"
                  >
                    {song.title}
                  </Link>
                  {titleSongIds.has(song.id) ? (
                    <span className="ml-2 rounded bg-black px-1.5 py-0.5 text-xs text-white dark:bg-white dark:text-black">
                      타이틀
                    </span>
                  ) : null}
                </td>
                <td className="py-2 text-zinc-600 dark:text-zinc-400">
                  {(artistsBySongId.get(song.id) ?? []).length === 0
                    ? "-"
                    : (artistsBySongId.get(song.id) ?? []).map((artist, index, arr) => (
                        <span key={artist.id}>
                          <Link
                            href={`/artists/${artist.id}`}
                            className="hover:underline"
                          >
                            {artist.name}
                          </Link>
                          {index < arr.length - 1 ? ", " : null}
                        </span>
                      ))}
                </td>
                <td className="py-2 text-zinc-600 dark:text-zinc-400">
                  {song.genre ?? "-"}
                </td>
                <td className="py-2 text-zinc-600 dark:text-zinc-400">
                  {song.season ? SEASON_LABEL[song.season] : "-"}
                </td>
                <td className="py-2 text-zinc-600 dark:text-zinc-400">
                  {song.bpm ?? "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
