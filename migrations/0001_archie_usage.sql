-- Run once on a new D1 binding. Does not read or change the archive.
CREATE TABLE IF NOT EXISTS archie_usage (
  scope TEXT PRIMARY KEY,
  revision INTEGER NOT NULL,
  counters TEXT NOT NULL
) WITHOUT ROWID;
