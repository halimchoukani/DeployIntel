-- V22: Scope risk_rules per project so each project manages its own Risk Engine configuration.
-- Rules with project_id IS NULL serve as global defaults/templates.

ALTER TABLE risk_rules
    ADD COLUMN IF NOT EXISTS project_id UUID REFERENCES projects (id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_risk_rules_project_id ON risk_rules (project_id);

-- Seed default spec v1.0 factor rules for every existing project that does not have any rules yet
INSERT INTO risk_rules (id, project_id, name, category, weight, threshold, severity, enabled, version, created_at)
SELECT gen_random_uuid(), p.id, 'Spec Factor: Security Risk Weight', 'SECURITY', 35.00, 0.00, 'CRITICAL', true, 'spec-1.0', CURRENT_TIMESTAMP
FROM projects p
WHERE NOT EXISTS (SELECT 1 FROM risk_rules r WHERE r.project_id = p.id);

INSERT INTO risk_rules (id, project_id, name, category, weight, threshold, severity, enabled, version, created_at)
SELECT gen_random_uuid(), p.id, 'Spec Factor: Test Risk Weight', 'TEST', 30.00, 0.00, 'HIGH', true, 'spec-1.0', CURRENT_TIMESTAMP
FROM projects p
WHERE NOT EXISTS (SELECT 1 FROM risk_rules r WHERE r.project_id = p.id AND r.name = 'Spec Factor: Test Risk Weight');

INSERT INTO risk_rules (id, project_id, name, category, weight, threshold, severity, enabled, version, created_at)
SELECT gen_random_uuid(), p.id, 'Spec Factor: Performance Risk Weight', 'PERFORMANCE', 20.00, 20.00, 'MEDIUM', true, 'spec-1.0', CURRENT_TIMESTAMP
FROM projects p
WHERE NOT EXISTS (SELECT 1 FROM risk_rules r WHERE r.project_id = p.id AND r.name = 'Spec Factor: Performance Risk Weight');

INSERT INTO risk_rules (id, project_id, name, category, weight, threshold, severity, enabled, version, created_at)
SELECT gen_random_uuid(), p.id, 'Spec Factor: Regression Risk Weight', 'REGRESSION', 15.00, 0.00, 'MEDIUM', true, 'spec-1.0', CURRENT_TIMESTAMP
FROM projects p
WHERE NOT EXISTS (SELECT 1 FROM risk_rules r WHERE r.project_id = p.id AND r.name = 'Spec Factor: Regression Risk Weight');
