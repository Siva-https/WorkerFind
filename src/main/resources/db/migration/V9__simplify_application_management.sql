-- Add interview details directly to applications
ALTER TABLE applications
    ADD COLUMN interview_date TIMESTAMPTZ,
    ADD COLUMN interview_type VARCHAR(30),
    ADD COLUMN meeting_link TEXT,
    ADD COLUMN interview_location VARCHAR(255),
    ADD COLUMN interview_instructions TEXT,
    ADD COLUMN interview_status VARCHAR(30);

-- Add offer details directly to applications
ALTER TABLE applications
    ADD COLUMN offer_date TIMESTAMPTZ,
    ADD COLUMN offer_document_path VARCHAR(500),
    ADD COLUMN offer_status VARCHAR(30);

-- Remove the old separate tables
DROP TABLE interviews;
DROP TABLE offer_letters;

-- Validate interview type and status
ALTER TABLE applications
    ADD CONSTRAINT chk_application_interview_type
        CHECK (interview_type IN ('ONLINE', 'IN_PERSON') OR interview_type IS NULL),
    ADD CONSTRAINT chk_application_interview_status
        CHECK (interview_status IN ('SCHEDULED', 'COMPLETED', 'CANCELLED') OR interview_status IS NULL),
    ADD CONSTRAINT chk_application_offer_status
        CHECK (offer_status IN ('PENDING', 'ACCEPTED', 'DECLINED', 'EXPIRED') OR offer_status IS NULL);