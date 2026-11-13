
CREATE TABLE candidate_profiles (
                                    id BIGSERIAL PRIMARY KEY,

                                    user_id BIGINT NOT NULL UNIQUE,

                                    phone VARCHAR(20),
                                    location VARCHAR(150),
                                    professional_summary TEXT,

                                    skills TEXT,
                                    education TEXT,
                                    experience TEXT,
                                    desired_job_title VARCHAR(150),

                                    cv_file_name VARCHAR(255),
                                    cv_storage_path VARCHAR(500),
                                    cv_content_type VARCHAR(100),

                                    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

                                    CONSTRAINT fk_candidate_profiles_user
                                        FOREIGN KEY (user_id)
                                            REFERENCES users(id)
                                            ON DELETE CASCADE
);
