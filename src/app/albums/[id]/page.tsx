import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { toggleAlbumFavorite, toggleSongFavorite } from "@/app/actions";
import { FavoriteButton } from "@/app/favorite-button";
import { createClient } from "@/lib/supabase/server";

export default async function AlbumDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: album }, { data: tracksRaw }] = await Promise.all([
    supabase
      .from("albums")
      .select(
        "id, artist_id, title, album_type, album_number, release_date, cover_image_url, agency_id, distributor_id, country, remarks",
      )
      .eq("id", id)
      .single(),
    supabase
      .from("album_tracks")
      .select("id, song_id, track_number, is_title")
      .eq("album_id", id)
      .order("track_number"),
  ]);

  if (!album) {
    notFound();
  }

  const [{ data: artist }, { data: agency }, { data: distributor }] =
    await Promise.all([
      supabase
        .from("artists")
        .select("id, name")
        .eq("id", album.artist_id)
        .single(),
      album.agency_id
        ? supabase
            .from("agencies")
            .select("id, name")
            .eq("id", album.agency_id)
            .single()
        : Promise.resolve({ data: null }),
      album.distributor_id
        ? supabase
            .from("agencies")
            .select("id, name")
            .eq("id", album.distributor_id)
            .single()
        : Promise.resolve({ data: null }),
    ]);

  const isFavorited = user
    ? Boolean(
        (
          await supabase
            .from("album_favorites")
            .select("id")
            .eq("user_id", user.id)
            .eq("album_id", id)
            .maybeSingle()
        ).data,
      )
    : false;

  const songIds = (tracksRaw ?? []).map((track) => track.song_id);
  const [{ data: songs }, { data: songFavs }] = await Promise.all([
    songIds.length
      ? supabase.from("songs").select("id, title").in("id", songIds)
      : Promise.resolve({ data: [] as { id: string; title: string }[] }),
    user && songIds.length
      ? supabase
          .from("song_favorites")
          .select("song_id")
          .eq("user_id", user.id)
          .in("song_id", songIds)
      : Promise.resolve({ data: [] as { song_id: string }[] }),
  ]);
  const songTitleById = new Map(
    (songs ?? []).map((song) => [song.id, song.title]),
  );
  const favoritedSongIds = new Set((songFavs ?? []).map((fav) => fav.song_id));

  return (
    <div className="flex flex-1 flex-col gap-8 px-6 py-8">
      <div className="flex flex-col gap-4 sm:flex-row">
        <div className="relative aspect-square w-full max-w-xs shrink-0 overflow-hidden rounded-md bg-zinc-200 dark:bg-zinc-800">
          {album.cover_image_url ? (
            <Image
              src={album.cover_image_url}
              alt={album.title}
              fill
              unoptimized
              className="object-cover"
            />
          ) : null}
        </div>
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">
            {album.title}
          </h1>
          {artist ? (
            <Link
              href={`/artists/${artist.id}`}
              className="text-zinc-600 hover:underline dark:text-zinc-400"
            >
              {artist.name}
            </Link>
          ) : (
            <p className="text-zinc-600 dark:text-zinc-400">-</p>
          )}
          {user ? (
            <form action={toggleAlbumFavorite.bind(null, id, isFavorited)}>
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
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <dt>종류</dt>
            <dd>
              {album.album_type}
              {album.album_number ? ` · ${album.album_number}집` : ""}
            </dd>
            <dt>발매일</dt>
            <dd>{album.release_date ?? "-"}</dd>
            <dt>기획사</dt>
            <dd>{agency?.name ?? "-"}</dd>
            <dt>발매사</dt>
            <dd>{distributor?.name ?? "-"}</dd>
            <dt>발매국가</dt>
            <dd>{album.country ?? "-"}</dd>
            {album.remarks ? (
              <>
                <dt>비고</dt>
                <dd className="whitespace-pre-line">{album.remarks}</dd>
              </>
            ) : null}
          </dl>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold text-black dark:text-zinc-50">
          수록곡
        </h2>
        {(tracksRaw ?? []).length === 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-500">
            등록된 수록곡이 없습니다.
          </p>
        ) : (
          <ol className="flex flex-col gap-1 text-sm">
            {(tracksRaw ?? []).map((track) => (
              <li key={track.id} className="flex items-center gap-2">
                <FavoriteButton
                  isFavorited={favoritedSongIds.has(track.song_id)}
                  isLoggedIn={Boolean(user)}
                  toggleAction={toggleSongFavorite.bind(
                    null,
                    track.song_id,
                    favoritedSongIds.has(track.song_id),
                  )}
                />
                <Link
                  href={`/songs/${track.song_id}`}
                  className="text-black hover:underline dark:text-zinc-50"
                >
                  {track.track_number}.{" "}
                  {songTitleById.get(track.song_id) ?? "(삭제된 곡)"}
                </Link>
                {track.is_title ? (
                  <span className="rounded bg-black px-1.5 py-0.5 text-xs text-white dark:bg-white dark:text-black">
                    타이틀
                  </span>
                ) : null}
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
