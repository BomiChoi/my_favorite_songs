import { sortByField, type SortDir } from "@/app/sortable-th";

// 곡 관리 화면과 엑셀 다운로드가 같은 필터/정렬 결과를 내도록 공유하는 로직.

export type SongListQuery = {
  q: string;
  artistFilter: string;
  genreFilter: string;
  categoryFilter: string;
  sortField: string;
  sortDir: SortDir;
};

// 곡 목록 화면 URL의 검색 파라미터 이름(q, artist, genre, category, sort, dir)을 읽는다.
export function parseSongListQuery(
  get: (key: string) => string | undefined,
): SongListQuery {
  const dir = get("dir");
  return {
    q: (get("q") ?? "").trim(),
    artistFilter: get("artist") ?? "",
    genreFilter: get("genre") ?? "",
    categoryFilter: get("category") ?? "",
    sortField: get("sort") ?? "",
    sortDir: dir === "asc" || dir === "desc" ? dir : "",
  };
}

// 수록 앨범을 발매일 순으로 정렬해 "앨범명:트랙번호, ..." 형식으로 만든다.
export function buildAlbumDisplay(
  albums: { id: string; title: string; release_date: string | null }[],
  albumTracks: { song_id: string; album_id: string; track_number: number }[],
): (songId: string) => string {
  const albumById = new Map(albums.map((album) => [album.id, album]));
  const tracksBySongId = new Map<string, { album_id: string; track_number: number }[]>();
  for (const row of albumTracks) {
    const tracks = tracksBySongId.get(row.song_id) ?? [];
    tracks.push({ album_id: row.album_id, track_number: row.track_number });
    tracksBySongId.set(row.song_id, tracks);
  }

  return (songId) =>
    [...(tracksBySongId.get(songId) ?? [])]
      .filter((track) => albumById.has(track.album_id))
      .sort((a, b) => {
        const dateA = albumById.get(a.album_id)?.release_date;
        const dateB = albumById.get(b.album_id)?.release_date;
        if (dateA && dateB) return dateA.localeCompare(dateB);
        if (dateA) return -1;
        if (dateB) return 1;
        return 0;
      })
      .map((track) => `${albumById.get(track.album_id)!.title}:${track.track_number}`)
      .join(", ");
}

type ListableSong = {
  id: string;
  title: string;
  artist_id: string;
  genre: string | null;
  bpm: number | null;
};

export function filterAndSortSongs<T extends ListableSong>(
  songs: T[],
  query: SongListQuery,
  lookups: {
    artistNameById: Map<string, string>;
    categoryIdsBySongId: Map<string, string[]>;
    // 카테고리 정렬 기준. 화면에 보이는 카테고리 이름 목록.
    categoryNamesBySongId: Map<string, string[]>;
    albumDisplayForSong: (songId: string) => string;
  },
): T[] {
  const { q, artistFilter, genreFilter, categoryFilter, sortField, sortDir } = query;
  const { artistNameById, categoryIdsBySongId, categoryNamesBySongId, albumDisplayForSong } =
    lookups;

  const filtered = songs.filter((song) => {
    if (artistFilter && song.artist_id !== artistFilter) return false;
    if (genreFilter && song.genre !== genreFilter) return false;
    if (
      categoryFilter &&
      !(categoryIdsBySongId.get(song.id) ?? []).includes(categoryFilter)
    ) {
      return false;
    }
    if (q) {
      const artistName = artistNameById.get(song.artist_id) ?? "";
      const haystack = `${song.title} ${artistName}`.toLowerCase();
      if (!haystack.includes(q.toLowerCase())) return false;
    }
    return true;
  });

  return sortByField(
    filtered,
    sortField,
    sortDir,
    (song, field) => {
      switch (field) {
        case "title":
          return song.title;
        case "artist":
          return artistNameById.get(song.artist_id) ?? "";
        case "album":
          return albumDisplayForSong(song.id);
        case "genre":
          return song.genre;
        case "bpm":
          return song.bpm;
        case "category":
          return (categoryNamesBySongId.get(song.id) ?? []).join(", ");
        default:
          return null;
      }
    },
    // 앨범 열의 트랙번호가 1, 10, 2 순이 아니라 1, 2, 10 순으로 정렬되도록
    { numeric: sortField === "album" },
  );
}
