import Link from "next/link";

import { logout } from "@/app/actions";
import { createClient } from "@/lib/supabase/server";

const navLinkClass =
  "text-sm text-zinc-600 hover:underline dark:text-zinc-400";

export async function NavBar() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: profile } = user
    ? await supabase
        .from("profiles")
        .select("is_admin")
        .eq("id", user.id)
        .single()
    : { data: null };

  return (
    <header className="border-b border-zinc-200 dark:border-zinc-800">
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3">
        <nav className="flex flex-wrap items-center gap-4">
          <Link
            href="/"
            className="font-semibold text-black dark:text-zinc-50"
          >
            My Favorite Songs
          </Link>
          <Link href="/artists" className={navLinkClass}>
            아티스트
          </Link>
          <Link href="/albums" className={navLinkClass}>
            앨범
          </Link>
          <Link href="/songs" className={navLinkClass}>
            곡
          </Link>
          <Link href="/classification" className={navLinkClass}>
            노래 분류표
          </Link>
          <Link href="/daily-song" className={navLinkClass}>
            오늘의 추천곡
          </Link>
          <Link href="/lyrics-quiz" className={navLinkClass}>
            가사 퀴즈
          </Link>
        </nav>

        <nav className="flex flex-wrap items-center gap-3 text-sm">
          {user ? (
            <>
              <Link href="/favorites" className={navLinkClass}>
                즐겨찾기
              </Link>
              {profile?.is_admin ? (
                <Link href="/admin" className={navLinkClass}>
                  관리자
                </Link>
              ) : null}
              <span className="text-zinc-500 dark:text-zinc-500">
                {user.email}
              </span>
              <form action={logout}>
                <button
                  type="submit"
                  className="font-medium text-black underline dark:text-zinc-50"
                >
                  로그아웃
                </button>
              </form>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="font-medium text-black underline dark:text-zinc-50"
              >
                로그인
              </Link>
              <Link
                href="/signup"
                className="font-medium text-black underline dark:text-zinc-50"
              >
                회원가입
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
