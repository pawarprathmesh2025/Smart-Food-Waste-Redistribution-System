CREATE DATABASE IF NOT EXISTS smart_food_redistribution;
USE smart_food_redistribution;

-- =====================================================
-- 1. ROLES
-- =====================================================
CREATE TABLE ROLES (
    role_id INT AUTO_INCREMENT PRIMARY KEY,
    role_name VARCHAR(50) NOT NULL UNIQUE,
    description VARCHAR(255)
) ENGINE=InnoDB;

-- =====================================================
-- 2. USERS
-- =====================================================
CREATE TABLE USERS (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    role_id INT NOT NULL,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    phone VARCHAR(15),
    status ENUM('ACTIVE', 'INACTIVE', 'SUSPENDED') NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_users_role
        FOREIGN KEY (role_id) REFERENCES ROLES(role_id),
    INDEX idx_users_role_id (role_id)
) ENGINE=InnoDB;

-- =====================================================
-- 3. LOCATIONS
-- =====================================================
CREATE TABLE LOCATIONS (
    location_id INT AUTO_INCREMENT PRIMARY KEY,
    address VARCHAR(255) NOT NULL,
    area VARCHAR(100),
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    pincode VARCHAR(10),
    latitude DECIMAL(10,7),
    longitude DECIMAL(10,7)
) ENGINE=InnoDB;

-- =====================================================
-- 4. FOOD_CATEGORIES
-- =====================================================
CREATE TABLE FOOD_CATEGORIES (
    category_id INT AUTO_INCREMENT PRIMARY KEY,
    category_name VARCHAR(100) NOT NULL UNIQUE,
    description VARCHAR(255)
) ENGINE=InnoDB;

-- =====================================================
-- 5. FOOD_ITEMS
-- =====================================================
CREATE TABLE FOOD_ITEMS (
    food_item_id INT AUTO_INCREMENT PRIMARY KEY,
    category_id INT NOT NULL,
    food_name VARCHAR(150) NOT NULL,
    description VARCHAR(255),
    is_perishable BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT fk_food_items_category
        FOREIGN KEY (category_id) REFERENCES FOOD_CATEGORIES(category_id),
    INDEX idx_food_items_category_id (category_id)
) ENGINE=InnoDB;

-- =====================================================
-- 6. FOOD_DONORS
-- =====================================================
CREATE TABLE FOOD_DONORS (
    donor_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    location_id INT NOT NULL,
    organization_name VARCHAR(150) NOT NULL,
    donor_type ENUM('RESTAURANT', 'HOTEL', 'HOSTEL', 'CANTEEN', 'EVENT', 'OTHER') NOT NULL,
    registration_date DATE NOT NULL,
    verification_status ENUM('PENDING', 'VERIFIED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
    CONSTRAINT fk_food_donors_user
        FOREIGN KEY (user_id) REFERENCES USERS(user_id),
    CONSTRAINT fk_food_donors_location
        FOREIGN KEY (location_id) REFERENCES LOCATIONS(location_id),
    INDEX idx_food_donors_location_id (location_id),
    INDEX idx_food_donors_verification_status (verification_status)
) ENGINE=InnoDB;

-- =====================================================
-- 7. RECIPIENT_ORGANIZATIONS
-- =====================================================
CREATE TABLE RECIPIENT_ORGANIZATIONS (
    recipient_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    location_id INT NOT NULL,
    organization_name VARCHAR(150) NOT NULL,
    organization_type ENUM('NGO', 'SHELTER', 'FOOD_BANK', 'COMMUNITY_KITCHEN', 'ORPHANAGE', 'OTHER') NOT NULL,
    capacity INT,
    verification_status ENUM('PENDING', 'VERIFIED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
    registration_date DATE NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_recipient_org_user
        FOREIGN KEY (user_id) REFERENCES USERS(user_id),
    CONSTRAINT fk_recipient_org_location
        FOREIGN KEY (location_id) REFERENCES LOCATIONS(location_id),
    CONSTRAINT chk_recipient_capacity
        CHECK (capacity IS NULL OR capacity > 0),
    INDEX idx_recipient_org_location_id (location_id),
    INDEX idx_recipient_org_verification_status (verification_status)
) ENGINE=InnoDB;

-- =====================================================
-- 8. VOLUNTEERS
-- =====================================================
CREATE TABLE VOLUNTEERS (
    volunteer_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    location_id INT NOT NULL,
    vehicle_type ENUM('BIKE', 'CAR', 'VAN', 'OTHER') NOT NULL,
    availability_status ENUM('AVAILABLE', 'BUSY', 'OFFLINE') NOT NULL DEFAULT 'OFFLINE',
    verification_status ENUM('PENDING', 'VERIFIED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
    joined_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_volunteers_user
        FOREIGN KEY (user_id) REFERENCES USERS(user_id),
    CONSTRAINT fk_volunteers_location
        FOREIGN KEY (location_id) REFERENCES LOCATIONS(location_id),
    INDEX idx_volunteers_location_id (location_id),
    INDEX idx_volunteers_availability_status (availability_status)
) ENGINE=InnoDB;

-- =====================================================
-- 9. FOOD_LISTINGS
-- =====================================================
CREATE TABLE FOOD_LISTINGS (
    listing_id INT AUTO_INCREMENT PRIMARY KEY,
    donor_id INT NOT NULL,
    food_item_id INT NOT NULL,
    quantity DECIMAL(10,2) NOT NULL,
    unit VARCHAR(20) NOT NULL,
    prepared_at DATETIME,
    available_from DATETIME NOT NULL,
    safe_until DATETIME NOT NULL,
    status ENUM('AVAILABLE', 'MATCHED', 'PICKED_UP', 'DELIVERED', 'EXPIRED', 'CANCELLED') NOT NULL DEFAULT 'AVAILABLE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_food_listings_donor
        FOREIGN KEY (donor_id) REFERENCES FOOD_DONORS(donor_id),
    CONSTRAINT fk_food_listings_food_item
        FOREIGN KEY (food_item_id) REFERENCES FOOD_ITEMS(food_item_id),
    CONSTRAINT chk_food_listing_quantity
        CHECK (quantity > 0),
    CONSTRAINT chk_food_listing_time
        CHECK (safe_until > available_from),
    INDEX idx_food_listings_donor_id (donor_id),
    INDEX idx_food_listings_food_item_id (food_item_id),
    INDEX idx_food_listings_status_safe_until (status, safe_until)
) ENGINE=InnoDB;

-- =====================================================
-- 10. RECIPIENT_REQUIREMENTS
-- =====================================================
CREATE TABLE RECIPIENT_REQUIREMENTS (
    requirement_id INT AUTO_INCREMENT PRIMARY KEY,
    recipient_id INT NOT NULL,
    category_id INT NOT NULL,
    food_item_id INT NULL,
    quantity_required DECIMAL(10,2) NOT NULL,
    unit VARCHAR(20) NOT NULL,
    urgency ENUM('LOW', 'MEDIUM', 'HIGH', 'CRITICAL') NOT NULL DEFAULT 'MEDIUM',
    needed_by DATETIME NOT NULL,
    status ENUM('OPEN', 'PARTIALLY_FULFILLED', 'FULFILLED', 'CANCELLED') NOT NULL DEFAULT 'OPEN',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_requirements_recipient
        FOREIGN KEY (recipient_id) REFERENCES RECIPIENT_ORGANIZATIONS(recipient_id),
    CONSTRAINT fk_requirements_category
        FOREIGN KEY (category_id) REFERENCES FOOD_CATEGORIES(category_id),
    CONSTRAINT fk_requirements_food_item
        FOREIGN KEY (food_item_id) REFERENCES FOOD_ITEMS(food_item_id),
    CONSTRAINT chk_requirement_quantity
        CHECK (quantity_required > 0),
    INDEX idx_requirements_recipient_status (recipient_id, status),
    INDEX idx_requirements_urgency_needed_by (urgency, needed_by),
    INDEX idx_requirements_category_id (category_id),
    INDEX idx_requirements_food_item_id (food_item_id)
) ENGINE=InnoDB;

-- =====================================================
-- 11. PICKUP_REQUESTS
-- =====================================================
CREATE TABLE PICKUP_REQUESTS (
    pickup_request_id INT AUTO_INCREMENT PRIMARY KEY,
    listing_id INT NOT NULL,
    recipient_id INT NOT NULL,
    requested_quantity DECIMAL(10,2) NOT NULL,
    requested_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    scheduled_pickup_at DATETIME,
    status ENUM('PENDING', 'ASSIGNED', 'PICKED_UP', 'DELIVERED', 'CANCELLED') NOT NULL DEFAULT 'PENDING',
    CONSTRAINT fk_pickup_requests_listing
        FOREIGN KEY (listing_id) REFERENCES FOOD_LISTINGS(listing_id),
    CONSTRAINT fk_pickup_requests_recipient
        FOREIGN KEY (recipient_id) REFERENCES RECIPIENT_ORGANIZATIONS(recipient_id),
    CONSTRAINT chk_pickup_requested_quantity
        CHECK (requested_quantity > 0),
    INDEX idx_pickup_requests_listing_id (listing_id),
    INDEX idx_pickup_requests_recipient_status (recipient_id, status),
    INDEX idx_pickup_requests_scheduled_pickup (scheduled_pickup_at)
) ENGINE=InnoDB;

-- =====================================================
-- 12. DELIVERY_ASSIGNMENTS
-- =====================================================
CREATE TABLE DELIVERY_ASSIGNMENTS (
    assignment_id INT AUTO_INCREMENT PRIMARY KEY,
    pickup_request_id INT NOT NULL,
    volunteer_id INT NOT NULL,
    assigned_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    pickup_started_at DATETIME,
    picked_up_at DATETIME,
    delivered_at DATETIME,
    distance_km DECIMAL(8,2),
    status ENUM('ASSIGNED', 'IN_TRANSIT', 'DELIVERED', 'FAILED', 'CANCELLED') NOT NULL DEFAULT 'ASSIGNED',
    CONSTRAINT fk_delivery_assignments_pickup_request
        FOREIGN KEY (pickup_request_id) REFERENCES PICKUP_REQUESTS(pickup_request_id),
    CONSTRAINT fk_delivery_assignments_volunteer
        FOREIGN KEY (volunteer_id) REFERENCES VOLUNTEERS(volunteer_id),
    CONSTRAINT chk_delivery_distance
        CHECK (distance_km IS NULL OR distance_km >= 0),
    INDEX idx_delivery_assignments_pickup_request_id (pickup_request_id),
    INDEX idx_delivery_assignments_volunteer_status (volunteer_id, status)
) ENGINE=InnoDB;

-- =====================================================
-- 13. TRANSACTIONS
-- =====================================================
CREATE TABLE TRANSACTIONS (
    transaction_id INT AUTO_INCREMENT PRIMARY KEY,
    listing_id INT NOT NULL,
    recipient_id INT NOT NULL,
    pickup_request_id INT NOT NULL UNIQUE,
    quantity DECIMAL(10,2) NOT NULL,
    unit VARCHAR(20) NOT NULL,
    transaction_type ENUM('DONATION', 'REDISTRIBUTION') NOT NULL DEFAULT 'REDISTRIBUTION',
    status ENUM('COMPLETED', 'FAILED', 'CANCELLED') NOT NULL DEFAULT 'COMPLETED',
    completed_at DATETIME NOT NULL,
    CONSTRAINT fk_transactions_listing
        FOREIGN KEY (listing_id) REFERENCES FOOD_LISTINGS(listing_id),
    CONSTRAINT fk_transactions_recipient
        FOREIGN KEY (recipient_id) REFERENCES RECIPIENT_ORGANIZATIONS(recipient_id),
    CONSTRAINT fk_transactions_pickup_request
        FOREIGN KEY (pickup_request_id) REFERENCES PICKUP_REQUESTS(pickup_request_id),
    CONSTRAINT chk_transaction_quantity
        CHECK (quantity > 0),
    INDEX idx_transactions_listing_id (listing_id),
    INDEX idx_transactions_recipient_date (recipient_id, completed_at),
    INDEX idx_transactions_status (status)
) ENGINE=InnoDB;

-- =====================================================
-- 14. AI_PREDICTIONS
-- =====================================================
CREATE TABLE AI_PREDICTIONS (
    prediction_id INT AUTO_INCREMENT PRIMARY KEY,
    prediction_type ENUM('DEMAND', 'WASTE_RISK', 'MATCHING') NOT NULL,
    donor_id INT NULL,
    recipient_id INT NULL,
    listing_id INT NULL,
    predicted_quantity DECIMAL(10,2) NULL,
    risk_score DECIMAL(5,2) NULL,
    match_score DECIMAL(5,2) NULL,
    prediction_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    model_version VARCHAR(50) NOT NULL,
    confidence_score DECIMAL(5,2) NULL,
    CONSTRAINT fk_ai_predictions_donor
        FOREIGN KEY (donor_id) REFERENCES FOOD_DONORS(donor_id),
    CONSTRAINT fk_ai_predictions_recipient
        FOREIGN KEY (recipient_id) REFERENCES RECIPIENT_ORGANIZATIONS(recipient_id),
    CONSTRAINT fk_ai_predictions_listing
        FOREIGN KEY (listing_id) REFERENCES FOOD_LISTINGS(listing_id),
    CONSTRAINT chk_ai_predicted_quantity
        CHECK (predicted_quantity IS NULL OR predicted_quantity > 0),
    CONSTRAINT chk_ai_risk_score
        CHECK (risk_score IS NULL OR (risk_score >= 0 AND risk_score <= 100)),
    CONSTRAINT chk_ai_match_score
        CHECK (match_score IS NULL OR (match_score >= 0 AND match_score <= 100)),
    CONSTRAINT chk_ai_confidence_score
        CHECK (confidence_score IS NULL OR (confidence_score >= 0 AND confidence_score <= 100)),
    CONSTRAINT chk_ai_prediction_reference
        CHECK (
            (prediction_type = 'DEMAND' AND recipient_id IS NOT NULL)
            OR
            (prediction_type = 'WASTE_RISK' AND listing_id IS NOT NULL)
            OR
            (prediction_type = 'MATCHING' AND listing_id IS NOT NULL AND recipient_id IS NOT NULL)
        ),
    INDEX idx_ai_predictions_type_date (prediction_type, prediction_date),
    INDEX idx_ai_predictions_donor_id (donor_id),
    INDEX idx_ai_predictions_recipient_id (recipient_id),
    INDEX idx_ai_predictions_listing_id (listing_id)
) ENGINE=InnoDB;

-- =====================================================
-- Initial role data
-- =====================================================
INSERT INTO ROLES (role_name, description) VALUES
('ADMIN', 'System administrator'),
('DONOR', 'Food donor user'),
('RECIPIENT', 'Recipient organization user'),
('VOLUNTEER', 'Food pickup and delivery volunteer');

-- Verify table creation
SHOW TABLES;
