
-- 1. Remove the old unique constraint.
-- We will allow multiple historical applications for the same job and candidate.
ALTER TABLE applications
DROP CONSTRAINT IF EXISTS uq_application_job_candidate;


-- 2. Remove the old status constraint.
ALTER TABLE applications
DROP CONSTRAINT IF EXISTS applications_status_check;


-- 3. Add the updated recruitment statuses.
ALTER TABLE applications
    ADD CONSTRAINT chk_application_status
        CHECK (
            status IN (
                       'APPLIED',
                       'UNDER_REVIEW',
                       'SHORTLISTED',
                       'INTERVIEW',
                       'OFFERED',
                       'HIRED',
                       'REJECTED',
                       'WITHDRAWN'
                )
            );


-- 4. Allow only one non-withdrawn application
-- for each candidate and job.
CREATE UNIQUE INDEX uq_active_application_job_candidate
    ON applications(job_id, candidate_id)
    WHERE status <> 'WITHDRAWN';
