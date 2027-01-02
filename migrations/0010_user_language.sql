-- Persist the recipient UI language for account mail.
-- Missing or unknown values fall back to Spanish in the mail sender.

ALTER TABLE user ADD COLUMN language TEXT;
