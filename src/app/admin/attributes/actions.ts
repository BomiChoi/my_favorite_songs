"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export type AttributeFormState = { error: string | null };

type ParsedAttribute =
  | { ok: true; value: { name: string } }
  | { ok: false; error: string };

function parseAttributeForm(formData: FormData): ParsedAttribute {
  const name = formData.get("name");

  if (typeof name !== "string" || !name.trim()) {
    return { ok: false, error: "속성명을 입력해주세요." };
  }

  return { ok: true, value: { name: name.trim() } };
}

export async function createAttribute(
  _prevState: AttributeFormState,
  formData: FormData,
): Promise<AttributeFormState> {
  const parsed = parseAttributeForm(formData);
  if (!parsed.ok) return { error: parsed.error };

  const supabase = await createClient();
  const { error } = await supabase.from("attributes").insert(parsed.value);

  if (error) {
    return { error: `저장에 실패했습니다: ${error.message}` };
  }

  revalidatePath("/admin/attributes");
  redirect("/admin/attributes");
}

export async function updateAttribute(
  id: string,
  _prevState: AttributeFormState,
  formData: FormData,
): Promise<AttributeFormState> {
  const parsed = parseAttributeForm(formData);
  if (!parsed.ok) return { error: parsed.error };

  const supabase = await createClient();
  const { error } = await supabase
    .from("attributes")
    .update(parsed.value)
    .eq("id", id);

  if (error) {
    return { error: `저장에 실패했습니다: ${error.message}` };
  }

  revalidatePath("/admin/attributes");
  redirect("/admin/attributes");
}

export async function deleteAttribute(id: string) {
  const supabase = await createClient();
  await supabase.from("attributes").delete().eq("id", id);
  revalidatePath("/admin/attributes");
  redirect("/admin/attributes");
}
