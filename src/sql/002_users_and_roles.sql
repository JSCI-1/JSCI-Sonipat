-- Users table with roles and access control
CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  phone TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  department TEXT,
  designation TEXT,
  role TEXT NOT NULL,  -- 'quality_check', 'dryer_operator', 'slurry_operator', etc.
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_users_phone ON users(phone);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_active ON users(is_active);

-- OTP sessions for login flow
CREATE TABLE IF NOT EXISTS otp_sessions (
  id BIGSERIAL PRIMARY KEY,
  phone TEXT NOT NULL UNIQUE,
  otp_code TEXT NOT NULL,
  attempts INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  verified_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ DEFAULT NOW() + interval '5 minutes'
);

CREATE INDEX idx_otp_phone ON otp_sessions(phone);
CREATE INDEX idx_otp_expires ON otp_sessions(expires_at);

-- User sessions for persistent login
CREATE TABLE IF NOT EXISTS user_sessions (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  ip_address TEXT,
  user_agent TEXT,
  last_activity TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ DEFAULT NOW() + interval '24 hours',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_session_token ON user_sessions(token);
CREATE INDEX idx_session_user ON user_sessions(user_id);
CREATE INDEX idx_session_expires ON user_sessions(expires_at);

-- Seed Rajesh Pandey as first user (quality check role)
INSERT INTO users (phone, name, department, designation, role, is_active)
VALUES (
  '+919005034588',
  'Rajesh Pandey',
  'PRODUCTION',
  'QUALITY CHEMIST',
  'quality_check',
  TRUE
)
ON CONFLICT (phone) DO UPDATE SET
  name = EXCLUDED.name,
  department = EXCLUDED.department,
  designation = EXCLUDED.designation,
  role = EXCLUDED.role,
  is_active = EXCLUDED.is_active;
