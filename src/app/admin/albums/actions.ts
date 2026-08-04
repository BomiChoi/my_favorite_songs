"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

const COVER_BUCKET = "album-covers";
const MAX_COVER_SIZE = 5 * 1024 * 1024;

export type AlbumFormState = { error: string | null };

type ParsedAlbum =
  | {
      ok: true;
      value: {
        artist_id: string;
        title: string;
        album_type: string;
        album_number: number | null;
        release_date: string | null;
        agency: string | null;
        distributor: string | null;
        country: string | null;
      };
    }
  | { ok: false; error: string };

function asNullableString(value: FormDataEntryValue | null): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function parseAlbumForm(formData: FormData): ParsedAlbum {
  const artistId = formData.get("artist_id");
  const title = formData.get("title");
  const albumType = formData.get("album_type");
  const albumNumberRaw = formData.get("album_number");

  if (typeof artistId !== "string" || !artistId) {
    return { ok: false, error: "아티스트를 선택해주세요." };
  }
  if (typeof title !== "string" || !title.trim()) {
    return { ok: false, error: "앨범 제목을 입력해주세요." };
  }
  if (typeof albumType !== "string" || !albumType.trim()) {
    return { ok: false, error: "앨범 종류를 입력해주세요." };
  }

  let albumNumber: number | null = null;
  if (typeof albumNumberRaw === "string" && albumNumberRaw.trim()) {
    const parsedNumber = Number(albumNumberRaw);
    if (!Number.isInteger(parsedNumber) || parsedNumber < 1) {
      return { ok: false, error: "번호는 1 이상의 정수여야 합니다." };
    }
    albumNumber = parsedNumber;
  }

  return {
    ok: true,
    value: {
      artist_id: artistId,
      title: title.trim(),
      album_type: albumType.trim(),
      album_number: albumNumber,
      release_date: asNullableString(formData.get("release_date")),
      agency: asNullableString(formData.get("agency")),
      distributor: asNullableString(formData.get("distributor")),
      country: asNullableString(formData.get("country")),
    },
  };
}

type UploadResult =
  | { ok: true; url: string | null }
  | { ok: false; error: string };

async function uploadCoverIfProvided(
  supabase: Awaited<ReturnType<typeof createClient>>,
  albumId: string,
  formData: FormData,
): Promise<UploadResult> {
  const file = formData.get("cover_image");

  if (!(file instanceof File) || file.size === 0) {
    return { ok: true, url: null };
  }

  if (!file.type.startsWith("image/")) {
    return { ok: false, error: "이미지 파일만 업로드할 수 있습니다." };
  }
  if (file.size > MAX_COVER_SIZE) {
    return { ok: false, error: "이미지 크기는 5MB 이하여야 합니다." };
  }

  const ext = file.name.split(".").pop() || "jpg";
  const path = `${albumId}/${Date.now()}.${ext}`;
  const { error } = await supabase.storage
    .from(COVER_BUCKET)
    .upload(path, file, { upsert: true, contentType: file.type });

  if (error) {
    return { ok: false, error: `이미지 업로드에 실패했습니다: ${error.message}` };
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(COVER_BUCKET).getPublicUrl(path);

  return { ok: true, url: publicUrl };
}

export async function createAlbum(
  _prevState: AlbumFormState,
  formData: FormData,
): Promise<AlbumFormState> {
  const parsed = parseAlbumForm(formData);
  if (!parsed.ok) return { error: parsed.error };

  const supabase = await createClient();

  const albumId = crypto.randomUUID();
  const upload = await uploadCoverIfProvided(supabase, albumId, formData);
  if (!upload.ok) return { error: upload.error };

  const { error } = await supabase.from("albums").insert({
    id: albumId,
    ...parsed.value,
    cover_image_url: upload.url,
  });

  if (error) {
    return { error: `저장에 실패했습니다: ${error.message}` };
  }

  revalidatePath("/admin/albums");
  redirect("/admin/albums");
}

export async function updateAlbum(
  id: string,
  _prevState: AlbumFormState,
  formData: FormData,
): Promise<AlbumFormState> {
  const parsed = parseAlbumForm(formData);
  if (!parsed.ok) return { error: parsed.error };

  const supabase = await createClient();

  const upload = await uploadCoverIfProvided(supabase, id, formData);
  if (!upload.ok) return { error: upload.error };

  const { error } = await supabase
    .from("albums")
    .update({
      ...parsed.value,
      ...(upload.url ? { cover_image_url: upload.url } : {}),
    })
    .eq("id", id);

  if (error) {
    return { error: `저장에 실패했습니다: ${error.message}` };
  }

  revalidatePath("/admin/albums");
  redirect("/admin/albums");
}

export async function deleteAlbum(id: string) {
  const supabase = await createClient();
  await supabase.from("albums").delete().eq("id", id);
  revalidatePath("/admin/albums");
  redirect("/admin/albums");
}
