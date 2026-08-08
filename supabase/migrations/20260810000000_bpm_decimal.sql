-- Allow fractional BPM values (e.g. 128.5) instead of integers only.
alter table songs alter column bpm type numeric(6, 2);
