package com.d.workerfind.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.OffsetDateTime;

@Entity
@Table(name = "applications")
@Getter
@Setter
@NoArgsConstructor
public class Application {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "job_id", nullable = false)
    private Job job;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "candidate_id", nullable = false)
    private User candidate;

    @Column(name = "cover_letter", columnDefinition = "TEXT")
    private String coverLetter;

    @Column(nullable = false, length = 30)
    private String status = "APPLIED";

    // Interview details
    @Column(name = "interview_date")
    private OffsetDateTime interviewDate;

    @Column(name = "interview_type", length = 30)
    private String interviewType;

    @Column(name = "meeting_link", columnDefinition = "TEXT")
    private String meetingLink;

    @Column(name = "interview_location", length = 255)
    private String interviewLocation;

    @Column(name = "interview_instructions", columnDefinition = "TEXT")
    private String interviewInstructions;

    @Column(name = "interview_status", length = 30)
    private String interviewStatus;

    // Offer details
    @Column(name = "offer_date")
    private OffsetDateTime offerDate;

    @Column(name = "offer_document_path", length = 500)
    private String offerDocumentPath;

    @Column(name = "offer_status", length = 30)
    private String offerStatus;

    @Column(name = "applied_at", nullable = false, insertable = false, updatable = false)
    private OffsetDateTime appliedAt;

    @Column(name = "updated_at", nullable = false, insertable = false, updatable = false)
    private OffsetDateTime updatedAt;
}