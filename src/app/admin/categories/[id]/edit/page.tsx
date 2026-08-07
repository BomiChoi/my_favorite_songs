import { notFound } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

import { EditCategoryForm } from "./edit-category-form";

export default async function EditCategoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data: category }, { data: categories }] = await Promise.all([
    supabase
      .from("categories")
      .select("id, name, classification")
      .eq("id", id)
      .single(),
    supabase.from("categories").select("classification"),
  ]);

  if (!category) {
    notFound();
  }

  const classificationOptions = [
    ...new Set((categories ?? []).map((c) => c.classification)),
  ].sort();

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">
        카테고리 수정
      </h1>
      <EditCategoryForm
        category={category}
        classificationOptions={classificationOptions}
      />
    </div>
  );
}
