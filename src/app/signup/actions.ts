"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export type SignupState = {
  error: string | null;
  success: boolean;
};

export async function signup(
  _prevState: SignupState,
  formData: FormData,
): Promise<SignupState> {
  const name = formData.get("name");
  const email = formData.get("email");
  const password = formData.get("password");
  const passwordConfirm = formData.get("passwordConfirm");

  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string" ||
    typeof passwordConfirm !== "string" ||
    !name ||
    !email ||
    !password
  ) {
    return { error: "모든 항목을 입력해주세요.", success: false };
  }

  if (password !== passwordConfirm) {
    return { error: "비밀번호가 일치하지 않습니다.", success: false };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { name } },
  });

  if (error) {
    return { error: "회원가입에 실패했습니다. 다시 시도해주세요.", success: false };
  }

  // If email confirmation is disabled on the project, signUp returns an
  // active session immediately - otherwise the user must confirm by email
  // before a session exists.
  if (data.session) {
    revalidatePath("/", "layout");
    redirect("/");
  }

  return { error: null, success: true };
}
