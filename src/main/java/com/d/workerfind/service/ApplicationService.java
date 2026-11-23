package com.d.workerfind.service;

import com.d.workerfind.dto.ApplyJobRequest;
import com.d.workerfind.dto.ScheduleInterviewRequest;
import com.d.workerfind.entity.Application;
import com.d.workerfind.entity.ApplicationStatusHistory;
import com.d.workerfind.entity.CandidateProfile;
import com.d.workerfind.entity.Job;
import com.d.workerfind.entity.User;
import com.d.workerfind.exception.DuplicateApplicationException;
import com.d.workerfind.repository.ApplicationRepository;
import com.d.workerfind.repository.ApplicationStatusHistoryRepository;
import com.d.workerfind.repository.CandidateProfileRepository;
import com.d.workerfind.repository.JobRepository;
import com.d.workerfind.repository.UserRepository;
import jakarta.persistence.EntityManager;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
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

    // Allowed forward status transitions during recruiter review
    private static final Map<String, Set<String>> ALLOWED_TRANSITIONS = Map.of(
            "APPLIED", Set.of("UNDER_REVIEW", "REJECTED"),
            "UNDER_REVIEW", Set.of("SHORTLISTED", "REJECTED"),
            "SHORTLISTED", Set.of("INTERVIEW", "REJECTED"),
            "INTERVIEW", Set.of("OFFERED", "REJECTED")
    );

    public ApplicationService(
            ApplicationRepository applicationRepository,
            ApplicationStatusHistoryRepository historyRepository,
            JobRepository jobRepository,
            UserRepository userRepository,
            EntityManager entityManager,
            OfferLetterService offerLetterService,
            CandidateProfileRepository candidateProfileRepository,
            CandidateCvService candidateCvService) {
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

        // 1. Verify target job exists and is currently published
        Job job = jobRepository.findByIdAndStatus(jobId, "PUBLISHED")
                .orElseThrow(() ->
                        new NoSuchElementException("Published job not found"));

        // 2. Load candidate and ensure they hold the CANDIDATE role
        User candidate = userRepository
                .findWithRolesByEmail(candidateEmail)
                .orElseThrow(() ->
                        new NoSuchElementException("Candidate not found"));

        if (!hasRole(candidate, "CANDIDATE")) {
            throw new AccessDeniedException(
                    "Only candidates can apply for jobs");
        }

        // 3. Enforce 100% profile completeness (8 required items + CV storage path)
        CandidateProfile profile = candidateProfileRepository
                .findByUserId(candidate.getId())
                .orElseThrow(() -> new IllegalStateException(
                        "Please complete your candidate profile (100%) and upload your CV before applying for jobs."));

        if (isBlank(profile.getDesiredJobTitle())
                || isBlank(profile.getLocation())
                || isBlank(profile.getPhone())
                || isBlank(profile.getProfessionalSummary())
                || isBlank(profile.getSkills())
                || isBlank(profile.getEducation())
                || isBlank(profile.getExperience())
                || isBlank(profile.getCvFileName())
                || isBlank(profile.getCvStoragePath())) {
            throw new IllegalStateException(
                    "Please complete your profile (100%) including all details and your CV before applying for a job.");
        }

        // 4. Prevent duplicate applications to the same job
        if (applicationRepository.existsByJob_IdAndCandidate_Id(
                jobId, candidate.getId())) {
            throw new DuplicateApplicationException(
                    "You have already applied for this job");
        }

        // 5. Create application with optional cover letter from request body
        Application application = new Application();
        application.setJob(job);
        application.setCandidate(candidate);
        String coverLetter = (request == null || request.getCoverLetter() == null)
                ? null
                : request.getCoverLetter().trim();
        application.setCoverLetter(
                (coverLetter == null || coverLetter.isEmpty()) ? null : coverLetter);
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

        // Verify recruiter owns the job posting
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

        // Enforce state machine transition rules
        Set<String> allowed = ALLOWED_TRANSITIONS.getOrDefault(
                currentStatus, Set.of());

        if (!allowed.contains(newStatus)) {
            throw new IllegalStateException(
                    "Invalid status transition: "
                            + currentStatus + " -> " + newStatus);
        }

        application.setStatus(newStatus);
        application.setStatus(newStatus);

        // Initialize offer date and PENDING status when recruiter sends an offer after interview
        if ("OFFERED".equals(newStatus)) {
            application.setOfferDate(OffsetDateTime.now());
            application.setOfferStatus("PENDING");
        }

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

        // Only fresh APPLIED applications can be withdrawn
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

    // Allows candidate to toggle Yes (ACCEPTED) or No (DECLINED) on an OFFERED application
    @Transactional
    public Application respondToOffer(
            Long applicationId,
            String candidateEmail,
            boolean accepted) {

        User candidate = userRepository
                .findWithRolesByEmail(candidateEmail)
                .orElseThrow(() ->
                        new NoSuchElementException("Candidate not found"));

        if (!hasRole(candidate, "CANDIDATE")) {
            throw new AccessDeniedException(
                    "Only candidates can respond to offers");
        }

        Application application = applicationRepository
                .findByIdWithJobAndCandidate(applicationId)
                .orElseThrow(() ->
                        new NoSuchElementException("Application not found"));

        if (!application.getCandidate().getId().equals(candidate.getId())) {
            throw new AccessDeniedException(
                    "You cannot respond to another candidate's offer");
        }

        if (!"OFFERED".equals(application.getStatus())) {
            throw new IllegalStateException(
                    "Offer response is only available when application status is OFFERED");
        }

        String decision = accepted ? "ACCEPTED" : "DECLINED";
        application.setOfferStatus(decision);

        Application saved = applicationRepository.save(application);

        recordStatusChange(
                saved,
                "OFFERED",
                "OFFERED",
                candidate,
                accepted
                        ? "Candidate selected YES (Accepted offer)"
                        : "Candidate selected NO (Declined offer)"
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

    private boolean isBlank(String value) {
        return value == null || value.trim().isEmpty();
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

        if (!"SHORTLISTED".equals(application.getStatus())) {
            throw new IllegalStateException(
                    "Only shortlisted applications can be scheduled for interview");
        }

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

        application.setInterviewDate(request.getInterviewDate());
        application.setInterviewType(interviewType);
        application.setMeetingLink(request.getMeetingLink());
        application.setInterviewLocation(request.getInterviewLocation());
        application.setInterviewInstructions(request.getInterviewInstructions());
        application.setInterviewStatus("SCHEDULED");

        String oldStatus = application.getStatus();
        application.setStatus("INTERVIEW");

        Application saved = applicationRepository.save(application);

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

        if (!"INTERVIEW".equals(application.getStatus())) {
            throw new IllegalStateException(
                    "Offers can only be issued to interviewed candidates");
        }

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

        Application application = applicationRepository
                .findByIdWithJobAndCandidate(applicationId)
                .orElseThrow(() ->
                        new NoSuchElementException("Application not found"));

        if (!application.getJob().getRecruiter().getEmail()
                .equalsIgnoreCase(recruiterEmail)) {
            throw new AccessDeniedException(
                    "You cannot download CVs for another recruiter's applications");
        }

        User recruiter = userRepository
                .findWithRolesByEmail(recruiterEmail)
                .orElseThrow(() ->
                        new NoSuchElementException("Recruiter not found"));

        if (!hasRole(recruiter, "RECRUITER")) {
            throw new AccessDeniedException(
                    "Only recruiters can download candidate CVs");
        }

        CandidateProfile profile = candidateProfileRepository
                .findByUserId(application.getCandidate().getId())
                .orElseThrow(() ->
                        new NoSuchElementException(
                                "Candidate profile not found"));

        if (profile.getCvStoragePath() == null
                || profile.getCvStoragePath().isBlank()) {
            throw new NoSuchElementException(
                    "Candidate has not uploaded a CV");
        }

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