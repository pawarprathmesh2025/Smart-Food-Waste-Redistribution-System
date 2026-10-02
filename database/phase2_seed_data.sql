USE smart_food_redistribution;

-- ============================================================
-- SMART FOOD WASTE REDISTRIBUTION SYSTEM
-- PHASE 2: SAMPLE / TEST DATA
-- ============================================================
-- Existing master data already in the database:
-- ROLES, FOOD_CATEGORIES, FOOD_ITEMS, USERS (IDs 1-4)
-- This file completes the remaining Phase 2 test data.
-- It uses fixed IDs + INSERT IGNORE so it can be run again safely.
-- ============================================================

-- 1. LOCATIONS
INSERT IGNORE INTO locations
(location_id, address, area, city, state, pincode, latitude, longitude)
VALUES
(1, 'FC Road, Near Deccan Gymkhana', 'Deccan', 'Pune', 'Maharashtra', '411004', 18.5236000, 73.8478000),
(2, 'Kothrud Depot Road', 'Kothrud', 'Pune', 'Maharashtra', '411038', 18.5074000, 73.8077000),
(3, 'Baner Road, Near Balewadi Phata', 'Baner', 'Pune', 'Maharashtra', '411045', 18.5590000, 73.7868000),
(4, 'Viman Nagar Main Road', 'Viman Nagar', 'Pune', 'Maharashtra', '411014', 18.5679000, 73.9143000);

-- 2. FOOD DONOR PROFILE
-- user_id 2 = DONOR (Amit Sharma)
INSERT IGNORE INTO food_donors
(donor_id, user_id, location_id, organization_name, donor_type, registration_date, verification_status)
VALUES
(1, 2, 1, 'Green Leaf Restaurant', 'RESTAURANT', '2026-08-15', 'VERIFIED');

-- 3. RECIPIENT ORGANIZATION
-- user_id 3 = RECIPIENT (Sneha Patil)
INSERT IGNORE INTO recipient_organizations
(recipient_id, user_id, location_id, organization_name, organization_type, capacity, verification_status, registration_date)
VALUES
(1, 3, 2, 'Hope Community Kitchen', 'COMMUNITY_KITCHEN', 300, 'VERIFIED', '2026-08-10');

-- 4. VOLUNTEER
-- user_id 4 = VOLUNTEER (Rahul Jadhav)
INSERT IGNORE INTO volunteers
(volunteer_id, user_id, location_id, vehicle_type, availability_status, verification_status)
VALUES
(1, 4, 3, 'BIKE', 'AVAILABLE', 'VERIFIED');

-- 5. RECIPIENT REQUIREMENTS
INSERT IGNORE INTO recipient_requirements
(requirement_id, recipient_id, category_id, food_item_id, quantity_required, unit, urgency, needed_by, status)
VALUES
(1, 1, 1, 1, 100.00, 'meals', 'HIGH', '2026-09-20 23:00:00', 'PARTIALLY_FULFILLED'),
(2, 1, 1, 2, 50.00, 'meals', 'MEDIUM', '2026-09-20 23:30:00', 'FULFILLED'),
(3, 1, 4, 7, 30.00, 'packets', 'LOW', '2026-09-21 10:00:00', 'PARTIALLY_FULFILLED');

-- 6. FOOD LISTINGS
INSERT IGNORE INTO food_listings
(listing_id, donor_id, food_item_id, quantity, unit, prepared_at, available_from, safe_until, status)
VALUES
(1, 1, 1, 100.00, 'meals',
 '2026-09-20 18:00:00', '2026-09-20 18:30:00', '2026-09-20 22:30:00', 'DELIVERED'),
(2, 1, 2, 60.00, 'meals',
 '2026-09-20 18:10:00', '2026-09-20 18:30:00', '2026-09-20 23:00:00', 'DELIVERED'),
(3, 1, 3, 40.00, 'meals',
 '2026-09-20 18:20:00', '2026-09-20 18:45:00', '2026-09-20 23:30:00', 'DELIVERED'),
(4, 1, 7, 30.00, 'packets',
 NULL, '2026-09-20 19:00:00', '2026-09-21 10:00:00', 'AVAILABLE'),
(5, 1, 11, 50.00, 'pieces',
 NULL, '2026-09-20 19:15:00', '2026-09-21 08:00:00', 'AVAILABLE');

-- 7. PICKUP REQUESTS
INSERT IGNORE INTO pickup_requests
(pickup_request_id, listing_id, recipient_id, requested_quantity, requested_at, scheduled_pickup_at, status)
VALUES
(1, 1, 1, 100.00, '2026-09-20 18:35:00', '2026-09-20 18:45:00', 'DELIVERED'),
(2, 2, 1, 50.00, '2026-09-20 18:40:00', '2026-09-20 19:00:00', 'DELIVERED'),
(3, 3, 1, 40.00, '2026-09-20 18:50:00', '2026-09-20 19:10:00', 'DELIVERED'),
(4, 4, 1, 20.00, '2026-09-20 19:20:00', '2026-09-20 19:45:00', 'ASSIGNED');

-- 8. DELIVERY ASSIGNMENTS
INSERT IGNORE INTO delivery_assignments
(assignment_id, pickup_request_id, volunteer_id, assigned_at, pickup_started_at, picked_up_at, delivered_at, distance_km, status)
VALUES
(1, 1, 1, '2026-09-20 18:40:00', '2026-09-20 18:45:00', '2026-09-20 18:55:00', '2026-09-20 19:15:00', 4.20, 'DELIVERED'),
(2, 2, 1, '2026-09-20 18:45:00', '2026-09-20 19:00:00', '2026-09-20 19:10:00', '2026-09-20 19:30:00', 4.20, 'DELIVERED'),
(3, 3, 1, '2026-09-20 19:00:00', '2026-09-20 19:10:00', '2026-09-20 19:20:00', '2026-09-20 19:40:00', 4.20, 'DELIVERED'),
(4, 4, 1, '2026-09-20 19:25:00', NULL, NULL, NULL, NULL, 'ASSIGNED');

-- 9. COMPLETED TRANSACTIONS
INSERT IGNORE INTO transactions
(transaction_id, listing_id, recipient_id, pickup_request_id, quantity, unit, transaction_type, status, completed_at)
VALUES
(1, 1, 1, 1, 100.00, 'meals', 'REDISTRIBUTION', 'COMPLETED', '2026-09-20 19:15:00'),
(2, 2, 1, 2, 50.00, 'meals', 'REDISTRIBUTION', 'COMPLETED', '2026-09-20 19:30:00'),
(3, 3, 1, 3, 40.00, 'meals', 'REDISTRIBUTION', 'COMPLETED', '2026-09-20 19:40:00');

-- 10. AI TEST RESULTS
-- These represent stored outputs that the future Python AI service can replace.
INSERT IGNORE INTO ai_predictions
(prediction_id, prediction_type, donor_id, recipient_id, listing_id, predicted_quantity, risk_score, match_score, prediction_date, model_version, confidence_score)
VALUES
(1, 'DEMAND', NULL, 1, NULL, 120.00, NULL, NULL, '2026-09-20 17:00:00', 'demand-v1', 88.00),
(2, 'WASTE_RISK', 1, NULL, 4, NULL, 35.00, NULL, '2026-09-20 19:00:00', 'waste-v1', 90.00),
(3, 'MATCHING', 1, 1, 4, NULL, NULL, 94.00, '2026-09-20 19:10:00', 'match-v1', 92.00);

-- ============================================================
-- PHASE 2 VERIFICATION
-- ============================================================

SELECT 'LOCATIONS' AS table_name, COUNT(*) AS total_records FROM locations;
SELECT 'FOOD_DONORS' AS table_name, COUNT(*) AS total_records FROM food_donors;
SELECT 'RECIPIENT_ORGANIZATIONS' AS table_name, COUNT(*) AS total_records FROM recipient_organizations;
SELECT 'VOLUNTEERS' AS table_name, COUNT(*) AS total_records FROM volunteers;
SELECT 'RECIPIENT_REQUIREMENTS' AS table_name, COUNT(*) AS total_records FROM recipient_requirements;
SELECT 'FOOD_LISTINGS' AS table_name, COUNT(*) AS total_records FROM food_listings;
SELECT 'PICKUP_REQUESTS' AS table_name, COUNT(*) AS total_records FROM pickup_requests;
SELECT 'DELIVERY_ASSIGNMENTS' AS table_name, COUNT(*) AS total_records FROM delivery_assignments;
SELECT 'TRANSACTIONS' AS table_name, COUNT(*) AS total_records FROM transactions;
SELECT 'AI_PREDICTIONS' AS table_name, COUNT(*) AS total_records FROM ai_predictions;

-- End-to-end view of the sample workflow
SELECT
    fl.listing_id,
    fd.organization_name AS donor,
    fi.food_name,
    fl.quantity,
    fl.unit,
    ro.organization_name AS recipient,
    pr.requested_quantity,
    da.status AS delivery_status,
    t.status AS transaction_status
FROM food_listings fl
JOIN food_donors fd ON fl.donor_id = fd.donor_id
JOIN food_items fi ON fl.food_item_id = fi.food_item_id
LEFT JOIN pickup_requests pr ON fl.listing_id = pr.listing_id
LEFT JOIN recipient_organizations ro ON pr.recipient_id = ro.recipient_id
LEFT JOIN delivery_assignments da ON pr.pickup_request_id = da.pickup_request_id
LEFT JOIN transactions t ON pr.pickup_request_id = t.pickup_request_id
ORDER BY fl.listing_id;
