import Link from "next/link";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_admin")
    .eq("id", user.id)
    .single();

  if (!profile?.is_admin) {
    redirect("/");
  }

  return (
    <div className="flex flex-1 flex-col bg-zinc-50 dark:bg-black">
      <header className="border-b border-zinc-200 px-6 py-4 dark:border-zinc-800">
        <nav className="flex items-center gap-4">
          <Link
            href="/admin"
            className="font-semibold text-black dark:text-zinc-50"
          >
            관리자
          </Link>
          <Link
            href="/admin/agencies"
            className="text-sm text-zinc-600 hover:underline dark:text-zinc-400"
          >
            기획사
          </Link>
          <Link
            href="/admin/artists"
            className="text-sm text-zinc-600 hover:underline dark:text-zinc-400"
          >
            아티스트
          </Link>
          <Link
            href="/admin/albums"
            className="text-sm text-zinc-600 hover:underline dark:text-zinc-400"
          >
            앨범
          </Link>
          <Link
            href="/admin/songs"
            className="text-sm text-zinc-600 hover:underline dark:text-zinc-400"
          >
            곡
          </Link>
          <Link
            href="/admin/categories"
            className="text-sm text-zinc-600 hover:underline dark:text-zinc-400"
          >
            카테고리
          </Link>
          <Link
            href="/admin/attributes"
            className="text-sm text-zinc-600 hover:underline dark:text-zinc-400"
          >
            속성
          </Link>
          <Link
            href="/"
            className="ml-auto text-sm text-zinc-600 hover:underline dark:text-zinc-400"
          >
            사이트로 돌아가기
          </Link>
        </nav>
      </header>
      <main className="flex flex-1 flex-col px-6 py-8">{children}</main>
    </div>
  );
}
