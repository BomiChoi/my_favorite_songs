import { createClient } from "@/lib/supabase/server";

import { NewSongForm } from "./new-song-form";

export default async function NewSongPage() {
  const supabase = await createClient();
  const [{ data: artists }, { data: categories }, { data: attributes }] =
    await Promise.all([
      supabase.from("artists").select("id, name").order("name"),
      supabase
        .from("categories")
        .select("id, name, classification")
        .order("classification")
        .order("name"),
      supabase.from("attributes").select("id, name").order("name"),
    ]);

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">
        곡 추가
      </h1>
      <NewSongForm
        artistOptions={artists ?? []}
        categoryOptions={categories ?? []}
        attributeOptions={attributes ?? []}
      />
    </div>
  );
}
