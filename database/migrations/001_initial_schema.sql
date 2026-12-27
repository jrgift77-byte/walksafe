CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(40) UNIQUE NOT NULL,
    description TEXT
);

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(255) UNIQUE,
    phone VARCHAR(30) UNIQUE,
    password_hash TEXT NOT NULL,
    role_id UUID NOT NULL REFERENCES roles(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT users_login_contact CHECK (email IS NOT NULL OR phone IS NOT NULL)
);

CREATE TABLE animal_species (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    common_name VARCHAR(80) UNIQUE NOT NULL,
    risk_category VARCHAR(20) NOT NULL
        CHECK (risk_category IN ('low', 'moderate', 'high')),
    description TEXT
);

CREATE TABLE sightings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reported_by UUID NOT NULL REFERENCES users(id),
    species_id UUID NOT NULL REFERENCES animal_species(id),
    latitude DECIMAL(9,6) NOT NULL
        CHECK (latitude BETWEEN -90 AND 90),
    longitude DECIMAL(9,6) NOT NULL
        CHECK (longitude BETWEEN -180 AND 180),
    description TEXT,
    sighted_at TIMESTAMPTZ NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'verified', 'rejected', 'expired')),
    verified_by UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sighting_id UUID REFERENCES sightings(id),
    title VARCHAR(150) NOT NULL,
    message TEXT NOT NULL,
    severity VARCHAR(20) NOT NULL
        CHECK (severity IN ('moderate', 'high', 'critical')),
    area_description VARCHAR(200),
    starts_at TIMESTAMPTZ NOT NULL,
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT alerts_valid_expiry CHECK (
        expires_at IS NULL OR expires_at > starts_at
    )
);

CREATE TABLE routes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_by UUID NOT NULL REFERENCES users(id),
    route_name VARCHAR(120),
    start_latitude DECIMAL(9,6) NOT NULL
        CHECK (start_latitude BETWEEN -90 AND 90),
    start_longitude DECIMAL(9,6) NOT NULL
        CHECK (start_longitude BETWEEN -180 AND 180),
    end_latitude DECIMAL(9,6) NOT NULL
        CHECK (end_latitude BETWEEN -90 AND 90),
    end_longitude DECIMAL(9,6) NOT NULL
        CHECK (end_longitude BETWEEN -180 AND 180),
    risk_level VARCHAR(20)
        CHECK (risk_level IN ('safe', 'moderate', 'dangerous')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE saved_routes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    route_id UUID NOT NULL REFERENCES routes(id) ON DELETE CASCADE,
    saved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, route_id)
);

CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    alert_id UUID REFERENCES alerts(id) ON DELETE SET NULL,
    title VARCHAR(150) NOT NULL,
    message TEXT NOT NULL,
    channel VARCHAR(20) NOT NULL
        CHECK (channel IN ('in_app', 'push', 'sms')),
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    sent_at TIMESTAMPTZ
);

CREATE TABLE emergency_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    latitude DECIMAL(9,6)
        CHECK (latitude IS NULL OR latitude BETWEEN -90 AND 90),
    longitude DECIMAL(9,6)
        CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180),
    description TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'open'
        CHECK (status IN ('open', 'acknowledged', 'resolved', 'cancelled')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE emergency_contacts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    contact_name VARCHAR(120) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    relationship VARCHAR(60)
);

CREATE TABLE user_preferences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    push_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    sms_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    sound_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    location_sharing BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE communities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(120) NOT NULL,
    description TEXT,
    area_name VARCHAR(160)
);

CREATE TABLE community_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    community_id UUID NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (community_id, user_id)
);

CREATE INDEX idx_sightings_sighted_at ON sightings(sighted_at DESC);
CREATE INDEX idx_sightings_status ON sightings(status);
CREATE INDEX idx_sightings_reported_by ON sightings(reported_by);
CREATE INDEX idx_sightings_location ON sightings(latitude, longitude);

CREATE INDEX idx_alerts_active ON alerts(starts_at, expires_at);
CREATE INDEX idx_alerts_sighting ON alerts(sighting_id);

CREATE INDEX idx_routes_created_by ON routes(created_by);
CREATE INDEX idx_saved_routes_user ON saved_routes(user_id);
CREATE INDEX idx_saved_routes_route ON saved_routes(route_id);

CREATE INDEX idx_notifications_user_read ON notifications(user_id, is_read);
CREATE INDEX idx_notifications_alert ON notifications(alert_id);

CREATE INDEX idx_emergency_reports_user ON emergency_reports(user_id);
CREATE INDEX idx_emergency_reports_status ON emergency_reports(status);
CREATE INDEX idx_emergency_contacts_user ON emergency_contacts(user_id);
CREATE INDEX idx_community_members_user ON community_members(user_id);

INSERT INTO roles (name, description) VALUES
    ('community_member', 'Community member safety application access'),
    ('ranger', 'Authorized wildlife report verification and alert management'),
    ('community_leader', 'Community safety reporting and coordination'),
    ('admin', 'System administration and account management')
ON CONFLICT (name) DO UPDATE SET description = EXCLUDED.description;

INSERT INTO animal_species (common_name, risk_category, description) VALUES
    ('Elephant', 'high', 'Large wildlife that may behave defensively near people or calves'),
    ('Lion', 'high', 'Predatory wildlife requiring immediate distance and caution'),
    ('Buffalo', 'high', 'Large wildlife that may charge if threatened'),
    ('Hyena', 'moderate', 'Wildlife that may approach settlements or unsecured food'),
    ('Vervet Monkey', 'low', 'Small primate that may gather around food and settlements')
ON CONFLICT (common_name) DO UPDATE
SET risk_category = EXCLUDED.risk_category,
    description = EXCLUDED.description;
