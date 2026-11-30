-- Marks the load-test accounts created by seed.py as email-verified.
-- Checkout requires a verified email, and verification links are sent by
-- email, so the test accounts are verified directly in the database:
--   scripts/db-sql.sh local|gcp < locust/verify-users.sql
UPDATE users
SET email_verified = true, email_verified_at = NOW()
WHERE username LIKE 'loadtest\_%' AND email_verified = false;
