import Link from "next/link";

export default function AdminHome() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">
        관리자 메뉴
      </h1>
      <ul className="flex flex-col gap-2">
        <li>
          <Link
            href="/admin/agencies"
            className="text-black underline dark:text-zinc-50"
          >
            기획사 관리
          </Link>
        </li>
        <li>
          <Link
            href="/admin/artists"
            className="text-black underline dark:text-zinc-50"
          >
            아티스트 관리
          </Link>
        </li>
        <li>
          <Link
            href="/admin/albums"
            className="text-black underline dark:text-zinc-50"
          >
            앨범 관리
          </Link>
        </li>
        <li>
          <Link
            href="/admin/songs"
            className="text-black underline dark:text-zinc-50"
          >
            곡 관리
          </Link>
        </li>
        <li>
          <Link
            href="/admin/categories"
            className="text-black underline dark:text-zinc-50"
          >
            카테고리 관리
          </Link>
        </li>
        <li>
          <Link
            href="/admin/attributes"
            className="text-black underline dark:text-zinc-50"
          >
            속성 관리
          </Link>
        </li>
      </ul>
    </div>
  );
}
