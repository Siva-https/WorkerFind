
CREATE TABLE jobs (
                      id BIGSERIAL PRIMARY KEY,

                      recruiter_id BIGINT NOT NULL,

                      title VARCHAR(200) NOT NULL,
                      description TEXT NOT NULL,
                      requirements TEXT,
                      location VARCHAR(150),
                      employment_type VARCHAR(30) NOT NULL,
                      workplace_type VARCHAR(30) NOT NULL,
                      salary_min NUMERIC(12, 2),
                      salary_max NUMERIC(12, 2),
                      currency VARCHAR(3) NOT NULL DEFAULT 'INR',

                      status VARCHAR(30) NOT NULL DEFAULT 'DRAFT',

                      application_deadline DATE,

                      created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                      updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

                      CONSTRAINT fk_jobs_recruiter
                          FOREIGN KEY (recruiter_id)
                              REFERENCES users(id),

                      CONSTRAINT chk_jobs_employment_type
                          CHECK (
                              employment_type IN (
                                                  'FULL_TIME',
                                                  'PART_TIME',
                                                  'CONTRACT',
                                                  'INTERNSHIP',
                                                  'TEMPORARY'
                                  )
                              ),

                      CONSTRAINT chk_jobs_workplace_type
                          CHECK (
                              workplace_type IN (
                                                 'ONSITE',
                                                 'REMOTE',
                                                 'HYBRID'
                                  )
                              ),

                      CONSTRAINT chk_jobs_status
                          CHECK (
                              status IN (
                                         'DRAFT',
                                         'PUBLISHED',
                                         'CLOSED',
                                         'ARCHIVED'
                                  )
                              ),

                      CONSTRAINT chk_jobs_salary_range
                          CHECK (
                              salary_min IS NULL
                                  OR salary_max IS NULL
                                  OR salary_min <= salary_max
                              )
);

CREATE INDEX idx_jobs_recruiter_id
    ON jobs(recruiter_id);

CREATE INDEX idx_jobs_status_created_at
    ON jobs(status, created_at DESC);
