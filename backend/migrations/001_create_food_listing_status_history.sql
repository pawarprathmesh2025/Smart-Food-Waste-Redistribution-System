
CREATE TABLE IF NOT EXISTS food_listing_status_history (
    history_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    listing_id INT NOT NULL,

    previous_status ENUM(
        'AVAILABLE',
        'MATCHED',
        'PICKED_UP',
        'DELIVERED',
        'EXPIRED',
        'CANCELLED'
    ) NOT NULL,

    new_status ENUM(
        'AVAILABLE',
        'MATCHED',
        'PICKED_UP',
        'DELIVERED',
        'EXPIRED',
        'CANCELLED'
    ) NOT NULL,

    reason VARCHAR(100) NOT NULL,
    changed_by_user_id INT NULL,
    changed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_listing_status_changed
        CHECK (previous_status <> new_status),

    CONSTRAINT fk_listing_history_listing
        FOREIGN KEY (listing_id)
        REFERENCES food_listings(listing_id),

    CONSTRAINT fk_listing_history_user
        FOREIGN KEY (changed_by_user_id)
        REFERENCES users(user_id)
        ON DELETE SET NULL,

    INDEX idx_listing_history_timeline
        (listing_id, changed_at),

    INDEX idx_listing_history_status_date
        (new_status, changed_at)
) ENGINE=InnoDB;
