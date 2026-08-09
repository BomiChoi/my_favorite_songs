import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Fragment } from "react";

import { toggleSongFavorite } from "@/app/actions";
import { createClient } from "@/lib/supabase/server";
import { getYoutubeVideoId } from "@/lib/youtube";

import { LyricsSection } from "./lyrics-section";

export default async function SongDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { id } = await params;
  const searchParamsValue = await searchParams;
  const albumParam =
    typeof searchParamsValue.album === "string" ? searchParamsValue.album : "";
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [
    { data: song },
    { data: lyricistsRaw },
    { data: composersRaw },
    { data: arrangersRaw },
    { data: tracksRaw },
  ] = await Promise.all([
    supabase
      .from("songs")
      .select(
        "id, title, artist_id, lyrics, song_key, bpm, genre, remarks, music_video_url",
      )
      .eq("id", id)
      .single(),
    supabase
      .from("lyricists")
      .select("artist_id, credit_order")
      .eq("song_id", id)
      .order("credit_order"),
    supabase
      .from("composers")
      .select("artist_id, credit_order")
      .eq("song_id", id)
      .order("credit_order"),
    supabase
      .from("arrangers")
      .select("artist_id, credit_order")
      .eq("song_id", id)
      .order("credit_order"),
    supabase
      .from("album_tracks")
      .select("album_id, is_title")
      .eq("song_id", id),
  ]);

  if (!song) {
    notFound();
  }

  const { data: artist } = await supabase
    .from("artists")
    .select("id, name")
    .eq("id", song.artist_id)
    .single();

  const [{ data: songCategoriesRaw }, { data: songAttributesRaw }] =
    await Promise.all([
      supabase.from("song_categories").select("category_id").eq("song_id", id),
      supabase
        .from("song_attributes")
        .select("attribute_id, score")
        .eq("song_id", id),
    ]);

  const categoryIds = (songCategoriesRaw ?? []).map((row) => row.category_id);
  const { data: categories } = categoryIds.length
    ? await supabase
        .from("categories")
        .select("id, name, classification")
        .in("id", categoryIds)
    : { data: [] };

  const attributeIds = (songAttributesRaw ?? []).map((row) => row.attribute_id);
  const { data: attributes } = attributeIds.length
    ? await supabase.from("attributes").select("id, name").in("id", attributeIds)
    : { data: [] };
  const attributeNameById = new Map(
    (attributes ?? []).map((attribute) => [attribute.id, attribute.name]),
  );
  const scores = (songAttributesRaw ?? []).map((row) => ({
    name: attributeNameById.get(row.attribute_id) ?? "(삭제된 속성)",
    score: row.score,
  }));

  const isFavorited = user
    ? Boolean(
        (
          await supabase
            .from("song_favorites")
            .select("id")
            .eq("user_id", user.id)
            .eq("song_id", id)
            .maybeSingle()
        ).data,
      )
    : false;

  const creditArtistIds = [
    ...new Set([
      ...(lyricistsRaw ?? []).map((credit) => credit.artist_id),
      ...(composersRaw ?? []).map((credit) => credit.artist_id),
      ...(arrangersRaw ?? []).map((credit) => credit.artist_id),
    ]),
  ];
  const { data: creditArtists } = creditArtistIds.length
    ? await supabase.from("artists").select("id, name").in("id", creditArtistIds)
    : { data: [] };
  const artistNameById = new Map(
    (creditArtists ?? []).map((artist) => [artist.id, artist.name]),
  );

  const albumIds = (tracksRaw ?? []).map((track) => track.album_id);
  const { data: albumsRaw } = albumIds.length
    ? await supabase
        .from("albums")
        .select("id, title, artist_id, cover_image_url, release_date")
        .in("id", albumIds)
    : { data: [] };
  const albumArtistIds = [
    ...new Set((albumsRaw ?? []).map((album) => album.artist_id)),
  ];
  const { data: albumArtists } = albumArtistIds.length
    ? await supabase.from("artists").select("id, name").in("id", albumArtistIds)
    : { data: [] };
  const albumArtistNameById = new Map(
    (albumArtists ?? []).map((artist) => [artist.id, artist.name]),
  );
  const albumById = new Map((albumsRaw ?? []).map((album) => [album.id, album]));

  const tracksList = tracksRaw ?? [];
  const validAlbumParam = tracksList.some((track) => track.album_id === albumParam)
    ? albumParam
    : "";
  const earliestAlbumId = tracksList.length
    ? [...tracksList].sort((a, b) => {
        const dateA = albumById.get(a.album_id)?.release_date;
        const dateB = albumById.get(b.album_id)?.release_date;
        if (dateA && dateB) return dateA.localeCompare(dateB);
        if (dateA) return -1;
        if (dateB) return 1;
        return 0;
      })[0].album_id
    : null;
  const mainAlbumId = validAlbumParam || earliestAlbumId;
  const mainTrack = tracksList.find((track) => track.album_id === mainAlbumId) ?? null;
  const mainAlbumInfo = mainTrack ? albumById.get(mainTrack.album_id) : null;
  const otherTracks = tracksList.filter((track) => track.album_id !== mainAlbumId);

  const lyricistCredits = (lyricistsRaw ?? []).map((credit) => ({
    id: credit.artist_id,
    name: artistNameById.get(credit.artist_id) ?? "(삭제된 아티스트)",
  }));
  const composerCredits = (composersRaw ?? []).map((credit) => ({
    id: credit.artist_id,
    name: artistNameById.get(credit.artist_id) ?? "(삭제된 아티스트)",
  }));
  const arrangerCredits = (arrangersRaw ?? []).map((credit) => ({
    id: credit.artist_id,
    name: artistNameById.get(credit.artist_id) ?? "(삭제된 아티스트)",
  }));

  const musicVideoId = song.music_video_url
    ? getYoutubeVideoId(song.music_video_url)
    : null;

  function renderCredits(credits: { id: string; name: string }[]) {
    return credits.map((credit, index) => (
      <span key={`${credit.id}-${index}`}>
        {index > 0 ? ", " : null}
        {credit.name === "(삭제된 아티스트)" ? (
          credit.name
        ) : (
          <Link href={`/artists/${credit.id}`} className="hover:underline">
            {credit.name}
          </Link>
        )}
      </span>
    ));
  }

  return (
    <div className="flex flex-1 flex-col gap-6 px-6 py-8">
      <div className="flex flex-col gap-4 sm:flex-row">
        <div className="relative aspect-square w-full max-w-xs shrink-0 overflow-hidden rounded-md bg-zinc-200 dark:bg-zinc-800">
          {mainAlbumInfo?.cover_image_url ? (
            <Image
              src={mainAlbumInfo.cover_image_url}
              alt={mainAlbumInfo.title}
              fill
              unoptimized
              className="object-cover"
            />
          ) : null}
        </div>
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">
            {song.title}
          </h1>
          {artist ? (
            <Link
              href={`/artists/${artist.id}`}
              className="text-zinc-600 hover:underline dark:text-zinc-400"
            >
              {artist.name}
            </Link>
          ) : null}
          {user ? (
            <form action={toggleSongFavorite.bind(null, id, isFavorited)}>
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
              {mainAlbumInfo ? (<>
                <Link
                  href={`/albums/${mainAlbumInfo.id}`}
                  className="text-black hover:underline dark:text-zinc-50"
                >
                  {mainAlbumInfo?.title ?? "-"}
                </Link>
                {mainTrack?.is_title ? (
                  <span className="ml-2 rounded bg-black px-1.5 py-0.5 text-xs text-white dark:bg-white dark:text-black">
                    타이틀
                  </span>
                ) : null}
              </>) : ("-")}
            </dd>
            <dt>발매일</dt>
            <dd>{mainAlbumInfo?.release_date ?? "-"}</dd>
            <dt>장르</dt>
            <dd>{song.genre ?? "-"}</dd>
            <dt>조성</dt>
            <dd>{song.song_key ?? "-"}</dd>
            <dt>BPM</dt>
            <dd>{song.bpm ?? "-"}</dd>
            <dt>카테고리</dt>
            <dd>
              {(categories ?? []).length > 0
                ? (categories ?? [])
                    .map((category) => `${category.classification} · ${category.name}`)
                    .join(", ")
                : "-"}
            </dd>
            {scores.map((entry) => (
              <Fragment key={entry.name}>
                <dt>{entry.name}</dt>
                <dd>{entry.score}</dd>
              </Fragment>
            ))}
            {song.remarks ? (
              <>
                <dt>비고</dt>
                <dd className="whitespace-pre-line">{song.remarks}</dd>
              </>
            ) : null}
          </dl>
        </div>
      </div>

      {otherTracks.length > 0 ? (
        <div className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold text-black dark:text-zinc-50">
            기타 수록 앨범
          </h2>
          <ul className="flex flex-col gap-3 text-sm">
            {otherTracks.map((track) => {
              const albumInfo = albumById.get(track.album_id);
              return (
                <li key={track.album_id} className="flex items-center gap-3">
                  <Link
                    href={`/albums/${track.album_id}`}
                    className="relative h-12 w-12 shrink-0 overflow-hidden rounded-md bg-zinc-200 dark:bg-zinc-800"
                  >
                    {albumInfo?.cover_image_url ? (
                      <Image
                        src={albumInfo.cover_image_url}
                        alt={albumInfo.title}
                        fill
                        unoptimized
                        className="object-cover"
                      />
                    ) : null}
                  </Link>
                  <div>
                    {albumInfo?.artist_id ? (
                      <Link
                        href={`/artists/${albumInfo.artist_id}`}
                        className="text-zinc-600 hover:underline dark:text-zinc-400"
                      >
                        {albumArtistNameById.get(albumInfo.artist_id) ?? "-"}
                      </Link>
                    ) : (
                      <span className="text-zinc-600 dark:text-zinc-400">-</span>
                    )}{" "}
                    ·{" "}
                    <Link
                      href={`/albums/${track.album_id}`}
                      className="text-black hover:underline dark:text-zinc-50"
                    >
                      {albumInfo?.title ?? "-"}
                    </Link>
                    {track.is_title ? (
                      <span className="ml-2 rounded bg-black px-1.5 py-0.5 text-xs text-white dark:bg-white dark:text-black">
                        타이틀
                      </span>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {song.lyrics ? <LyricsSection lyrics={song.lyrics} /> : null}

      {song.music_video_url ? (
        <div className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold text-black dark:text-zinc-50">
            뮤직비디오
          </h2>
          {musicVideoId ? (
            <div className="relative aspect-video w-full max-w-xl overflow-hidden rounded-md bg-zinc-200 dark:bg-zinc-800">
              <iframe
                src={`https://www.youtube.com/embed/${musicVideoId}`}
                title={`${song.title} 뮤직비디오`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="absolute inset-0 h-full w-full"
              />
            </div>
          ) : (
            <a
              href={song.music_video_url}
              target="_blank"
              rel="noreferrer"
              className="w-fit text-sm text-black underline dark:text-zinc-50"
            >
              뮤직비디오 링크 보기
            </a>
          )}
        </div>
      ) : null}

      {lyricistCredits.length + composerCredits.length + arrangerCredits.length > 0 ? (
        <div className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold text-black dark:text-zinc-50">
            작사/작곡/편곡
          </h2>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            {lyricistCredits.length > 0 ? (
              <>
                <dt>작사</dt>
                <dd>{renderCredits(lyricistCredits)}</dd>
              </>
            ) : null}
            {composerCredits.length > 0 ? (
              <>
                <dt>작곡</dt>
                <dd>{renderCredits(composerCredits)}</dd>
              </>
            ) : null}
            {arrangerCredits.length > 0 ? (
              <>
                <dt>편곡</dt>
                <dd>{renderCredits(arrangerCredits)}</dd>
              </>
            ) : null}
          </dl>
        </div>
      ) : null}
    </div>
  );
}
