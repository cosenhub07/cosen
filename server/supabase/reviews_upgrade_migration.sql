-- ============================================================
-- Cosen Marketplace — Review & Rating System Upgrade Migration
-- Run once in Supabase SQL Editor to enable Seller Replies
-- and keep ratings synced across INSERT, UPDATE, and DELETE.
-- ============================================================

-- 1. Add seller public reply columns to reviews
ALTER TABLE reviews
  ADD COLUMN IF NOT EXISTS seller_reply VARCHAR(500) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS seller_replied_at TIMESTAMPTZ;

-- 2. Upgrade rating recalculation trigger to handle INSERT, UPDATE, and DELETE
CREATE OR REPLACE FUNCTION update_ratings_after_review()
RETURNS TRIGGER AS $$
DECLARE
  v_service_id  UUID;
  v_seller_id   UUID;
  v_avg_rating  NUMERIC(3,1);
  v_count       INTEGER;
BEGIN
  v_service_id := COALESCE(NEW.service_id, OLD.service_id);
  v_seller_id  := COALESCE(NEW.seller_id, OLD.seller_id);

  -- Recalculate service rating & review_count
  SELECT COALESCE(ROUND(AVG(rating)::NUMERIC, 1), 0), COUNT(*)
  INTO v_avg_rating, v_count
  FROM reviews
  WHERE service_id = v_service_id;

  UPDATE services
  SET rating = v_avg_rating, review_count = v_count
  WHERE id = v_service_id;

  -- Recalculate seller (user) rating & review_count
  SELECT COALESCE(ROUND(AVG(rating)::NUMERIC, 1), 0), COUNT(*)
  INTO v_avg_rating, v_count
  FROM reviews
  WHERE seller_id = v_seller_id;

  UPDATE users
  SET rating = v_avg_rating, review_count = v_count
  WHERE id = v_seller_id;

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS after_review_insert ON reviews;
DROP TRIGGER IF EXISTS after_review_change ON reviews;

CREATE TRIGGER after_review_change
AFTER INSERT OR UPDATE OF rating OR DELETE ON reviews
FOR EACH ROW EXECUTE FUNCTION update_ratings_after_review();
