export const ARTIST_TYPE_LABEL: Record<string, string> = {
  group: "그룹",
  solo: "솔로",
  other: "기타",
};

export const SEASON_LABEL: Record<string, string> = {
  spring: "봄",
  summer: "여름",
  fall: "가을",
  winter: "겨울",
};

const PITCH_CLASSES = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B",
];

export const SONG_KEY_OPTIONS = [
  ...PITCH_CLASSES.map((pitch) => `${pitch} Major`),
  ...PITCH_CLASSES.map((pitch) => `${pitch} Minor`),
];
