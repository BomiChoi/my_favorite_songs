"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export type GroupMemberFormState = { error: string | null };

export async function addGroupMember(
  groupId: string,
  _prevState: GroupMemberFormState,
  formData: FormData,
): Promise<GroupMemberFormState> {
  const memberId = formData.get("member_id");

  if (typeof memberId !== "string" || !memberId) {
    return { error: "멤버로 추가할 아티스트를 선택해주세요." };
  }
  if (memberId === groupId) {
    return { error: "그룹 자기 자신을 멤버로 추가할 수 없습니다." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("group_members").insert({
    group_id: groupId,
    member_id: memberId,
  });

  if (error) {
    return { error: `추가에 실패했습니다: ${error.message}` };
  }

  const path = `/admin/artists/${groupId}/edit`;
  revalidatePath(path);
  redirect(path);
}

export async function removeGroupMember(groupId: string, rowId: string) {
  const supabase = await createClient();
  await supabase.from("group_members").delete().eq("id", rowId);

  const path = `/admin/artists/${groupId}/edit`;
  revalidatePath(path);
  redirect(path);
}
