
CREATE TABLE application_status_history (
                                            id BIGSERIAL PRIMARY KEY,

                                            application_id BIGINT NOT NULL
                                                REFERENCES applications(id) ON DELETE CASCADE,

                                            old_status VARCHAR(30),

                                            new_status VARCHAR(30) NOT NULL,

                                            changed_by BIGINT
                                                REFERENCES users(id) ON DELETE SET NULL,

                                            changed_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

                                            remarks TEXT,

                                            CONSTRAINT chk_history_new_status
                                                CHECK (
                                                    new_status IN (
                                                                   'APPLIED',
                                                                   'UNDER_REVIEW',
                                                                   'SHORTLISTED',
                                                                   'INTERVIEW',
                                                                   'OFFERED',
                                                                   'HIRED',
                                                                   'REJECTED',
                                                                   'WITHDRAWN'
                                                        )
                                                    ),

                                            CONSTRAINT chk_history_old_status
                                                CHECK (
                                                    old_status IS NULL OR old_status IN (
                                                                                         'APPLIED',
                                                                                         'UNDER_REVIEW',
                                                                                         'SHORTLISTED',
                                                                                         'INTERVIEW',
                                                                                         'OFFERED',
                                                                                         'HIRED',
                                                                                         'REJECTED',
                                                                                         'WITHDRAWN'
                                                        )
                                                    )
);

CREATE INDEX idx_application_history_application
    ON application_status_history(application_id);

CREATE INDEX idx_application_history_changed_at
    ON application_status_history(changed_at);
