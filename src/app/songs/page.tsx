import Link from "next/link";

import { toggleSongFavorite } from "@/app/actions";
import { FavoriteButton } from "@/app/favorite-button";
import { SortableTh, sortByField, toParamsRecord, type SortDir } from "@/app/sortable-th";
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
    supabase.from("songs").select("id, title, artist_id, genre, bpm").order("title"),
    supabase.from("album_tracks").select("song_id, album_id, is_title"),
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
    { album_id: string; is_title: boolean }[]
  >();
  for (const track of tracks ?? []) {
    const list = tracksBySongId.get(track.song_id) ?? [];
    list.push({ album_id: track.album_id, is_title: track.is_title });
    tracksBySongId.set(track.song_id, list);
  }

  function summarizeAlbums(trackRows: { album_id: string }[]): string {
    if (trackRows.length === 0) return "-";
    const sorted = [...trackRows].sort((a, b) => {
      const dateA = albumReleaseDateById.get(a.album_id);
      const dateB = albumReleaseDateById.get(b.album_id);
      if (dateA && dateB) return dateA.localeCompare(dateB);
      if (dateA) return -1;
      if (dateB) return 1;
      return 0;
    });
    const earliestTitle = albumTitleById.get(sorted[0].album_id) ?? "-";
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
    if (q) {
      const artistName = artistNameById.get(song.artist_id) ?? "";
      const haystack = `${song.title} ${artistName}`.toLowerCase();
      if (!haystack.includes(q.toLowerCase())) return false;
    }
    return true;
  });

  const hasActiveFilter = Boolean(
    q || artistFilter || genreFilter || categoryFilter || titleOnly || showDuplicates,
  );
  const paramsRecord = toParamsRecord(params);

  type DisplayRow = {
    key: string;
    song: (typeof filteredSongs)[number];
    albumDisplay: string;
    isTitle: boolean;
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
            },
          ];
        }
        return trackRows.map((track) => ({
          key: `${song.id}-${track.album_id}`,
          song,
          albumDisplay: albumTitleById.get(track.album_id) ?? "-",
          isTitle: track.is_title,
        }));
      })
    : filteredSongs.map(
        (song): DisplayRow => ({
          key: song.id,
          song,
          albumDisplay: summarizeAlbums(tracksBySongId.get(song.id) ?? []),
          isTitle: titleSongIds.has(song.id),
        }),
      );

  // Sort on the same text shown on screen, including the multi-value album
  // and category columns (comma-joined display strings), not raw ids.
  const sortedRows = sortByField(displayRows, sortField, sortDir, (row, field) => {
    switch (field) {
      case "title":
        return row.song.title;
      case "artist":
        return artistNameById.get(row.song.artist_id) ?? "";
      case "genre":
        return row.song.genre;
      case "bpm":
        return row.song.bpm;
      case "album":
        return row.albumDisplay;
      case "category":
        return (categoryNamesBySongId.get(row.song.id) ?? []).join(", ");
      default:
        return null;
    }
  });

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
        <table className="w-full max-w-3xl border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
              <th className="py-2 font-medium"></th>
              <SortableTh
                label="곡 제목"
                field="title"
                sortField={sortField}
                sortDir={sortDir}
                basePath="/songs"
                params={paramsRecord}
              />
              <SortableTh
                label="아티스트"
                field="artist"
                sortField={sortField}
                sortDir={sortDir}
                basePath="/songs"
                params={paramsRecord}
              />
              <SortableTh
                label="앨범"
                field="album"
                sortField={sortField}
                sortDir={sortDir}
                basePath="/songs"
                params={paramsRecord}
              />
              <SortableTh
                label="장르"
                field="genre"
                sortField={sortField}
                sortDir={sortDir}
                basePath="/songs"
                params={paramsRecord}
              />
              <SortableTh
                label="카테고리"
                field="category"
                sortField={sortField}
                sortDir={sortDir}
                basePath="/songs"
                params={paramsRecord}
              />
              <SortableTh
                label="BPM"
                field="bpm"
                sortField={sortField}
                sortDir={sortDir}
                basePath="/songs"
                params={paramsRecord}
              />
            </tr>
          </thead>
          <tbody>
            {sortedRows.map((row) => (
              <tr
                key={row.key}
                className="border-b border-zinc-100 dark:border-zinc-900"
              >
                <td className="py-2">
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
                <td className="py-2">
                  <Link
                    href={`/songs/${row.song.id}`}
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
                <td className="py-2 text-zinc-600 dark:text-zinc-400">
                  <Link
                    href={`/artists/${row.song.artist_id}`}
                    className="hover:underline"
                  >
                    {artistNameById.get(row.song.artist_id) ?? "-"}
                  </Link>
                </td>
                <td className="py-2 text-zinc-600 dark:text-zinc-400">
                  {row.albumDisplay}
                </td>
                <td className="py-2 text-zinc-600 dark:text-zinc-400">
                  {row.song.genre ?? "-"}
                </td>
                <td className="py-2 text-zinc-600 dark:text-zinc-400">
                  {(categoryNamesBySongId.get(row.song.id) ?? []).join(", ") ||
                    "-"}
                </td>
                <td className="py-2 text-zinc-600 dark:text-zinc-400">
                  {row.song.bpm ?? "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
