
CREATE TABLE interviews (
                            id BIGSERIAL PRIMARY KEY,

                            application_id BIGINT NOT NULL
                                REFERENCES applications(id) ON DELETE CASCADE,

                            interview_round VARCHAR(50) NOT NULL,

                            interview_type VARCHAR(30) NOT NULL
                                CHECK (
                                    interview_type IN (
                                                       'ONLINE',
                                                       'IN_PERSON'
                                        )
                                    ),

                            interview_date TIMESTAMPTZ NOT NULL,

                            meeting_link TEXT,

                            location VARCHAR(255),

                            instructions TEXT,

                            status VARCHAR(30) NOT NULL DEFAULT 'SCHEDULED'
                                CHECK (
                                    status IN (
                                               'SCHEDULED',
                                               'COMPLETED',
                                               'CANCELLED'
                                        )
                                    ),

                            created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

                            updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_interviews_application
    ON interviews(application_id);

CREATE INDEX idx_interviews_date
    ON interviews(interview_date);

CREATE INDEX idx_interviews_status
    ON interviews(status);
