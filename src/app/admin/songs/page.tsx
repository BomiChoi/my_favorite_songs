import Link from "next/link";

import { getPage, paginate, Pagination } from "@/app/pagination";
import { SortableTh, sortByField, toParamsRecord, type SortDir } from "@/app/sortable-th";
import { createClient } from "@/lib/supabase/server";

import { ImportExportPanel } from "./import-export-panel";

const inputClass =
  "rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-black dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50";

export default async function AdminSongsPage({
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
  const sortField = typeof params.sort === "string" ? params.sort : "";
  const sortDir: SortDir =
    params.dir === "asc" || params.dir === "desc" ? params.dir : "";

  const supabase = await createClient();
  const [
    { data: songs, error },
    { data: artists },
    { data: categories },
    { data: songCategoriesRaw },
  ] = await Promise.all([
    supabase.from("songs").select("id, title, artist_id, genre, bpm").order("title"),
    supabase.from("artists").select("id, name"),
    supabase.from("categories").select("id, name, classification").order("classification").order("name"),
    supabase.from("song_categories").select("song_id, category_id"),
  ]);

  const artistNameById = new Map(
    (artists ?? []).map((artist) => [artist.id, artist.name]),
  );
  const categoryNameById = new Map(
    (categories ?? []).map((category) => [category.id, category.name]),
  );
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

  const allSongs = songs ?? [];
  const songArtistIds = new Set(allSongs.map((song) => song.artist_id));
  const artistOptions = (artists ?? [])
    .filter((artist) => songArtistIds.has(artist.id))
    .sort((a, b) => a.name.localeCompare(b.name));
  const genreOptions = [
    ...new Set(allSongs.map((song) => song.genre).filter((g): g is string => Boolean(g))),
  ].sort();
  const categoryClassifications = [
    ...new Set((categories ?? []).map((category) => category.classification)),
  ];

  const filteredSongs = allSongs.filter((song) => {
    if (artistFilter && song.artist_id !== artistFilter) return false;
    if (genreFilter && song.genre !== genreFilter) return false;
    if (
      categoryFilter &&
      !(categoryIdsBySongId.get(song.id) ?? []).includes(categoryFilter)
    ) {
      return false;
    }
    if (q) {
      const artistName = artistNameById.get(song.artist_id) ?? "";
      const haystack = `${song.title} ${artistName}`.toLowerCase();
      if (!haystack.includes(q.toLowerCase())) return false;
    }
    return true;
  });

  const sortedSongs = sortByField(filteredSongs, sortField, sortDir, (song, field) => {
    switch (field) {
      case "title":
        return song.title;
      case "artist":
        return artistNameById.get(song.artist_id) ?? "";
      case "genre":
        return song.genre;
      case "bpm":
        return song.bpm;
      case "category":
        return (categoryNamesBySongId.get(song.id) ?? []).join(", ");
      default:
        return null;
    }
  });

  const hasActiveFilter = Boolean(q || artistFilter || genreFilter || categoryFilter);
  const paramsRecord = toParamsRecord(params);
  const page = getPage(params);
  const pagedSongs = paginate(sortedSongs, page);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">
          곡 관리
        </h1>
        <Link
          href="/admin/songs/new"
          className="rounded-md bg-black px-4 py-2 text-sm text-white dark:bg-white dark:text-black"
        >
          + 곡 추가
        </Link>
      </div>

      <ImportExportPanel />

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
        <button
          type="submit"
          className="rounded-md bg-black px-4 py-2 text-sm text-white dark:bg-white dark:text-black"
        >
          검색
        </button>
        {hasActiveFilter ? (
          <Link
            href="/admin/songs"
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
        <>
          <table className="w-full max-w-3xl border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
                <SortableTh
                  label="곡 제목"
                  field="title"
                  sortField={sortField}
                  sortDir={sortDir}
                  basePath="/admin/songs"
                  params={paramsRecord}
                />
                <SortableTh
                  label="아티스트"
                  field="artist"
                  sortField={sortField}
                  sortDir={sortDir}
                  basePath="/admin/songs"
                  params={paramsRecord}
                />
                <SortableTh
                  label="장르"
                  field="genre"
                  sortField={sortField}
                  sortDir={sortDir}
                  basePath="/admin/songs"
                  params={paramsRecord}
                />
                <SortableTh
                  label="카테고리"
                  field="category"
                  sortField={sortField}
                  sortDir={sortDir}
                  basePath="/admin/songs"
                  params={paramsRecord}
                />
                <SortableTh
                  label="BPM"
                  field="bpm"
                  sortField={sortField}
                  sortDir={sortDir}
                  basePath="/admin/songs"
                  params={paramsRecord}
                />
                <th className="py-2 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {pagedSongs.map((song) => (
                <tr
                  key={song.id}
                  className="border-b border-zinc-100 dark:border-zinc-900"
                >
                  <td className="py-2 text-black dark:text-zinc-50">
                    {song.title}
                  </td>
                  <td className="py-2 text-zinc-600 dark:text-zinc-400">
                    {artistNameById.get(song.artist_id) ?? "-"}
                  </td>
                  <td className="py-2 text-zinc-600 dark:text-zinc-400">
                    {song.genre ?? "-"}
                  </td>
                  <td className="py-2 text-zinc-600 dark:text-zinc-400">
                    {(categoryNamesBySongId.get(song.id) ?? []).join(", ") || "-"}
                  </td>
                  <td className="py-2 text-zinc-600 dark:text-zinc-400">
                    {song.bpm ?? "-"}
                  </td>
                  <td className="py-2 text-right">
                    <Link
                      href={`/admin/songs/${song.id}/edit`}
                      className="text-black underline dark:text-zinc-50"
                    >
                      수정
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination
            page={page}
            total={filteredSongs.length}
            basePath="/admin/songs"
            params={paramsRecord}
          />
        </>
      )}
    </div>
  );
}
