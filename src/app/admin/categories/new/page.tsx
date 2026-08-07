import { createClient } from "@/lib/supabase/server";

import { NewCategoryForm } from "./new-category-form";

export default async function NewCategoryPage() {
  const supabase = await createClient();
  const { data: categories } = await supabase
    .from("categories")
    .select("classification");

  const classificationOptions = [
    ...new Set((categories ?? []).map((category) => category.classification)),
  ].sort();

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">
        카테고리 추가
      </h1>
      <NewCategoryForm classificationOptions={classificationOptions} />
    </div>
  );
}
