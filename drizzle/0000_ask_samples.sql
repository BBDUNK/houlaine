CREATE TABLE IF NOT EXISTS ask_samples (
  owner_id TEXT NOT NULL,
  sample_id TEXT NOT NULL,
  payload TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (owner_id, sample_id)
);
