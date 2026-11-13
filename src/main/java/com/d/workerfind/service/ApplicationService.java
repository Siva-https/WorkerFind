
package com.d.workerfind.service;

import com.d.workerfind.dto.ApplyJobRequest;
import com.d.workerfind.entity.Application;
import com.d.workerfind.entity.ApplicationStatusHistory;
import com.d.workerfind.entity.Job;
import com.d.workerfind.entity.User;
import com.d.workerfind.entity.CandidateProfile;
import com.d.workerfind.exception.DuplicateApplicationException;
import com.d.workerfind.repository.ApplicationRepository;
import com.d.workerfind.repository.ApplicationStatusHistoryRepository;
import com.d.workerfind.repository.JobRepository;
import com.d.workerfind.repository.UserRepository;
import com.d.workerfind.repository.CandidateProfileRepository;
import jakarta.persistence.EntityManager;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.d.workerfind.dto.ScheduleInterviewRequest;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Set;

@Service
public class ApplicationService {

    private final ApplicationRepository applicationRepository;
    private final ApplicationStatusHistoryRepository historyRepository;
    private final JobRepository jobRepository;
    private final UserRepository userRepository;
    private final EntityManager entityManager;
    private final OfferLetterService offerLetterService;
    private final CandidateProfileRepository candidateProfileRepository;
    private final CandidateCvService candidateCvService;

    private static final Map<String, Set<String>> ALLOWED_TRANSITIONS = Map.of(
            "APPLIED", Set.of("UNDER_REVIEW", "REJECTED"),
            "UNDER_REVIEW", Set.of("SHORTLISTED", "REJECTED"),
            "SHORTLISTED", Set.of("INTERVIEW", "REJECTED"),
            "INTERVIEW", Set.of("REJECTED")
    );

    public ApplicationService(
            ApplicationRepository applicationRepository,
            ApplicationStatusHistoryRepository historyRepository,
            JobRepository jobRepository,
            UserRepository userRepository,
            EntityManager entityManager,
            OfferLetterService offerLetterService,
            CandidateProfileRepository candidateProfileRepository
            , CandidateCvService candidateCvService) {
        this.applicationRepository = applicationRepository;
        this.historyRepository = historyRepository;
        this.jobRepository = jobRepository;
        this.userRepository = userRepository;
        this.entityManager = entityManager;
        this.offerLetterService = offerLetterService;
        this.candidateProfileRepository = candidateProfileRepository;
        this.candidateCvService = candidateCvService;
    }

    @Transactional
    public Application applyForJob(
            Long jobId,
            String candidateEmail,
            ApplyJobRequest request) {

        Job job = jobRepository.findByIdAndStatus(jobId, "PUBLISHED")
                .orElseThrow(() ->
                        new NoSuchElementException("Published job not found"));

        User candidate = userRepository
                .findWithRolesByEmail(candidateEmail)
                .orElseThrow(() ->
                        new NoSuchElementException("Candidate not found"));

        if (!hasRole(candidate, "CANDIDATE")) {
            throw new AccessDeniedException(
                    "Only candidates can apply for jobs");
        }

        if (applicationRepository.existsByJob_IdAndCandidate_Id(
                jobId, candidate.getId())) {
            throw new DuplicateApplicationException(
                    "You have already applied for this job");
        }

        Application application = new Application();
        application.setJob(job);
        application.setCandidate(candidate);
        application.setCoverLetter(
                request == null ? null : request.getCoverLetter());
        application.setStatus("APPLIED");

        Application saved = applicationRepository.saveAndFlush(application);

        recordStatusChange(
                saved,
                null,
                "APPLIED",
                candidate,
                "Application submitted"
        );

        entityManager.refresh(saved);
        return saved;
    }

    @Transactional(readOnly = true)
    public List<Application> getMyApplications(String candidateEmail) {

        User candidate = userRepository
                .findWithRolesByEmail(candidateEmail)
                .orElseThrow(() ->
                        new NoSuchElementException("Candidate not found"));

        return applicationRepository
                .findByCandidate_IdOrderByAppliedAtDesc(candidate.getId());
    }

    @Transactional(readOnly = true)
    public List<Application> getApplicationsForRecruiterJob(
            Long jobId,
            String recruiterEmail) {

        Job job = jobRepository
                .findByIdAndRecruiter_Email(jobId, recruiterEmail)
                .orElseThrow(() ->
                        new NoSuchElementException(
                                "Job not found for this recruiter"));

        return applicationRepository
                .findByJob_IdAndJob_Recruiter_EmailOrderByAppliedAtDesc(
                        job.getId(),
                        recruiterEmail
                );
    }

    @Transactional
    public Application updateApplicationStatus(
            Long applicationId,
            String recruiterEmail,
            String newStatus) {

        Application application = applicationRepository
                .findByIdWithJobAndCandidate(applicationId)
                .orElseThrow(() ->
                        new NoSuchElementException("Application not found"));

        if (!application.getJob().getRecruiter().getEmail()
                .equals(recruiterEmail)) {
            throw new AccessDeniedException(
                    "You cannot update applications for another recruiter's job");
        }

        User recruiter = userRepository
                .findWithRolesByEmail(recruiterEmail)
                .orElseThrow(() ->
                        new NoSuchElementException("Recruiter not found"));

        if (!hasRole(recruiter, "RECRUITER")) {
            throw new AccessDeniedException(
                    "Only recruiters can update application statuses");
        }

        if (newStatus == null) {
            throw new IllegalArgumentException("Status is required");
        }

        newStatus = newStatus.trim().toUpperCase();

        String currentStatus = application.getStatus();

        Set<String> allowed = ALLOWED_TRANSITIONS.getOrDefault(
                currentStatus, Set.of());

        if (!allowed.contains(newStatus)) {
            throw new IllegalStateException(
                    "Invalid status transition: "
                            + currentStatus + " -> " + newStatus);
        }

        application.setStatus(newStatus);

        Application saved = applicationRepository.save(application);

        recordStatusChange(
                saved,
                currentStatus,
                newStatus,
                recruiter,
                "Status updated by recruiter"
        );

        return saved;
    }

    @Transactional
    public Application withdrawApplication(
            Long applicationId,
            String candidateEmail) {

        User candidate = userRepository
                .findWithRolesByEmail(candidateEmail)
                .orElseThrow(() ->
                        new NoSuchElementException("Candidate not found"));

        if (!hasRole(candidate, "CANDIDATE")) {
            throw new AccessDeniedException(
                    "Only candidates can withdraw applications");
        }

        Application application = applicationRepository
                .findByIdWithJobAndCandidate(applicationId)
                .orElseThrow(() ->
                        new NoSuchElementException("Application not found"));

        if (!application.getCandidate().getId().equals(candidate.getId())) {
            throw new AccessDeniedException(
                    "You cannot withdraw another candidate's application");
        }

        String currentStatus = application.getStatus();

        if (!"APPLIED".equals(currentStatus)) {
            throw new IllegalStateException(
                    "Only applications with APPLIED status can be withdrawn");
        }

        application.setStatus("WITHDRAWN");

        Application saved = applicationRepository.save(application);

        recordStatusChange(
                saved,
                currentStatus,
                "WITHDRAWN",
                candidate,
                "Application withdrawn by candidate"
        );

        return saved;
    }

    private void recordStatusChange(
            Application application,
            String oldStatus,
            String newStatus,
            User changedBy,
            String remarks) {

        ApplicationStatusHistory history = new ApplicationStatusHistory();

        history.setApplication(application);
        history.setOldStatus(oldStatus);
        history.setNewStatus(newStatus);
        history.setChangedBy(changedBy);
        history.setRemarks(remarks);

        historyRepository.save(history);
    }

    private boolean hasRole(User user, String roleName) {
        return user.getRoles().stream()
                .anyMatch(role -> roleName.equals(role.getName()));
    }
    @Transactional(readOnly = true)
    public List<ApplicationStatusHistory> getApplicationHistory(
            Long applicationId,
            String userEmail) {

        Application application = applicationRepository
                .findByIdWithJobAndCandidate(applicationId)
                .orElseThrow(() ->
                        new NoSuchElementException("Application not found"));

        boolean isCandidate = application.getCandidate().getEmail()
                .equals(userEmail);

        boolean isRecruiter = application.getJob().getRecruiter()
                .getEmail().equals(userEmail);

        if (!isCandidate && !isRecruiter) {
            throw new AccessDeniedException(
                    "You cannot view this application's history");
        }

        return historyRepository
                .findByApplication_IdOrderByChangedAtDesc(applicationId);
    }

    @Transactional
    public Application scheduleInterview(
            Long applicationId,
            String recruiterEmail,
            ScheduleInterviewRequest request) {

        Application application = applicationRepository
                .findByIdWithJobAndCandidate(applicationId)
                .orElseThrow(() ->
                        new NoSuchElementException("Application not found"));

        // Verify recruiter owns the job
        if (!application.getJob().getRecruiter().getEmail()
                .equals(recruiterEmail)) {
            throw new AccessDeniedException(
                    "You cannot schedule interviews for another recruiter's job");
        }

        User recruiter = userRepository
                .findWithRolesByEmail(recruiterEmail)
                .orElseThrow(() ->
                        new NoSuchElementException("Recruiter not found"));

        if (!hasRole(recruiter, "RECRUITER")) {
            throw new AccessDeniedException(
                    "Only recruiters can schedule interviews");
        }

        // Only shortlisted applications can be scheduled
        if (!"SHORTLISTED".equals(application.getStatus())) {
            throw new IllegalStateException(
                    "Only shortlisted applications can be scheduled for interview");
        }

        // Prevent multiple interviews
        if (application.getInterviewDate() != null) {
            throw new IllegalStateException(
                    "An interview has already been scheduled");
        }

        String interviewType = request.getInterviewType()
                .trim()
                .toUpperCase();

        if ("ONLINE".equals(interviewType)
                && (request.getMeetingLink() == null
                || request.getMeetingLink().isBlank())) {
            throw new IllegalArgumentException(
                    "Meeting link is required for online interviews");
        }

        if ("IN_PERSON".equals(interviewType)
                && (request.getInterviewLocation() == null
                || request.getInterviewLocation().isBlank())) {
            throw new IllegalArgumentException(
                    "Interview location is required for in-person interviews");
        }

        // Save interview details
        application.setInterviewDate(request.getInterviewDate());
        application.setInterviewType(interviewType);
        application.setMeetingLink(request.getMeetingLink());
        application.setInterviewLocation(request.getInterviewLocation());
        application.setInterviewInstructions(request.getInterviewInstructions());
        application.setInterviewStatus("SCHEDULED");

        // Update application status
        String oldStatus = application.getStatus();
        application.setStatus("INTERVIEW");

        Application saved = applicationRepository.save(application);

        // Record status history
        recordStatusChange(
                saved,
                oldStatus,
                "INTERVIEW",
                recruiter,
                "Interview scheduled by recruiter"
        );

        return saved;
    }
    @Transactional
    public Application issueOffer(
            Long applicationId,
            String recruiterEmail,
            MultipartFile file) throws IOException {

        Application application = applicationRepository
                .findByIdWithJobAndCandidate(applicationId)
                .orElseThrow(() ->
                        new NoSuchElementException("Application not found"));

        // Verify recruiter owns the job
        if (!application.getJob().getRecruiter().getEmail()
                .equals(recruiterEmail)) {
            throw new AccessDeniedException(
                    "You cannot issue offers for another recruiter's job");
        }

        User recruiter = userRepository
                .findWithRolesByEmail(recruiterEmail)
                .orElseThrow(() ->
                        new NoSuchElementException("Recruiter not found"));

        if (!hasRole(recruiter, "RECRUITER")) {
            throw new AccessDeniedException(
                    "Only recruiters can issue offers");
        }

        // Only interviewed candidates can receive offers
        if (!"INTERVIEW".equals(application.getStatus())) {
            throw new IllegalStateException(
                    "Offers can only be issued to interviewed candidates");
        }

        // Store and validate the offer PDF
        OfferLetterService.StoredOffer storedOffer =
                offerLetterService.store(file);

        try {
            String oldStatus = application.getStatus();

            application.setOfferDate(OffsetDateTime.now());
            application.setOfferDocumentPath(storedOffer.storagePath());
            application.setOfferStatus("PENDING");
            application.setStatus("OFFERED");

            Application saved = applicationRepository.save(application);

            recordStatusChange(
                    saved,
                    oldStatus,
                    "OFFERED",
                    recruiter,
                    "Offer letter issued by recruiter"
            );

            return saved;

        } catch (RuntimeException exception) {

            try {
                offerLetterService.deleteStoredOffer(
                        storedOffer.storagePath());
            } catch (IOException cleanupException) {
                exception.addSuppressed(cleanupException);
            }

            throw exception;
        }
    }
    @Transactional(readOnly = true)
    public DownloadableOffer downloadOffer(
            Long applicationId,
            String candidateEmail) throws IOException {

        Application application = applicationRepository
                .findByIdWithJobAndCandidate(applicationId)
                .orElseThrow(() ->
                        new NoSuchElementException("Application not found"));

        // Verify candidate owns this application
        if (!application.getCandidate().getEmail()
                .equals(candidateEmail)) {
            throw new AccessDeniedException(
                    "You cannot download another candidate's offer letter");
        }

        if (!"OFFERED".equals(application.getStatus())
                || application.getOfferDocumentPath() == null) {
            throw new IllegalStateException(
                    "No offer letter is available for this application");
        }

        var path = offerLetterService.getStoredOfferPath(
                application.getOfferDocumentPath());

        return new DownloadableOffer(
                path,
                "offer-letter.pdf",
                "application/pdf"
        );
    }

    public record DownloadableOffer(
            java.nio.file.Path path,
            String fileName,
            String contentType
    ) {}
    @Transactional(readOnly = true)
    public DownloadableCv downloadCandidateCv(
            Long applicationId,
            String recruiterEmail) throws IOException {

        // Find application
        Application application = applicationRepository
                .findByIdWithJobAndCandidate(applicationId)
                .orElseThrow(() ->
                        new NoSuchElementException("Application not found"));

        // Verify recruiter owns this job
        if (!application.getJob().getRecruiter().getEmail()
                .equalsIgnoreCase(recruiterEmail)) {
            throw new AccessDeniedException(
                    "You cannot download CVs for another recruiter's applications");
        }

        // Verify recruiter role
        User recruiter = userRepository
                .findWithRolesByEmail(recruiterEmail)
                .orElseThrow(() ->
                        new NoSuchElementException("Recruiter not found"));

        if (!hasRole(recruiter, "RECRUITER")) {
            throw new AccessDeniedException(
                    "Only recruiters can download candidate CVs");
        }

        // Find candidate profile
        CandidateProfile profile = candidateProfileRepository
                .findByUserId(application.getCandidate().getId())
                .orElseThrow(() ->
                        new NoSuchElementException(
                                "Candidate profile not found"));

        // Verify CV exists
        if (profile.getCvStoragePath() == null
                || profile.getCvStoragePath().isBlank()) {
            throw new NoSuchElementException(
                    "Candidate has not uploaded a CV");
        }

        // Get securely validated CV path
        var path = candidateCvService.getStoredCvPath(
                profile.getCvStoragePath());

        return new DownloadableCv(
                path,
                profile.getCvFileName() != null
                        ? profile.getCvFileName()
                        : "candidate-cv.pdf",
                "application/pdf"
        );
    }

    public record DownloadableCv(
            java.nio.file.Path path,
            String fileName,
            String contentType
    ) {}
}
