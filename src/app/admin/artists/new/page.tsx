import { createClient } from "@/lib/supabase/server";

import { NewArtistForm } from "./new-artist-form";

export default async function NewArtistPage() {
  const supabase = await createClient();
  const { data: agencies } = await supabase
    .from("agencies")
    .select("id, name")
    .order("name");

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">
        아티스트 추가
      </h1>
      <NewArtistForm agencyOptions={agencies ?? []} />
    </div>
  );
}
