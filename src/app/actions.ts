"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}

export async function toggleAlbumFavorite(
  albumId: string,
  isFavorited: boolean,
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  if (isFavorited) {
    await supabase
      .from("album_favorites")
      .delete()
      .eq("user_id", user.id)
      .eq("album_id", albumId);
  } else {
    await supabase
      .from("album_favorites")
      .insert({ user_id: user.id, album_id: albumId });
  }

  revalidatePath(`/albums/${albumId}`);
  revalidatePath("/favorites");
}

export async function toggleSongFavorite(
  songId: string,
  isFavorited: boolean,
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  if (isFavorited) {
    await supabase
      .from("song_favorites")
      .delete()
      .eq("user_id", user.id)
      .eq("song_id", songId);
  } else {
    await supabase
      .from("song_favorites")
      .insert({ user_id: user.id, song_id: songId });
  }

  revalidatePath(`/songs/${songId}`);
  revalidatePath("/favorites");
}

export async function toggleArtistFavorite(
  artistId: string,
  isFavorited: boolean,
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  if (isFavorited) {
    await supabase
      .from("artist_favorites")
      .delete()
      .eq("user_id", user.id)
      .eq("artist_id", artistId);
  } else {
    await supabase
      .from("artist_favorites")
      .insert({ user_id: user.id, artist_id: artistId });
  }

  revalidatePath(`/artists/${artistId}`);
  revalidatePath("/favorites");
}
