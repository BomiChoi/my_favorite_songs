import { notFound } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

import { EditArtistForm } from "./edit-artist-form";
import { GroupMembersManager } from "./group-members-manager";

export default async function EditArtistPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const [
    { data: artist },
    { data: allArtists },
    { data: groupMembersRaw },
    { data: agencies },
  ] = await Promise.all([
    supabase
      .from("artists")
      .select(
        "id, name, real_name, type, gender, birth_date, agency_id, debut_date, remarks, fandom, official_color, official_color_code, lightstick",
      )
      .eq("id", id)
      .single(),
    supabase.from("artists").select("id, name, type").order("name"),
    supabase.from("group_members").select("id, group_id, member_id"),
    supabase.from("agencies").select("id, name").order("name"),
  ]);

  if (!artist) {
    notFound();
  }

  const artistNameById = new Map(
    (allArtists ?? []).map((a) => [a.id, a.name]),
  );

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">
          아티스트 수정
        </h1>
        <EditArtistForm artist={artist} agencyOptions={agencies ?? []} />
      </div>

      {artist.type === "group" ? (
        <GroupMembersManager
          groupId={id}
          members={(groupMembersRaw ?? [])
            .filter((row) => row.group_id === id)
            .map((row) => ({
              id: row.id,
              member_id: row.member_id,
              memberName: artistNameById.get(row.member_id) ?? "(삭제된 아티스트)",
            }))}
          memberOptions={(allArtists ?? []).filter(
            (a) =>
              a.type === "solo" &&
              a.id !== id &&
              !(groupMembersRaw ?? []).some(
                (row) => row.group_id === id && row.member_id === a.id,
              ),
          )}
        />
      ) : artist.type === "solo" ? (
        <SoloArtistGroups
          groupNames={(groupMembersRaw ?? [])
            .filter((row) => row.member_id === id)
            .map((row) => artistNameById.get(row.group_id) ?? "(삭제된 아티스트)")}
        />
      ) : null}
    </div>
  );
}

function SoloArtistGroups({ groupNames }: { groupNames: string[] }) {
  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold text-black dark:text-zinc-50">
        소속 그룹
      </h2>
      {groupNames.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-500">
          소속된 그룹이 없습니다.
        </p>
      ) : (
        <ul className="flex flex-col gap-1 text-sm text-black dark:text-zinc-50">
          {groupNames.map((name, index) => (
            <li key={index}>{name}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
