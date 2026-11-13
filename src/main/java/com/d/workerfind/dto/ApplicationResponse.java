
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

    // Interview details
    private OffsetDateTime interviewDate;
    private String interviewType;
    private String meetingLink;
    private String interviewLocation;
    private String interviewInstructions;
    private String interviewStatus;

    // Offer details
    private OffsetDateTime offerDate;
    private String offerDownloadUrl;
    private String offerStatus;

    private OffsetDateTime appliedAt;
    private OffsetDateTime updatedAt;

    public static ApplicationResponse from(Application application) {

        String offerDownloadUrl =
                application.getOfferDocumentPath() != null
                        ? "/api/candidate/applications/"
                        + application.getId() + "/offer"
                        : null;

        return new ApplicationResponse(
                application.getId(),
                application.getJob().getId(),
                application.getJob().getTitle(),
                application.getCandidate().getId(),
                application.getCandidate().getEmail(),
                application.getCoverLetter(),
                application.getStatus(),

                application.getInterviewDate(),
                application.getInterviewType(),
                application.getMeetingLink(),
                application.getInterviewLocation(),
                application.getInterviewInstructions(),
                application.getInterviewStatus(),

                application.getOfferDate(),
                offerDownloadUrl,
                application.getOfferStatus(),

                application.getAppliedAt(),
                application.getUpdatedAt()
        );
    }
}
