"use client";

import Link from "next/link";
import { useActionState } from "react";

import { signup, type SignupState } from "./actions";

const initialState: SignupState = { error: null, success: false };

export default function SignupPage() {
  const [state, formAction, isPending] = useActionState(signup, initialState);

  if (state.success) {
    return (
      <div className="flex flex-1 items-center justify-center bg-zinc-50 px-6 text-center dark:bg-black">
        <div className="flex max-w-sm flex-col gap-3">
          <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">
            가입 확인 이메일을 보냈어요
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            받으신 이메일의 링크를 눌러 인증을 완료한 뒤 로그인해주세요.
          </p>
          <Link
            href="/login"
            className="text-sm font-medium text-black underline dark:text-zinc-50"
          >
            로그인 페이지로 이동
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 items-center justify-center bg-zinc-50 px-6 dark:bg-black">
      <form action={formAction} className="flex w-full max-w-sm flex-col gap-4">
        <div className="flex flex-col gap-1 text-center">
          <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">
            회원가입
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            My Favorite Songs
          </p>
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="name"
            className="text-sm text-zinc-700 dark:text-zinc-300"
          >
            이름
          </label>
          <input
            id="name"
            name="name"
            type="text"
            required
            autoComplete="name"
            className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-black dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="email"
            className="text-sm text-zinc-700 dark:text-zinc-300"
          >
            이메일
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-black dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="password"
            className="text-sm text-zinc-700 dark:text-zinc-300"
          >
            비밀번호
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={6}
            autoComplete="new-password"
            className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-black dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
          />
          <span className="text-xs text-zinc-500 dark:text-zinc-500">
            6자 이상 입력해주세요.
          </span>
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="passwordConfirm"
            className="text-sm text-zinc-700 dark:text-zinc-300"
          >
            비밀번호 확인
          </label>
          <input
            id="passwordConfirm"
            name="passwordConfirm"
            type="password"
            required
            minLength={6}
            autoComplete="new-password"
            className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-black dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
          />
        </div>

        {state.error ? (
          <p className="text-sm text-red-600 dark:text-red-400">
            {state.error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={isPending}
          className="rounded-md bg-black px-4 py-2 text-white transition-colors hover:bg-zinc-800 disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
        >
          {isPending ? "가입 중..." : "회원가입"}
        </button>

        <p className="text-center text-sm text-zinc-600 dark:text-zinc-400">
          이미 계정이 있으신가요?{" "}
          <Link
            href="/login"
            className="font-medium text-black underline dark:text-zinc-50"
          >
            로그인
          </Link>
        </p>
      </form>
    </div>
  );
}
