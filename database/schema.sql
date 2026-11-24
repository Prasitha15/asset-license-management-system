
CREATE DATABASE IF NOT EXISTS asset_management;

USE asset_management;


-- 1. USERS TABLE
-- Stores both Admin and Employee accounts

CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,

    name VARCHAR(100) NOT NULL,

    email VARCHAR(150) NOT NULL UNIQUE,

    password_hash VARCHAR(255) NOT NULL,

    role ENUM('ADMIN', 'EMPLOYEE') NOT NULL DEFAULT 'EMPLOYEE',

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP
);


-- 2. ASSETS TABLE
-- Stores company hardware information

CREATE TABLE assets (
    id INT AUTO_INCREMENT PRIMARY KEY,

    asset_tag VARCHAR(50) NOT NULL UNIQUE,

    type VARCHAR(50) NOT NULL,

    brand VARCHAR(100) NOT NULL,

    model VARCHAR(100) NOT NULL,

    serial_number VARCHAR(100) UNIQUE,

    purchase_date DATE NOT NULL,

    cost DECIMAL(12,2) NOT NULL DEFAULT 0,

    warranty_expiry DATE,

    status ENUM(
        'AVAILABLE',
        'ASSIGNED',
        'IN_REPAIR',
        'RETIRED',
        'LOST'
    ) NOT NULL DEFAULT 'AVAILABLE',

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT chk_asset_cost
        CHECK (cost >= 0),

    CONSTRAINT chk_warranty_date
        CHECK (
            warranty_expiry IS NULL
            OR warranty_expiry >= purchase_date
        ),

    INDEX idx_asset_status (status),
    INDEX idx_asset_type (type)
);


-- 3. ASSET ASSIGNMENTS TABLE
-- Maintains current and previous asset assignment history

CREATE TABLE asset_assignments (
    id INT AUTO_INCREMENT PRIMARY KEY,

    asset_id INT NOT NULL,

    user_id INT NOT NULL,

    assigned_by INT NOT NULL,

    assigned_on TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    returned_on TIMESTAMP NULL,

    returned_by INT NULL,

    -- Allows only one active assignment per asset
    active_asset_id INT
        GENERATED ALWAYS AS (
            CASE
                WHEN returned_on IS NULL THEN asset_id
                ELSE NULL
            END
        ) STORED,

    CONSTRAINT fk_asset_assignment_asset
        FOREIGN KEY (asset_id)
        REFERENCES assets(id),

    CONSTRAINT fk_asset_assignment_user
        FOREIGN KEY (user_id)
        REFERENCES users(id),

    CONSTRAINT fk_asset_assignment_admin
        FOREIGN KEY (assigned_by)
        REFERENCES users(id),

    CONSTRAINT fk_asset_return_admin
        FOREIGN KEY (returned_by)
        REFERENCES users(id),

    CONSTRAINT uq_active_asset
        UNIQUE (active_asset_id),

    INDEX idx_asset_assignment_user (user_id),
    INDEX idx_asset_assignment_asset (asset_id)
);


-- 4. LICENSES TABLE
-- Stores software license information

CREATE TABLE licenses (
    id INT AUTO_INCREMENT PRIMARY KEY,

    software_name VARCHAR(150) NOT NULL,

    vendor VARCHAR(150) NOT NULL,

    total_seats INT NOT NULL,

    cost DECIMAL(12,2) NOT NULL DEFAULT 0,

    expiry_date DATE NOT NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT chk_license_seats
        CHECK (total_seats > 0),

    CONSTRAINT chk_license_cost
        CHECK (cost >= 0),

    INDEX idx_license_expiry (expiry_date)
);


-- 5. LICENSE ASSIGNMENTS TABLE
-- Tracks which employee is using a license seat

CREATE TABLE license_assignments (
    id INT AUTO_INCREMENT PRIMARY KEY,

    license_id INT NOT NULL,

    user_id INT NOT NULL,

    assigned_by INT NOT NULL,

    assigned_on TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    released_on TIMESTAMP NULL,

    -- Prevents duplicate active assignment of the same
    -- license to the same employee
    active_user_id INT
        GENERATED ALWAYS AS (
            CASE
                WHEN released_on IS NULL THEN user_id
                ELSE NULL
            END
        ) STORED,

    CONSTRAINT fk_license_assignment_license
        FOREIGN KEY (license_id)
        REFERENCES licenses(id),

    CONSTRAINT fk_license_assignment_user
        FOREIGN KEY (user_id)
        REFERENCES users(id),

    CONSTRAINT fk_license_assignment_admin
        FOREIGN KEY (assigned_by)
        REFERENCES users(id),

    CONSTRAINT uq_active_license_user
        UNIQUE (license_id, active_user_id),

    INDEX idx_license_assignment_user (user_id),
    INDEX idx_license_assignment_license (license_id)
);


-- 6. AUDIT LOGS TABLE
-- Records important actions performed by users

CREATE TABLE audit_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,

    user_id INT NULL,

    action VARCHAR(100) NOT NULL,

    entity_type VARCHAR(50) NOT NULL,

    entity_id INT NOT NULL,

    old_value JSON NULL,

    new_value JSON NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_audit_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE SET NULL,

    INDEX idx_audit_user (user_id),
    INDEX idx_audit_entity (entity_type, entity_id),
    INDEX idx_audit_created (created_at)
);


-- 7. EMPLOYEE RECOVERY TABLE
-- Tracks hardware that must be recovered after employee exit

CREATE TABLE employee_recovery (
    id INT AUTO_INCREMENT PRIMARY KEY,

    employee_id INT NOT NULL,

    asset_id INT NOT NULL,

    status ENUM(
        'PENDING',
        'RECOVERED'
    ) NOT NULL DEFAULT 'PENDING',

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    recovered_at TIMESTAMP NULL,

    recovered_by INT NULL,

    CONSTRAINT fk_recovery_employee
        FOREIGN KEY (employee_id)
        REFERENCES users(id),

    CONSTRAINT fk_recovery_asset
        FOREIGN KEY (asset_id)
        REFERENCES assets(id),

    CONSTRAINT fk_recovery_admin
        FOREIGN KEY (recovered_by)
        REFERENCES users(id),

    INDEX idx_recovery_status (status),
    INDEX idx_recovery_employee (employee_id)
);
