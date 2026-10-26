
package com.d.workerfind.dto;

import com.d.workerfind.entity.Application;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.OffsetDateTime;

@Getter
@AllArgsConstructor
public class ApplicationResponse {

    private Long id;
    private Long jobId;
    private String jobTitle;
    private Long candidateId;
    private String candidateEmail;
    private String coverLetter;
    private String status;
    private OffsetDateTime appliedAt;
    private OffsetDateTime updatedAt;

    public static ApplicationResponse from(Application application) {
        return new ApplicationResponse(
                application.getId(),
                application.getJob().getId(),
                application.getJob().getTitle(),
                application.getCandidate().getId(),
                application.getCandidate().getEmail(),
                application.getCoverLetter(),
                application.getStatus(),
                application.getAppliedAt(),
                application.getUpdatedAt()
        );
    }
}
