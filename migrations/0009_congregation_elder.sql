-- Minimal elder mark for coordinator assignment.
-- Publisher, profile, and responsibility modules stay out of this change.

ALTER TABLE user_tenants ADD COLUMN is_elder INTEGER NOT NULL DEFAULT 0;

UPDATE user_tenants SET is_elder = 1 WHERE role = 'coordinator';
