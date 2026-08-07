"use server";

import ExcelJS from "exceljs";
import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";

import { syncSongAttributes, syncSongCategories } from "./actions";

export type ImportState = {
  status: "idle" | "done";
  successCount: number;
  errors: string[];
};

export const initialImportState: ImportState = {
  status: "idle",
  successCount: 0,
  errors: [],
};

function cellToString(value: ExcelJS.CellValue): string {
  if (value == null) return "";
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "object") {
    if ("richText" in value) {
      return value.richText.map((part) => part.text).join("");
    }
    if ("result" in value) {
      return String(value.result ?? "");
    }
    if ("text" in value) {
      return String(value.text ?? "");
    }
    return "";
  }
  return String(value).trim();
}

export async function importSongsFromExcel(
  _prevState: ImportState,
  formData: FormData,
): Promise<ImportState> {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { status: "done", successCount: 0, errors: ["파일을 선택해주세요."] };
  }

  const buffer = await file.arrayBuffer();
  const workbook = new ExcelJS.Workbook();
  try {
    await workbook.xlsx.load(buffer);
  } catch {
    return { status: "done", successCount: 0, errors: ["엑셀 파일을 읽을 수 없습니다."] };
  }

  const sheet = workbook.worksheets[0];
  if (!sheet) {
    return { status: "done", successCount: 0, errors: ["시트를 찾을 수 없습니다."] };
  }

  const headerByCol = new Map<number, string>();
  sheet.getRow(1).eachCell((cell, colNumber) => {
    headerByCol.set(colNumber, cellToString(cell.value));
  });

  const rows: { rowNumber: number; values: Record<string, string> }[] = [];
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const values: Record<string, string> = {};
    row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      const header = headerByCol.get(colNumber);
      if (!header) return;
      values[header] = cellToString(cell.value);
    });
    rows.push({ rowNumber, values });
  });

  if (rows.length === 0) {
    return { status: "done", successCount: 0, errors: ["업로드할 데이터가 없습니다."] };
  }

  const supabase = await createClient();

  const [{ data: artists }, { data: categories }, { data: attributes }] =
    await Promise.all([
      supabase.from("artists").select("id, name"),
      supabase.from("categories").select("id, name, classification"),
      supabase.from("attributes").select("id, name"),
    ]);

  const artistIdByName = new Map((artists ?? []).map((a) => [a.name, a.id]));
  const categoryIdByKey = new Map(
    (categories ?? []).map((c) => [`${c.classification}:${c.name}`, c.id]),
  );
  const attributeList = attributes ?? [];

  const errors: string[] = [];
  let successCount = 0;

  for (const { rowNumber, values } of rows) {
    const label = `${rowNumber}행`;

    const title = (values["제목"] ?? "").trim();
    if (!title) {
      errors.push(`${label}: 제목이 없어 건너뛰었습니다.`);
      continue;
    }

    const artistName = (values["아티스트"] ?? "").trim();
    const artistId = artistIdByName.get(artistName);
    if (!artistId) {
      errors.push(
        `${label}: 아티스트 "${artistName}"를 찾을 수 없어 건너뛰었습니다.`,
      );
      continue;
    }

    const bpmRaw = (values["BPM"] ?? "").trim();
    let bpm: number | null = null;
    if (bpmRaw) {
      const parsedBpm = Number(bpmRaw);
      if (!Number.isInteger(parsedBpm) || parsedBpm <= 0) {
        errors.push(`${label}: BPM 값이 올바르지 않아 건너뛰었습니다.`);
        continue;
      }
      bpm = parsedBpm;
    }

    let hasScoreError = false;
    const scores: { attributeId: string; score: number }[] = [];
    for (const attribute of attributeList) {
      const raw = (values[attribute.name] ?? "").trim();
      if (!raw) continue;
      const num = Number(raw);
      if (!Number.isInteger(num) || num < -50 || num > 50) {
        errors.push(
          `${label}: "${attribute.name}" 점수는 -50에서 50 사이의 정수여야 합니다.`,
        );
        hasScoreError = true;
        break;
      }
      scores.push({ attributeId: attribute.id, score: num });
    }
    if (hasScoreError) continue;

    const categoryText = (values["카테고리"] ?? "").trim();
    const categoryIds: string[] = [];
    const unmatchedCategories: string[] = [];
    if (categoryText) {
      for (const part of categoryText
        .split(",")
        .map((entry) => entry.trim())
        .filter(Boolean)) {
        const categoryId = categoryIdByKey.get(part);
        if (categoryId) {
          categoryIds.push(categoryId);
        } else {
          unmatchedCategories.push(part);
        }
      }
    }

    const songValue = {
      title,
      artist_id: artistId,
      song_key: (values["조성"] ?? "").trim() || null,
      bpm,
      genre: (values["장르"] ?? "").trim() || null,
      remarks: (values["비고"] ?? "").trim() || null,
    };

    const existingId = (values["곡ID"] ?? "").trim();
    let songId = existingId;
    if (existingId) {
      const { error } = await supabase
        .from("songs")
        .update(songValue)
        .eq("id", existingId);
      if (error) {
        errors.push(`${label}: 저장에 실패했습니다 (${error.message}).`);
        continue;
      }
    } else {
      const { data, error } = await supabase
        .from("songs")
        .insert(songValue)
        .select("id")
        .single();
      if (error || !data) {
        errors.push(
          `${label}: 저장에 실패했습니다 (${error?.message ?? "알 수 없는 오류"}).`,
        );
        continue;
      }
      songId = data.id;
    }

    const categoriesSynced = await syncSongCategories(supabase, songId, categoryIds);
    if (!categoriesSynced.ok) {
      errors.push(`${label}: ${categoriesSynced.error}`);
    }

    const attributesSynced = await syncSongAttributes(supabase, songId, scores);
    if (!attributesSynced.ok) {
      errors.push(`${label}: ${attributesSynced.error}`);
    }

    if (unmatchedCategories.length > 0) {
      errors.push(
        `${label}: 카테고리 "${unmatchedCategories.join(", ")}"를 찾을 수 없어 제외했습니다.`,
      );
    }

    successCount++;
  }

  revalidatePath("/admin/songs");

  return { status: "done", successCount, errors };
}
