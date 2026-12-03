// 오늘의 추천곡 선정 로직. 날짜만을 씨드로 쓰기 때문에 같은 날 접속한
// 사용자는 몇 번을 새로고침해도, 서로 다른 사람이어도 같은 곡을 본다.
// 날짜 기준은 한국 시간(Asia/Seoul)이라 서버 지역에 영향받지 않는다.

const SEOUL_DATE_FORMATTER = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

// "YYYY-MM-DD" (한국 시간 기준)
export function getSeoulDateKey(now: Date = new Date()): string {
  const parts = SEOUL_DATE_FORMATTER.formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((entry) => entry.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function formatDateKeyKorean(dateKey: string): string {
  const [year, month, day] = dateKey.split("-");
  return `${year}년 ${Number(month)}월 ${Number(day)}일`;
}

// FNV-1a 32비트. 날짜+곡 id를 섞어 곡마다 그날의 점수를 만든다.
function hash32(input: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

// 그날 점수가 가장 높은 곡을 고른다. 날짜를 곡 수로 나눈 나머지를 쓰는
// 방식과 달리, 곡이 추가·삭제돼도 그날의 추천곡이 바뀔 확률이 1/곡 수로
// 낮아 하루 동안 결과가 거의 유지된다.
export function pickDailySongId(dateKey: string, songIds: string[]): string | null {
  let pickedId: string | null = null;
  let pickedHash = -1;

  for (const songId of songIds) {
    const songHash = hash32(`${dateKey}:${songId}`);
    // 해시가 같은 경우에도 입력 순서와 무관하게 같은 곡이 나오도록 id로 가린다.
    if (
      songHash > pickedHash ||
      (songHash === pickedHash && pickedId !== null && songId < pickedId)
    ) {
      pickedHash = songHash;
      pickedId = songId;
    }
  }

  return pickedId;
}
