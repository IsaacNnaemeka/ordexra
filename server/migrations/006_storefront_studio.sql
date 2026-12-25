CREATE TABLE storefronts (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  business_id INTEGER NOT NULL UNIQUE REFERENCES businesses(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE CHECK (length(slug) BETWEEN 1 AND 100 AND slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  draft JSONB NOT NULL CHECK (jsonb_typeof(draft) = 'object'),
  revision INTEGER NOT NULL DEFAULT 1 CHECK (revision > 0),
  active_version INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by INTEGER NOT NULL REFERENCES business_registrations(business_id) ON DELETE CASCADE
);

CREATE TABLE storefront_versions (
  storefront_id INTEGER NOT NULL REFERENCES storefronts(id) ON DELETE CASCADE,
  version INTEGER NOT NULL CHECK (version > 0),
  configuration JSONB NOT NULL CHECK (jsonb_typeof(configuration) = 'object'),
  published_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  published_by INTEGER NOT NULL REFERENCES business_registrations(business_id) ON DELETE CASCADE,
  PRIMARY KEY (storefront_id, version)
);

ALTER TABLE storefronts ADD FOREIGN KEY (id, active_version)
  REFERENCES storefront_versions(storefront_id, version) DEFERRABLE;

CREATE TABLE storefront_history (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  storefront_id INTEGER NOT NULL REFERENCES storefronts(id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK (action IN ('publish', 'unpublish', 'restore', 'rename')),
  version INTEGER,
  actor INTEGER NOT NULL REFERENCES business_registrations(business_id) ON DELETE CASCADE,
  details JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (storefront_id, version) REFERENCES storefront_versions(storefront_id, version)
);
CREATE INDEX storefront_history_recent ON storefront_history(storefront_id, id DESC);

CREATE TABLE storefront_media (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  url TEXT NOT NULL CHECK (length(url) <= 2048),
  kind TEXT NOT NULL CHECK (kind IN ('logo', 'favicon', 'hero', 'cover', 'product', 'service', 'gallery', 'banner')),
  label TEXT NOT NULL CHECK (length(label) BETWEEN 1 AND 120),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (business_id, kind, url)
);
