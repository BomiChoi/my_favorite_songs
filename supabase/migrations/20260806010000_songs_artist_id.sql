-- Gives songs a direct artist_id (the performing artist), instead of only
-- being inferable transitively through whichever album happens to track
-- them. This lets the admin UI restrict "add track to album" pickers to
-- only that album's artist's songs, even for songs not yet on any album.

alter table songs add column artist_id uuid references artists (id);

-- Backfill from the album(s) each song is currently tracked under.
update songs set artist_id = (
  select albums.artist_id
  from album_tracks
  join albums on albums.id = album_tracks.album_id
  where album_tracks.song_id = songs.id
  limit 1
)
where artist_id is null;

alter table songs alter column artist_id set not null;

create index songs_artist_id_idx on songs (artist_id);
