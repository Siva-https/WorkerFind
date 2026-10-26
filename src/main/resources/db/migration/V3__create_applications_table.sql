
CREATE TABLE applications (
                              id BIGSERIAL PRIMARY KEY,

                              job_id BIGINT NOT NULL
                                  REFERENCES jobs(id),

                              candidate_id BIGINT NOT NULL
                                  REFERENCES users(id),

                              cover_letter TEXT,

                              status VARCHAR(30) NOT NULL DEFAULT 'APPLIED'
                                  CHECK (status IN (
                                                    'APPLIED',
                                                    'UNDER_REVIEW',
                                                    'SHORTLISTED',
                                                    'REJECTED',
                                                    'HIRED',
                                                    'WITHDRAWN'
                                      )),

                              applied_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                              updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

                              CONSTRAINT uq_application_job_candidate
                                  UNIQUE (job_id, candidate_id)
);

CREATE INDEX idx_applications_candidate
    ON applications(candidate_id);

CREATE INDEX idx_applications_job
    ON applications(job_id);

CREATE INDEX idx_applications_status
    ON applications(status);
