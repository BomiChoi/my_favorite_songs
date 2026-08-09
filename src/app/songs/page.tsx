import Link from "next/link";

import { toggleSongFavorite } from "@/app/actions";
import { FavoriteButton } from "@/app/favorite-button";
import { getPage, paginate, Pagination } from "@/app/pagination";
import { SortableTh, sortByField, toParamsRecord, type SortDir } from "@/app/sortable-th";
import { SONG_KEY_OPTIONS } from "@/lib/labels";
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
  const categoryFilter =
    typeof params.category === "string" ? params.category : "";
  const titleOnly = params.title_only === "on";
  const showDuplicates = params.dup === "on";
  const albumFilter = typeof params.album === "string" ? params.album : "";
  const lyricsQ = typeof params.lyrics === "string" ? params.lyrics.trim() : "";
  const songKeyFilter = typeof params.song_key === "string" ? params.song_key : "";
  const sortField = typeof params.sort === "string" ? params.sort : "";
  const sortDir: SortDir =
    params.dir === "asc" || params.dir === "desc" ? params.dir : "";

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [
    { data: songs, error },
    { data: tracks },
    { data: artists },
    { data: favs },
    { data: categories },
    { data: songCategoriesRaw },
    { data: albums },
  ] = await Promise.all([
    supabase
      .from("songs")
      .select("id, title, artist_id, genre, bpm, song_key, lyrics")
      .order("title"),
    supabase
      .from("album_tracks")
      .select("song_id, album_id, is_title, track_number"),
    supabase.from("artists").select("id, name"),
    user
      ? supabase.from("song_favorites").select("song_id").eq("user_id", user.id)
      : Promise.resolve({ data: [] as { song_id: string }[] }),
    supabase
      .from("categories")
      .select("id, name, classification")
      .order("classification")
      .order("name"),
    supabase.from("song_categories").select("song_id, category_id"),
    supabase.from("albums").select("id, title, release_date"),
  ]);

  const favoritedIds = new Set((favs ?? []).map((fav) => fav.song_id));

  const artistNameById = new Map(
    (artists ?? []).map((artist) => [artist.id, artist.name]),
  );
  const categoryNameById = new Map(
    (categories ?? []).map((category) => [category.id, category.name]),
  );
  const categoryClassifications = [
    ...new Set((categories ?? []).map((category) => category.classification)),
  ];
  const categoryIdsBySongId = new Map<string, string[]>();
  const categoryNamesBySongId = new Map<string, string[]>();
  for (const row of songCategoriesRaw ?? []) {
    const ids = categoryIdsBySongId.get(row.song_id) ?? [];
    ids.push(row.category_id);
    categoryIdsBySongId.set(row.song_id, ids);
    const name = categoryNameById.get(row.category_id);
    if (name) {
      const names = categoryNamesBySongId.get(row.song_id) ?? [];
      names.push(name);
      categoryNamesBySongId.set(row.song_id, names);
    }
  }

  const titleSongIds = new Set(
    (tracks ?? []).filter((track) => track.is_title).map((track) => track.song_id),
  );
  const albumTitleById = new Map(
    (albums ?? []).map((album) => [album.id, album.title]),
  );
  const albumReleaseDateById = new Map(
    (albums ?? []).map((album) => [album.id, album.release_date]),
  );
  const tracksBySongId = new Map<
    string,
    { album_id: string; is_title: boolean; track_number: number }[]
  >();
  for (const track of tracks ?? []) {
    const list = tracksBySongId.get(track.song_id) ?? [];
    list.push({
      album_id: track.album_id,
      is_title: track.is_title,
      track_number: track.track_number,
    });
    tracksBySongId.set(track.song_id, list);
  }

  function earliestTrack(
    trackRows: { album_id: string; track_number: number }[],
  ): { album_id: string; release_date: string | null; track_number: number } | null {
    if (trackRows.length === 0) return null;
    const sorted = [...trackRows].sort((a, b) => {
      const dateA = albumReleaseDateById.get(a.album_id);
      const dateB = albumReleaseDateById.get(b.album_id);
      if (dateA && dateB) return dateA.localeCompare(dateB);
      if (dateA) return -1;
      if (dateB) return 1;
      return 0;
    });
    return {
      album_id: sorted[0].album_id,
      release_date: albumReleaseDateById.get(sorted[0].album_id) ?? null,
      track_number: sorted[0].track_number,
    };
  }

  function summarizeAlbums(
    trackRows: { album_id: string; track_number: number }[],
  ): string {
    const earliest = earliestTrack(trackRows);
    if (!earliest) return "-";
    const earliestTitle = albumTitleById.get(earliest.album_id) ?? "-";
    return trackRows.length === 1
      ? earliestTitle
      : `${earliestTitle} 외 ${trackRows.length - 1}개`;
  }

  const allSongs = songs ?? [];
  const genreOptions = [
    ...new Set(allSongs.map((song) => song.genre).filter((g): g is string => Boolean(g))),
  ].sort();
  const songArtistIds = new Set(allSongs.map((song) => song.artist_id));
  const artistOptions = (artists ?? [])
    .filter((artist) => songArtistIds.has(artist.id))
    .sort((a, b) => a.name.localeCompare(b.name));
  const albumIdsWithSongs = new Set((tracks ?? []).map((track) => track.album_id));
  const albumOptions = (albums ?? [])
    .filter((album) => albumIdsWithSongs.has(album.id))
    .sort((a, b) => a.title.localeCompare(b.title, "ko"));
  const songKeysPresent = new Set(
    allSongs.map((song) => song.song_key).filter((key): key is string => Boolean(key)),
  );
  const songKeyOptions = SONG_KEY_OPTIONS.filter((key) => songKeysPresent.has(key));

  const filteredSongs = allSongs.filter((song) => {
    if (genreFilter && song.genre !== genreFilter) return false;
    if (
      categoryFilter &&
      !(categoryIdsBySongId.get(song.id) ?? []).includes(categoryFilter)
    ) {
      return false;
    }
    if (titleOnly && !titleSongIds.has(song.id)) return false;
    if (artistFilter && song.artist_id !== artistFilter) return false;
    if (
      albumFilter &&
      !(tracksBySongId.get(song.id) ?? []).some(
        (track) => track.album_id === albumFilter,
      )
    ) {
      return false;
    }
    if (songKeyFilter && song.song_key !== songKeyFilter) return false;
    if (lyricsQ) {
      const lyrics = song.lyrics ?? "";
      if (!lyrics.toLowerCase().includes(lyricsQ.toLowerCase())) return false;
    }
    if (q) {
      const artistName = artistNameById.get(song.artist_id) ?? "";
      const haystack = `${song.title} ${artistName}`.toLowerCase();
      if (!haystack.includes(q.toLowerCase())) return false;
    }
    return true;
  });

  const hasActiveFilter = Boolean(
    q ||
      artistFilter ||
      genreFilter ||
      categoryFilter ||
      titleOnly ||
      showDuplicates ||
      albumFilter ||
      songKeyFilter ||
      lyricsQ,
  );
  const paramsRecord = toParamsRecord(params);
  const page = getPage(params);

  type DisplayRow = {
    key: string;
    song: (typeof filteredSongs)[number];
    albumDisplay: string;
    isTitle: boolean;
    releaseDate: string | null;
    albumId?: string;
    trackNumber?: number;
  };

  const displayRows: DisplayRow[] = showDuplicates
    ? filteredSongs.flatMap((song): DisplayRow[] => {
        const trackRows = tracksBySongId.get(song.id) ?? [];
        if (trackRows.length === 0) {
          return [
            {
              key: song.id,
              song,
              albumDisplay: "-",
              isTitle: false,
              releaseDate: null,
            },
          ];
        }
        return trackRows.map((track) => ({
          key: `${song.id}-${track.album_id}`,
          song,
          albumDisplay: albumTitleById.get(track.album_id) ?? "-",
          isTitle: track.is_title,
          releaseDate: albumReleaseDateById.get(track.album_id) ?? null,
          albumId: track.album_id,
          trackNumber: track.track_number,
        }));
      })
    : filteredSongs.map((song): DisplayRow => {
        const trackRows = tracksBySongId.get(song.id) ?? [];
        const earliest = earliestTrack(trackRows);
        return {
          key: song.id,
          song,
          albumDisplay: summarizeAlbums(trackRows),
          isTitle: titleSongIds.has(song.id),
          releaseDate: earliest?.release_date ?? null,
          albumId: earliest?.album_id,
          trackNumber: earliest?.track_number,
        };
      });

  // Default to newest-release-first when no explicit column sort is chosen,
  // with same-album songs ordered by track number; sortByField no-ops
  // without a sortField, so this ordering passes through.
  const defaultOrderedRows = sortField
    ? displayRows
    : [...displayRows].sort((a, b) => {
        if (a.releaseDate && b.releaseDate && a.releaseDate !== b.releaseDate) {
          return b.releaseDate.localeCompare(a.releaseDate);
        }
        if (a.releaseDate && !b.releaseDate) return -1;
        if (!a.releaseDate && b.releaseDate) return 1;
        if (a.albumId && b.albumId && a.albumId === b.albumId) {
          return (a.trackNumber ?? 0) - (b.trackNumber ?? 0);
        }
        return 0;
      });

  // Sort on the same text shown on screen, including the multi-value album
  // and category columns (comma-joined display strings), not raw ids.
  const sortedRows = sortByField(defaultOrderedRows, sortField, sortDir, (row, field) => {
    switch (field) {
      case "title":
        return row.song.title;
      case "artist":
        return artistNameById.get(row.song.artist_id) ?? "";
      case "genre":
        return row.song.genre;
      case "bpm":
        return row.song.bpm;
      case "song_key":
        return row.song.song_key;
      case "album":
        return row.albumDisplay;
      case "release_date":
        return row.releaseDate;
      case "category":
        return (categoryNamesBySongId.get(row.song.id) ?? []).join(", ");
      default:
        return null;
    }
  });

  const pagedRows = paginate(sortedRows, page);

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
            htmlFor="album"
            className="text-sm text-zinc-700 dark:text-zinc-300"
          >
            앨범
          </label>
          <select
            id="album"
            name="album"
            defaultValue={albumFilter}
            className={inputClass}
          >
            <option value="">전체</option>
            {albumOptions.map((album) => (
              <option key={album.id} value={album.id}>
                {album.title}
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
            htmlFor="category"
            className="text-sm text-zinc-700 dark:text-zinc-300"
          >
            카테고리
          </label>
          <select
            id="category"
            name="category"
            defaultValue={categoryFilter}
            className={inputClass}
          >
            <option value="">전체</option>
            {categoryClassifications.map((classification) => (
              <optgroup key={classification} label={classification}>
                {(categories ?? [])
                  .filter((category) => category.classification === classification)
                  .map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label
            htmlFor="song_key"
            className="text-sm text-zinc-700 dark:text-zinc-300"
          >
            조성
          </label>
          <select
            id="song_key"
            name="song_key"
            defaultValue={songKeyFilter}
            className={inputClass}
          >
            <option value="">전체</option>
            {songKeyOptions.map((key) => (
              <option key={key} value={key}>
                {key}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="lyrics" className="text-sm text-zinc-700 dark:text-zinc-300">
            가사
          </label>
          <input
            id="lyrics"
            name="lyrics"
            type="text"
            placeholder="가사 검색"
            defaultValue={lyricsQ}
            className={inputClass}
          />
        </div>
        <label className="flex items-center gap-1 pb-2 text-sm text-zinc-700 dark:text-zinc-300">
          <input type="checkbox" name="title_only" defaultChecked={titleOnly} />
          타이틀곡만
        </label>
        <label className="flex items-center gap-1 pb-2 text-sm text-zinc-700 dark:text-zinc-300">
          <input type="checkbox" name="dup" defaultChecked={showDuplicates} />
          여러 앨범에 수록된 곡 중복 표시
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
        <table className="w-full max-w-6xl border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
              <th className="py-2 pr-4 font-medium"></th>
              <SortableTh
                label="곡 제목"
                field="title"
                sortField={sortField}
                sortDir={sortDir}
                basePath="/songs"
                params={paramsRecord}
                className="pr-4"
              />
              <SortableTh
                label="아티스트"
                field="artist"
                sortField={sortField}
                sortDir={sortDir}
                basePath="/songs"
                params={paramsRecord}
                className="pr-4"
              />
              <SortableTh
                label="앨범"
                field="album"
                sortField={sortField}
                sortDir={sortDir}
                basePath="/songs"
                params={paramsRecord}
                className="pr-4"
              />
              <SortableTh
                label="발매일"
                field="release_date"
                sortField={sortField}
                sortDir={sortDir}
                basePath="/songs"
                params={paramsRecord}
                className="pr-4"
              />
              <SortableTh
                label="장르"
                field="genre"
                sortField={sortField}
                sortDir={sortDir}
                basePath="/songs"
                params={paramsRecord}
                className="pr-4"
              />
              <SortableTh
                label="조성"
                field="song_key"
                sortField={sortField}
                sortDir={sortDir}
                basePath="/songs"
                params={paramsRecord}
                className="pr-4"
              />
              <SortableTh
                label="카테고리"
                field="category"
                sortField={sortField}
                sortDir={sortDir}
                basePath="/songs"
                params={paramsRecord}
                className="pr-4"
              />
              <SortableTh
                label="BPM"
                field="bpm"
                sortField={sortField}
                sortDir={sortDir}
                basePath="/songs"
                params={paramsRecord}
                className="pr-4"
              />
            </tr>
          </thead>
          <tbody>
            {pagedRows.map((row) => (
              <tr
                key={row.key}
                className="border-b border-zinc-100 dark:border-zinc-900"
              >
                <td className="py-2 pr-4">
                  <FavoriteButton
                    isFavorited={favoritedIds.has(row.song.id)}
                    isLoggedIn={Boolean(user)}
                    toggleAction={toggleSongFavorite.bind(
                      null,
                      row.song.id,
                      favoritedIds.has(row.song.id),
                    )}
                  />
                </td>
                <td className="py-2 pr-4">
                  <Link
                    href={
                      row.albumId
                        ? `/songs/${row.song.id}?album=${row.albumId}`
                        : `/songs/${row.song.id}`
                    }
                    className="text-black hover:underline dark:text-zinc-50"
                  >
                    {row.song.title}
                  </Link>
                  {row.isTitle ? (
                    <span className="ml-2 rounded bg-black px-1.5 py-0.5 text-xs text-white dark:bg-white dark:text-black">
                      타이틀
                    </span>
                  ) : null}
                </td>
                <td className="py-2 pr-4 text-zinc-600 dark:text-zinc-400">
                  <Link
                    href={`/artists/${row.song.artist_id}`}
                    className="hover:underline"
                  >
                    {artistNameById.get(row.song.artist_id) ?? "-"}
                  </Link>
                </td>
                <td className="py-2 pr-4 text-zinc-600 dark:text-zinc-400">
                  {row.albumDisplay}
                </td>
                <td className="py-2 pr-4 text-zinc-600 dark:text-zinc-400">
                  {row.releaseDate ?? "-"}
                </td>
                <td className="py-2 pr-4 text-zinc-600 dark:text-zinc-400">
                  {row.song.genre ?? "-"}
                </td>
                <td className="py-2 pr-4 text-zinc-600 dark:text-zinc-400">
                  {row.song.song_key ?? "-"}
                </td>
                <td className="py-2 pr-4 text-zinc-600 dark:text-zinc-400">
                  {(categoryNamesBySongId.get(row.song.id) ?? []).join(", ") ||
                    "-"}
                </td>
                <td className="py-2 pr-4 text-zinc-600 dark:text-zinc-400">
                  {row.song.bpm ?? "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {sortedRows.length > 0 ? (
        <Pagination
          page={page}
          total={sortedRows.length}
          basePath="/songs"
          params={paramsRecord}
        />
      ) : null}
    </div>
  );
}
