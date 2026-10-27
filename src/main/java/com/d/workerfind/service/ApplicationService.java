
package com.d.workerfind.service;

import com.d.workerfind.dto.ApplyJobRequest;
import com.d.workerfind.entity.Application;
import com.d.workerfind.entity.Job;
import com.d.workerfind.entity.User;
import com.d.workerfind.exception.DuplicateApplicationException;
import com.d.workerfind.repository.ApplicationRepository;
import com.d.workerfind.repository.JobRepository;
import com.d.workerfind.repository.UserRepository;
import jakarta.persistence.EntityManager;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.NoSuchElementException;

@Service
public class ApplicationService {

    private final ApplicationRepository applicationRepository;
    private final JobRepository jobRepository;
    private final UserRepository userRepository;
    private final EntityManager entityManager;

    public ApplicationService(
            ApplicationRepository applicationRepository,
            JobRepository jobRepository,
            UserRepository userRepository,
            EntityManager entityManager) {
        this.applicationRepository = applicationRepository;
        this.jobRepository = jobRepository;
        this.userRepository = userRepository;
        this.entityManager = entityManager;
    }

    @Transactional
    public Application applyForJob(
            Long jobId,
            String candidateEmail,
            ApplyJobRequest request) {

        Job job = jobRepository.findByIdAndStatus(jobId, "PUBLISHED")
                .orElseThrow(() ->
                        new java.util.NoSuchElementException(
                                "Published job not found"));

        User candidate = userRepository
                .findWithRolesByEmail(candidateEmail)
                .orElseThrow(() ->
                        new java.util.NoSuchElementException(
                                "Candidate not found"));

        boolean isCandidate = candidate.getRoles().stream()
                .anyMatch(role ->
                        "CANDIDATE".equals(role.getName()));

        if (!isCandidate) {
            throw new org.springframework.security.access.AccessDeniedException(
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
        entityManager.refresh(saved);

        return saved;
    }

    @Transactional(readOnly = true)
    public List<Application> getMyApplications(String candidateEmail) {
        User candidate = userRepository
                .findWithRolesByEmail(candidateEmail)
                .orElseThrow(() ->
                        new java.util.NoSuchElementException(
                                "Candidate not found"));

        return applicationRepository
                .findByCandidate_IdOrderByAppliedAtDesc(candidate.getId());
    }

    @Transactional(readOnly = true)
    public List<Application> getApplicationsForRecruiterJob(
            Long jobId,
            String recruiterEmail) {

        // Verify that the job belongs to this recruiter.
        Job job = jobRepository
                .findByIdAndRecruiter_Email(jobId, recruiterEmail)
                .orElseThrow(() ->
                        new java.util.NoSuchElementException(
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
                .orElseThrow(() -> new NoSuchElementException("Application not found"));

        // Ensure the application belongs to a job owned by this recruiter.
        if (!application.getJob().getRecruiter().getEmail()
                .equals(recruiterEmail)) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "You cannot update applications for another recruiter's job");
        }

        String currentStatus = application.getStatus();

        if (!"APPLIED".equals(currentStatus)
                && !"UNDER_REVIEW".equals(currentStatus)
                && !"SHORTLISTED".equals(currentStatus)) {
            throw new IllegalStateException(
                    "This application can no longer be updated");
        }

        application.setStatus(newStatus);
        return applicationRepository.save(application);
    }




}
