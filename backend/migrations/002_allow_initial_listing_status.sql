USE smart_food_redistribution;

ALTER TABLE food_listing_status_history
MODIFY COLUMN previous_status ENUM(
    'AVAILABLE',
    'MATCHED',
    'PICKED_UP',
    'DELIVERED',
    'EXPIRED',
    'CANCELLED'
) NULL;

ALTER TABLE food_listing_status_history
DROP CHECK chk_listing_status_changed;

ALTER TABLE food_listing_status_history
ADD CONSTRAINT chk_listing_status_changed
CHECK (
    previous_status IS NULL
    OR previous_status <> new_status
);