-- V18: Complete DeployIntel MVP schema per Cahier des charges (v1.0)
-- Adds user profile fields (company, location), deployment firewall columns,
-- version_diffs, ai_analyses, analyst_reviews, audit_logs, and notifications.

-- 1. User profile fields (section 7.2 / 14.1)
ALTER TABLE users ADD COLUMN IF NOT EXISTS company VARCHAR(150);
ALTER TABLE users ADD COLUMN IF NOT EXISTS location VARCHAR(150);

-- 2. Extend deployments table for Deployment Firewall workflow (section 14.5)
ALTER TABLE deployments ADD COLUMN IF NOT EXISTS source_version_id UUID REFERENCES releases (id) ON DELETE SET NULL;
ALTER TABLE deployments ADD COLUMN IF NOT EXISTS target_version_id UUID REFERENCES releases (id) ON DELETE SET NULL;
ALTER TABLE deployments ADD COLUMN IF NOT EXISTS decision VARCHAR(30);
ALTER TABLE deployments ADD COLUMN IF NOT EXISTS risk_score DECIMAL(5,2);
ALTER TABLE deployments ADD COLUMN IF NOT EXISTS risk_level VARCHAR(20);
ALTER TABLE deployments ADD COLUMN IF NOT EXISTS decision_reason TEXT;
ALTER TABLE deployments ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES users (id) ON DELETE SET NULL;
ALTER TABLE deployments ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES users (id) ON DELETE SET NULL;
ALTER TABLE deployments ADD COLUMN IF NOT EXISTS started_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE deployments ADD COLUMN IF NOT EXISTS completed_at TIMESTAMP WITH TIME ZONE;

CREATE INDEX IF NOT EXISTS idx_deployments_decision ON deployments (decision);
CREATE INDEX IF NOT EXISTS idx_deployments_risk_level ON deployments (risk_level);
CREATE INDEX IF NOT EXISTS idx_deployments_status ON deployments (status);

-- 3. Version diffs (section 14.6)
CREATE TABLE IF NOT EXISTS version_diffs (
    id UUID PRIMARY KEY,
    deployment_id UUID NOT NULL,
    files_added INT NOT NULL DEFAULT 0,
    files_deleted INT NOT NULL DEFAULT 0,
    files_modified INT NOT NULL DEFAULT 0,
    lines_added INT NOT NULL DEFAULT 0,
    lines_deleted INT NOT NULL DEFAULT 0,
    changed_modules TEXT,
    sensitive_modules TEXT,
    changed_files TEXT,
    diff_summary TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_version_diffs_deployment FOREIGN KEY (deployment_id) REFERENCES deployments (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_version_diffs_deployment_id ON version_diffs (deployment_id);

-- 4. Structured AI analyses (section 14.13)
CREATE TABLE IF NOT EXISTS ai_analyses (
    id UUID PRIMARY KEY,
    deployment_id UUID NOT NULL,
    model_name VARCHAR(100) NOT NULL,
    prompt_version VARCHAR(30) NOT NULL,
    summary TEXT NOT NULL,
    problems TEXT,
    possible_causes TEXT,
    recommendations TEXT,
    confidence DECIMAL(5,4),
    processing_time_ms BIGINT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_ai_analyses_deployment FOREIGN KEY (deployment_id) REFERENCES deployments (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_ai_analyses_deployment_id ON ai_analyses (deployment_id);
CREATE INDEX IF NOT EXISTS idx_ai_analyses_created_at ON ai_analyses (created_at DESC);

-- 5. Analyst reviews / overrides (section 14.14)
CREATE TABLE IF NOT EXISTS analyst_reviews (
    id UUID PRIMARY KEY,
    deployment_id UUID NOT NULL,
    analyst_id UUID REFERENCES users (id) ON DELETE SET NULL,
    ai_decision VARCHAR(30),
    analyst_decision VARCHAR(30) NOT NULL,
    reason TEXT NOT NULL,
    is_override BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_analyst_reviews_deployment FOREIGN KEY (deployment_id) REFERENCES deployments (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_analyst_reviews_deployment_id ON analyst_reviews (deployment_id);
CREATE INDEX IF NOT EXISTS idx_analyst_reviews_created_at ON analyst_reviews (created_at DESC);

-- 6. Audit logs (section 14.15)
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY,
    user_id UUID REFERENCES users (id) ON DELETE SET NULL,
    user_email VARCHAR(255),
    entity_type VARCHAR(100) NOT NULL,
    entity_id UUID,
    action VARCHAR(100) NOT NULL,
    old_value TEXT,
    new_value TEXT,
    ip_address VARCHAR(64),
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs (user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs (action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs (created_at DESC);

-- 7. Notifications (section 14.16)
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT false,
    entity_type VARCHAR(100),
    entity_id UUID,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications (user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications (user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications (created_at DESC);

-- 8. Seed configurable spec v1.0 factor weight & threshold rules if absent
INSERT INTO risk_rules (id, name, category, weight, threshold, severity, enabled, version, created_at)
SELECT gen_random_uuid(), 'Spec Factor: Security Risk Weight', 'SECURITY', 35.00, 0.00, 'CRITICAL', true, 'spec-1.0', CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM risk_rules WHERE name = 'Spec Factor: Security Risk Weight');

INSERT INTO risk_rules (id, name, category, weight, threshold, severity, enabled, version, created_at)
SELECT gen_random_uuid(), 'Spec Factor: Test Risk Weight', 'TEST', 30.00, 0.00, 'HIGH', true, 'spec-1.0', CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM risk_rules WHERE name = 'Spec Factor: Test Risk Weight');

INSERT INTO risk_rules (id, name, category, weight, threshold, severity, enabled, version, created_at)
SELECT gen_random_uuid(), 'Spec Factor: Performance Risk Weight', 'PERFORMANCE', 20.00, 20.00, 'MEDIUM', true, 'spec-1.0', CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM risk_rules WHERE name = 'Spec Factor: Performance Risk Weight');

INSERT INTO risk_rules (id, name, category, weight, threshold, severity, enabled, version, created_at)
SELECT gen_random_uuid(), 'Spec Factor: Regression Risk Weight', 'REGRESSION', 15.00, 0.00, 'MEDIUM', true, 'spec-1.0', CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM risk_rules WHERE name = 'Spec Factor: Regression Risk Weight');
