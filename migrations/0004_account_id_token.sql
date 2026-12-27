-- Migration: Better Auth 1.7 account idToken
-- Schema validation requires the optional provider ID token column.

ALTER TABLE account ADD COLUMN id_token TEXT;
