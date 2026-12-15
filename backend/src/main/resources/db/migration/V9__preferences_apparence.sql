ALTER TABLE preference_notification
  ADD COLUMN theme VARCHAR(10) NOT NULL DEFAULT 'system',
  ADD COLUMN langue VARCHAR(2) NOT NULL DEFAULT 'fr',
  ADD COLUMN palette VARCHAR(12) NOT NULL DEFAULT 'ocean',
  ADD CONSTRAINT ck_preference_theme CHECK (theme IN ('light', 'dark', 'system')),
  ADD CONSTRAINT ck_preference_langue CHECK (langue IN ('fr', 'en', 'ar')),
  ADD CONSTRAINT ck_preference_palette CHECK (palette IN ('ocean', 'indigo', 'terracotta'));
