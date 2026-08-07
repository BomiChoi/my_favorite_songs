"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export type CategoryFormState = { error: string | null };

type ParsedCategory =
  | {
      ok: true;
      value: {
        name: string;
        classification: string;
      };
    }
  | { ok: false; error: string };

function parseCategoryForm(formData: FormData): ParsedCategory {
  const name = formData.get("name");
  const classification = formData.get("classification");

  if (typeof name !== "string" || !name.trim()) {
    return { ok: false, error: "카테고리명을 입력해주세요." };
  }
  if (typeof classification !== "string" || !classification.trim()) {
    return { ok: false, error: "분류를 입력해주세요." };
  }

  return {
    ok: true,
    value: {
      name: name.trim(),
      classification: classification.trim(),
    },
  };
}

export async function createCategory(
  _prevState: CategoryFormState,
  formData: FormData,
): Promise<CategoryFormState> {
  const parsed = parseCategoryForm(formData);
  if (!parsed.ok) return { error: parsed.error };

  const supabase = await createClient();
  const { error } = await supabase.from("categories").insert(parsed.value);

  if (error) {
    return { error: `저장에 실패했습니다: ${error.message}` };
  }

  revalidatePath("/admin/categories");
  redirect("/admin/categories");
}

export async function updateCategory(
  id: string,
  _prevState: CategoryFormState,
  formData: FormData,
): Promise<CategoryFormState> {
  const parsed = parseCategoryForm(formData);
  if (!parsed.ok) return { error: parsed.error };

  const supabase = await createClient();
  const { error } = await supabase
    .from("categories")
    .update(parsed.value)
    .eq("id", id);

  if (error) {
    return { error: `저장에 실패했습니다: ${error.message}` };
  }

  revalidatePath("/admin/categories");
  redirect("/admin/categories");
}

export async function deleteCategory(id: string) {
  const supabase = await createClient();
  await supabase.from("categories").delete().eq("id", id);
  revalidatePath("/admin/categories");
  redirect("/admin/categories");
}
