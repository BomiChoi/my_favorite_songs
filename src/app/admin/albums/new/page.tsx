import { createClient } from "@/lib/supabase/server";

import { NewAlbumForm } from "./new-album-form";

export default async function NewAlbumPage() {
  const supabase = await createClient();
  const { data: artists } = await supabase
    .from("artists")
    .select("id, name")
    .order("name");

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">
        앨범 추가
      </h1>
      <NewAlbumForm artistOptions={artists ?? []} />
    </div>
  );
}
