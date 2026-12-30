-- Jisr platform database (Cloudflare D1). Safe to run more than once.

-- one row per store
CREATE TABLE IF NOT EXISTS stores (
  slug    TEXT PRIMARY KEY,          -- رابط المتجر: <slug>.jisroman.com
  name    TEXT NOT NULL,
  plan    TEXT NOT NULL DEFAULT 'basic',
  status  TEXT NOT NULL DEFAULT 'active',   -- active | suspended
  expires TEXT NOT NULL DEFAULT '',         -- yyyy-mm-dd, empty = no end date
  pass    TEXT NOT NULL DEFAULT '',         -- store admin password (salted PBKDF2)
  owner   TEXT NOT NULL DEFAULT '',         -- owner's name
  phone   TEXT NOT NULL DEFAULT '',
  domain  TEXT NOT NULL DEFAULT '',         -- optional custom domain
  note    TEXT NOT NULL DEFAULT '',
  created TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS stores_domain ON stores(domain);

-- store data: one row per record (settings, categories, products, coupons, signups, customers, orders)
CREATE TABLE IF NOT EXISTS rows (
  store TEXT NOT NULL,
  tbl   TEXT NOT NULL,
  k     TEXT NOT NULL,     -- record key (id, code, phone...)
  pos   INTEGER NOT NULL,  -- order inside the table
  data  TEXT NOT NULL,     -- the record as JSON
  PRIMARY KEY (store, tbl, k)
);

-- uploaded images and UV print files, split into parts
CREATE TABLE IF NOT EXISTS files (
  id      TEXT PRIMARY KEY,
  store   TEXT NOT NULL,
  mime    TEXT NOT NULL,
  name    TEXT NOT NULL DEFAULT '',
  size    INTEGER NOT NULL DEFAULT 0,
  parts   INTEGER NOT NULL DEFAULT 1,
  created TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS files_store ON files(store);
CREATE TABLE IF NOT EXISTS file_parts (
  id   TEXT NOT NULL,
  n    INTEGER NOT NULL,
  data BLOB NOT NULL,
  PRIMARY KEY (id, n)
);

-- subscription payments recorded by the platform owner
CREATE TABLE IF NOT EXISTS payments (
  id     TEXT PRIMARY KEY,
  store  TEXT NOT NULL,
  amount REAL NOT NULL DEFAULT 0,
  months INTEGER NOT NULL DEFAULT 0,
  date   TEXT NOT NULL DEFAULT '',
  note   TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS payments_store ON payments(store);

-- failed login counter (blocks guessing)
CREATE TABLE IF NOT EXISTS logins (
  k     TEXT PRIMARY KEY,
  fails INTEGER NOT NULL DEFAULT 0,
  until INTEGER NOT NULL DEFAULT 0
);

-- staff logins for a store (advanced plan): see orders, preparation and appointments only
CREATE TABLE IF NOT EXISTS staff (
  id      TEXT PRIMARY KEY,
  store   TEXT NOT NULL,
  name    TEXT NOT NULL,
  pass    TEXT NOT NULL,
  created TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS staff_store ON staff(store);
