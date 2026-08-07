import { notFound } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

import { EditAttributeForm } from "./edit-attribute-form";

export default async function EditAttributePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: attribute } = await supabase
    .from("attributes")
    .select("id, name")
    .eq("id", id)
    .single();

  if (!attribute) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">
        속성 수정
      </h1>
      <EditAttributeForm attribute={attribute} />
    </div>
  );
}
