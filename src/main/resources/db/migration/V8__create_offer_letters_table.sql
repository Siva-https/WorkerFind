
CREATE TABLE offer_letters (
                               id BIGSERIAL PRIMARY KEY,

                               application_id BIGINT NOT NULL UNIQUE
                                   REFERENCES applications(id) ON DELETE CASCADE,

                               offer_date TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

                               document_path VARCHAR(500) NOT NULL,

                               offer_status VARCHAR(30) NOT NULL DEFAULT 'PENDING'
                                   CHECK (
                                       offer_status IN (
                                                        'PENDING',
                                                        'ACCEPTED',
                                                        'DECLINED',
                                                        'EXPIRED'
                                           )
                                       ),

                               created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

                               updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_offer_letters_status
    ON offer_letters(offer_status);
