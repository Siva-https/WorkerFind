CREATE TABLE roles (
                       id BIGSERIAL PRIMARY KEY,
                       name VARCHAR(30) NOT NULL UNIQUE
);

CREATE TABLE users (
                       id BIGSERIAL PRIMARY KEY,
                       full_name VARCHAR(120) NOT NULL,
                       email VARCHAR(255) NOT NULL UNIQUE,
                       password_hash VARCHAR(255) NOT NULL,
                       account_status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
                       email_verified BOOLEAN NOT NULL DEFAULT FALSE,
                       created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                       updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

                       CONSTRAINT chk_users_account_status
                           CHECK (
                               account_status IN (
                                                  'ACTIVE',
                                                  'PENDING_VERIFICATION',
                                                  'SUSPENDED',
                                                  'DISABLED'
                                   )
                               )
);

CREATE TABLE user_roles (
                            user_id BIGINT NOT NULL,
                            role_id BIGINT NOT NULL,

                            PRIMARY KEY (user_id, role_id),

                            FOREIGN KEY (user_id)
                                REFERENCES users(id) ON DELETE CASCADE,

                            FOREIGN KEY (role_id)
                                REFERENCES roles(id) ON DELETE CASCADE
);

INSERT INTO roles (name)
VALUES ('CANDIDATE'), ('RECRUITER'), ('ADMIN');