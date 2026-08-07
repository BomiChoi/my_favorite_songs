import { notFound } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

import { AlbumTracksManager } from "./album-tracks-manager";
import { EditAlbumForm } from "./edit-album-form";

export default async function EditAlbumPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const [
    { data: album },
    { data: artists },
    { data: tracksRaw },
    { data: songsAll },
    { data: agencies },
  ] = await Promise.all([
    supabase
      .from("albums")
      .select(
        "id, artist_id, title, album_type, album_number, release_date, cover_image_url, agency_id, distributor_id, country, remarks",
      )
      .eq("id", id)
      .single(),
    supabase.from("artists").select("id, name").order("name"),
    supabase
      .from("album_tracks")
      .select("id, song_id, track_number, is_title")
      .eq("album_id", id),
    supabase.from("songs").select("id, title, artist_id").order("title"),
    supabase.from("agencies").select("id, name").order("name"),
  ]);

  if (!album) {
    notFound();
  }

  const songTitleById = new Map(
    (songsAll ?? []).map((song) => [song.id, song.title]),
  );
  const tracks = (tracksRaw ?? [])
    .map((track) => ({
      ...track,
      songTitle: songTitleById.get(track.song_id) ?? "(삭제된 곡)",
    }))
    .sort((a, b) => a.track_number - b.track_number);
  const trackedSongIds = new Set(tracks.map((track) => track.song_id));
  const songOptions = (songsAll ?? []).filter(
    (song) =>
      !trackedSongIds.has(song.id) && song.artist_id === album.artist_id,
  );

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">
          앨범 수정
        </h1>
        <EditAlbumForm
          album={album}
          artistOptions={artists ?? []}
          agencyOptions={agencies ?? []}
        />
      </div>

      <AlbumTracksManager
        albumId={id}
        tracks={tracks}
        songOptions={songOptions}
      />
    </div>
  );
}
