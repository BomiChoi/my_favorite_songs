import Link from "next/link";

export function FavoriteButton({
  isFavorited,
  isLoggedIn,
  toggleAction,
  className,
}: {
  isFavorited: boolean;
  isLoggedIn: boolean;
  toggleAction: () => Promise<void>;
  className?: string;
}) {
  if (!isLoggedIn) {
    return (
      <Link
        href="/login"
        aria-label="로그인하면 즐겨찾기할 수 있어요"
        className={className ?? "text-zinc-400 dark:text-zinc-600"}
      >
        ☆
      </Link>
    );
  }

  return (
    <form action={toggleAction}>
      <button
        type="submit"
        aria-label={isFavorited ? "즐겨찾기 해제" : "즐겨찾기 추가"}
        className={className ?? "text-black dark:text-zinc-50"}
      >
        {isFavorited ? "★" : "☆"}
      </button>
    </form>
  );
}
