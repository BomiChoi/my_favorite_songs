"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export type AgencyFormState = { error: string | null };

type ParsedAgency =
  | {
      ok: true;
      value: {
        name: string;
        ceo: string | null;
        founded_date: string | null;
      };
    }
  | { ok: false; error: string };

function asNullableString(value: FormDataEntryValue | null): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function parseAgencyForm(formData: FormData): ParsedAgency {
  const name = formData.get("name");

  if (typeof name !== "string" || !name.trim()) {
    return { ok: false, error: "회사명을 입력해주세요." };
  }

  return {
    ok: true,
    value: {
      name: name.trim(),
      ceo: asNullableString(formData.get("ceo")),
      founded_date: asNullableString(formData.get("founded_date")),
    },
  };
}

export async function createAgency(
  _prevState: AgencyFormState,
  formData: FormData,
): Promise<AgencyFormState> {
  const parsed = parseAgencyForm(formData);
  if (!parsed.ok) return { error: parsed.error };

  const supabase = await createClient();
  const { error } = await supabase.from("agencies").insert(parsed.value);

  if (error) {
    return { error: `저장에 실패했습니다: ${error.message}` };
  }

  revalidatePath("/admin/agencies");
  redirect("/admin/agencies");
}

export async function updateAgency(
  id: string,
  _prevState: AgencyFormState,
  formData: FormData,
): Promise<AgencyFormState> {
  const parsed = parseAgencyForm(formData);
  if (!parsed.ok) return { error: parsed.error };

  const supabase = await createClient();
  const { error } = await supabase
    .from("agencies")
    .update(parsed.value)
    .eq("id", id);

  if (error) {
    return { error: `저장에 실패했습니다: ${error.message}` };
  }

  revalidatePath("/admin/agencies");
  redirect("/admin/agencies");
}

export async function deleteAgency(id: string) {
  const supabase = await createClient();
  await supabase.from("agencies").delete().eq("id", id);
  revalidatePath("/admin/agencies");
  redirect("/admin/agencies");
}
