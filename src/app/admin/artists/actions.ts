"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { NEW_OPTION_VALUE } from "@/app/admin/_lib/constants";
import { resolveOptionalAgencyId } from "@/app/admin/_lib/quick-create";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

type ArtistType = Database["public"]["Enums"]["artist_type"];
type ArtistGender = Database["public"]["Enums"]["artist_gender"];

export type ArtistFormState = { error: string | null };

type ParsedArtist =
  | {
      ok: true;
      value: {
        name: string;
        real_name: string | null;
        type: ArtistType;
        gender: ArtistGender | null;
        birth_date: string | null;
        debut_date: string | null;
        remarks: string | null;
        fandom: string | null;
        official_color: string | null;
        official_color_code: string | null;
        lightstick: string | null;
      };
      agencyId: string | null;
      newAgencyName: string | null;
    }
  | { ok: false; error: string };

function asNullableString(value: FormDataEntryValue | null): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function parseArtistForm(formData: FormData): ParsedArtist {
  const name = formData.get("name");
  const type = formData.get("type");
  const genderRaw = formData.get("gender");
  const agencyIdRaw = formData.get("agency_id");
  const newAgencyName = formData.get("new_agency_name");

  if (typeof name !== "string" || !name.trim()) {
    return { ok: false, error: "이름을 입력해주세요." };
  }
  if (type !== "group" && type !== "solo" && type !== "other") {
    return { ok: false, error: "활동유형을 선택해주세요." };
  }

  let gender: ArtistGender | null = null;
  if (typeof genderRaw === "string" && genderRaw) {
    if (genderRaw !== "male" && genderRaw !== "female" && genderRaw !== "other") {
      return { ok: false, error: "성별 값이 올바르지 않습니다." };
    }
    gender = genderRaw;
  }

  const isNewAgency = agencyIdRaw === NEW_OPTION_VALUE;
  if (isNewAgency && (typeof newAgencyName !== "string" || !newAgencyName.trim())) {
    return { ok: false, error: "새 기획사 이름을 입력해주세요." };
  }

  const officialColorCode = asNullableString(formData.get("official_color_code"));
  if (officialColorCode && !/^#[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/.test(officialColorCode)) {
    return { ok: false, error: "공식색 코드는 #000000 형식으로 입력해주세요." };
  }

  return {
    ok: true,
    value: {
      name: name.trim(),
      real_name: asNullableString(formData.get("real_name")),
      type,
      gender,
      birth_date: asNullableString(formData.get("birth_date")),
      debut_date: asNullableString(formData.get("debut_date")),
      remarks: asNullableString(formData.get("remarks")),
      fandom: asNullableString(formData.get("fandom")),
      official_color: asNullableString(formData.get("official_color")),
      official_color_code: officialColorCode,
      lightstick: asNullableString(formData.get("lightstick")),
    },
    agencyId:
      !isNewAgency && typeof agencyIdRaw === "string" && agencyIdRaw
        ? agencyIdRaw
        : null,
    newAgencyName: isNewAgency ? (newAgencyName as string).trim() : null,
  };
}

export async function createArtist(
  _prevState: ArtistFormState,
  formData: FormData,
): Promise<ArtistFormState> {
  const parsed = parseArtistForm(formData);
  if (!parsed.ok) return { error: parsed.error };

  const supabase = await createClient();
  const resolvedAgency = await resolveOptionalAgencyId(supabase, {
    agencyId: parsed.agencyId,
    newName: parsed.newAgencyName,
  });
  if (!resolvedAgency.ok) return { error: resolvedAgency.error };

  const { error } = await supabase
    .from("artists")
    .insert({ ...parsed.value, agency_id: resolvedAgency.id });

  if (error) {
    return { error: `저장에 실패했습니다: ${error.message}` };
  }

  revalidatePath("/admin/artists");
  redirect("/admin/artists");
}

export async function updateArtist(
  id: string,
  _prevState: ArtistFormState,
  formData: FormData,
): Promise<ArtistFormState> {
  const parsed = parseArtistForm(formData);
  if (!parsed.ok) return { error: parsed.error };

  const supabase = await createClient();
  const resolvedAgency = await resolveOptionalAgencyId(supabase, {
    agencyId: parsed.agencyId,
    newName: parsed.newAgencyName,
  });
  if (!resolvedAgency.ok) return { error: resolvedAgency.error };

  const { error } = await supabase
    .from("artists")
    .update({ ...parsed.value, agency_id: resolvedAgency.id })
    .eq("id", id);

  if (error) {
    return { error: `저장에 실패했습니다: ${error.message}` };
  }

  revalidatePath("/admin/artists");
  redirect("/admin/artists");
}

export async function deleteArtist(id: string) {
  const supabase = await createClient();
  await supabase.from("artists").delete().eq("id", id);
  revalidatePath("/admin/artists");
  redirect("/admin/artists");
}
