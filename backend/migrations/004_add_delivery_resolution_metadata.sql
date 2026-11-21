
USE smart_food_redistribution;

ALTER TABLE delivery_assignments
    ADD COLUMN resolved_at DATETIME NULL AFTER status,

    ADD COLUMN resolution_reason VARCHAR(255) NULL
        AFTER resolved_at,

    ADD COLUMN resolved_by_user_id INT NULL
        AFTER resolution_reason,

    ADD INDEX idx_delivery_assignments_resolved_by_user_id
        (resolved_by_user_id),

    ADD CONSTRAINT fk_delivery_assignments_resolved_by_user
        FOREIGN KEY (resolved_by_user_id)
        REFERENCES users (user_id)
        ON DELETE SET NULL;
