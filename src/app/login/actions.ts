"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export async function login(
  _prevState: string | null,
  formData: FormData,
): Promise<string | null> {
  const email = formData.get("email");
  const password = formData.get("password");

  if (typeof email !== "string" || typeof password !== "string") {
    return "이메일과 비밀번호를 입력해주세요.";
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return "이메일 또는 비밀번호가 올바르지 않습니다.";
  }

  revalidatePath("/", "layout");
  redirect("/");
}
