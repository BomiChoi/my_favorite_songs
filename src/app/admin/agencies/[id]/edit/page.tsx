import { notFound } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

import { EditAgencyForm } from "./edit-agency-form";

export default async function EditAgencyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: agency } = await supabase
    .from("agencies")
    .select("id, name, ceo, founded_date")
    .eq("id", id)
    .single();

  if (!agency) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">
        기획사 수정
      </h1>
      <EditAgencyForm agency={agency} />
    </div>
  );
}
