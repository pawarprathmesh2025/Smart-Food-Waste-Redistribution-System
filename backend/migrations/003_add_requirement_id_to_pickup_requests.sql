USE smart_food_redistribution;

ALTER TABLE pickup_requests
    ADD COLUMN requirement_id INT NULL AFTER recipient_id,
    ADD INDEX idx_pickup_requests_requirement_id (requirement_id),
    ADD CONSTRAINT fk_pickup_requests_requirement
        FOREIGN KEY (requirement_id)
        REFERENCES recipient_requirements (requirement_id);
