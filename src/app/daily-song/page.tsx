import Image from "next/image";
import Link from "next/link";

import { toggleSongFavorite } from "@/app/actions";
import {
  formatDateKeyKorean,
  getSeoulDateKey,
  pickDailySongId,
} from "@/lib/daily-song";
import { createClient } from "@/lib/supabase/server";
import { getYoutubeVideoId } from "@/lib/youtube";

export default async function DailySongPage() {
  const dateKey = getSeoulDateKey();
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: songIdRows, error } = await supabase.from("songs").select("id");
  const dailySongId = pickDailySongId(
    dateKey,
    (songIdRows ?? []).map((row) => row.id),
  );

  const header = (
    <div className="flex flex-col gap-1">
      <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">
        오늘의 추천곡
      </h1>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        {formatDateKeyKorean(dateKey)} · 매일 한 곡이 랜덤으로 추천돼요.
      </p>
    </div>
  );

  if (error) {
    return (
      <div className="flex flex-1 flex-col gap-6 px-6 py-8">
        {header}
        <p className="text-red-600 dark:text-red-400">{error.message}</p>
      </div>
    );
  }

  if (!dailySongId) {
    return (
      <div className="flex flex-1 flex-col gap-6 px-6 py-8">
        {header}
        <p className="text-zinc-500 dark:text-zinc-500">등록된 곡이 없습니다.</p>
      </div>
    );
  }

  const [{ data: song }, { data: tracksRaw }] = await Promise.all([
    supabase
      .from("songs")
      .select("id, title, artist_id, song_key, bpm, genre, music_video_url")
      .eq("id", dailySongId)
      .single(),
    supabase
      .from("album_tracks")
      .select("album_id, is_title")
      .eq("song_id", dailySongId),
  ]);

  if (!song) {
    return (
      <div className="flex flex-1 flex-col gap-6 px-6 py-8">
        {header}
        <p className="text-zinc-500 dark:text-zinc-500">
          추천할 곡을 찾을 수 없습니다.
        </p>
      </div>
    );
  }

  const albumIds = (tracksRaw ?? []).map((track) => track.album_id);
  const [{ data: artist }, { data: albumsRaw }, { data: songCategoriesRaw }] =
    await Promise.all([
      supabase.from("artists").select("id, name").eq("id", song.artist_id).single(),
      albumIds.length
        ? supabase
            .from("albums")
            .select("id, title, cover_image_url, release_date")
            .in("id", albumIds)
        : Promise.resolve({ data: [] }),
      supabase
        .from("song_categories")
        .select("category_id")
        .eq("song_id", dailySongId),
    ]);

  const categoryIds = (songCategoriesRaw ?? []).map((row) => row.category_id);
  const { data: categories } = categoryIds.length
    ? await supabase.from("categories").select("name").in("id", categoryIds)
    : { data: [] };

  const albumById = new Map((albumsRaw ?? []).map((album) => [album.id, album]));
  // 곡 상세 화면과 같은 기준으로, 가장 먼저 발매된 앨범을 대표 앨범으로 쓴다.
  const mainTrack = [...(tracksRaw ?? [])].sort((a, b) => {
    const dateA = albumById.get(a.album_id)?.release_date;
    const dateB = albumById.get(b.album_id)?.release_date;
    if (dateA && dateB) return dateA.localeCompare(dateB);
    if (dateA) return -1;
    if (dateB) return 1;
    return 0;
  })[0];
  const mainAlbum = mainTrack ? albumById.get(mainTrack.album_id) : null;

  const isFavorited = user
    ? Boolean(
        (
          await supabase
            .from("song_favorites")
            .select("id")
            .eq("user_id", user.id)
            .eq("song_id", dailySongId)
            .maybeSingle()
        ).data,
      )
    : false;

  const songHref = mainAlbum
    ? `/songs/${song.id}?album=${mainAlbum.id}`
    : `/songs/${song.id}`;
  const musicVideoId = song.music_video_url
    ? getYoutubeVideoId(song.music_video_url)
    : null;

  return (
    <div className="flex flex-1 flex-col gap-6 px-6 py-8">
      {header}

      <div className="flex max-w-3xl flex-col gap-4 rounded-md border border-zinc-200 p-4 sm:flex-row dark:border-zinc-800">
        <Link
          href={songHref}
          className="relative aspect-square w-full max-w-56 shrink-0 overflow-hidden rounded-md bg-zinc-200 dark:bg-zinc-800"
        >
          {mainAlbum?.cover_image_url ? (
            <Image
              src={mainAlbum.cover_image_url}
              alt={mainAlbum.title}
              fill
              unoptimized
              className="object-cover"
            />
          ) : null}
        </Link>
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-semibold text-black dark:text-zinc-50">
            <Link href={songHref} className="hover:underline">
              {song.title}
            </Link>
            {mainTrack?.is_title ? (
              <span className="ml-2 align-middle rounded bg-black px-1.5 py-0.5 text-xs font-normal text-white dark:bg-white dark:text-black">
                타이틀
              </span>
            ) : null}
          </h2>
          {artist ? (
            <Link
              href={`/artists/${artist.id}`}
              className="text-zinc-600 hover:underline dark:text-zinc-400"
            >
              {artist.name}
            </Link>
          ) : null}
          {user ? (
            <form action={toggleSongFavorite.bind(null, song.id, isFavorited)}>
              <button
                type="submit"
                className="mt-1 w-fit rounded-md border border-zinc-300 px-3 py-1.5 text-sm text-black dark:border-zinc-700 dark:text-zinc-50"
              >
                {isFavorited ? "★ 즐겨찾기됨" : "☆ 즐겨찾기"}
              </button>
            </form>
          ) : (
            <Link
              href="/login"
              className="mt-1 w-fit text-sm text-zinc-500 underline dark:text-zinc-500"
            >
              로그인하면 즐겨찾기할 수 있어요
            </Link>
          )}
          <dl className="grid grid-cols-[auto_1fr] mt-1 gap-x-3 gap-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <dt>앨범</dt>
            <dd>
              {mainAlbum ? (
                <Link
                  href={`/albums/${mainAlbum.id}`}
                  className="text-black hover:underline dark:text-zinc-50"
                >
                  {mainAlbum.title}
                </Link>
              ) : (
                "-"
              )}
            </dd>
            <dt>발매일</dt>
            <dd>{mainAlbum?.release_date ?? "-"}</dd>
            <dt>장르</dt>
            <dd>{song.genre ?? "-"}</dd>
            <dt>조성</dt>
            <dd>{song.song_key ?? "-"}</dd>
            <dt>BPM</dt>
            <dd>{song.bpm ?? "-"}</dd>
            <dt>카테고리</dt>
            <dd>
              {(categories ?? []).map((category) => category.name).join(", ") ||
                "-"}
            </dd>
          </dl>
          <Link
            href={songHref}
            className="mt-2 w-fit text-sm text-black underline dark:text-zinc-50"
          >
            곡 상세 보기
          </Link>
        </div>
      </div>

      {musicVideoId ? (
        <div className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold text-black dark:text-zinc-50">
            뮤직비디오
          </h2>
          <div className="relative aspect-video w-full max-w-xl overflow-hidden rounded-md bg-zinc-200 dark:bg-zinc-800">
            <iframe
              src={`https://www.youtube.com/embed/${musicVideoId}`}
              title={`${song.title} 뮤직비디오`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="absolute inset-0 h-full w-full"
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
