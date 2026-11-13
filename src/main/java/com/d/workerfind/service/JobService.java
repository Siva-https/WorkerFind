
package com.d.workerfind.service;

import com.d.workerfind.dto.CreateJobRequest;
import com.d.workerfind.dto.UpdateJobRequest;
import com.d.workerfind.entity.Job;
import com.d.workerfind.entity.User;
import com.d.workerfind.repository.JobRepository;
import com.d.workerfind.repository.UserRepository;
import jakarta.persistence.EntityManager;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Locale;
import java.util.NoSuchElementException;

@Service
public class JobService {

    private final JobRepository jobRepository;
    private final UserRepository userRepository;
    private final EntityManager entityManager;

    public JobService(
            JobRepository jobRepository,
            UserRepository userRepository,
            EntityManager entityManager) {
        this.jobRepository = jobRepository;
        this.userRepository = userRepository;
        this.entityManager = entityManager;
    }

    // Create a new job as a recruiter.
    @Transactional
    public Job createJob(
            CreateJobRequest request,
            String recruiterEmail) {

        User recruiter = userRepository
                .findWithRolesByEmail(recruiterEmail)
                .orElseThrow(() ->
                        new NoSuchElementException(
                                "Recruiter account not found"));

        if (!"ACTIVE".equals(recruiter.getAccountStatus())) {
            throw new IllegalArgumentException(
                    "Recruiter account is not active");
        }

        boolean isRecruiter = recruiter.getRoles().stream()
                .anyMatch(role ->
                        "RECRUITER".equals(role.getName()));

        if (!isRecruiter) {
            throw new IllegalArgumentException(
                    "Only recruiters can create job postings");
        }

        validateJobRequest(
                request.getEmploymentType(),
                request.getWorkplaceType(),
                request.getSalaryMin(),
                request.getSalaryMax(),
                request.getCurrency()
        );

        Job job = new Job();
        job.setRecruiter(recruiter);
        job.setTitle(request.getTitle().trim());
        job.setDescription(request.getDescription().trim());
        job.setRequirements(trimToNull(request.getRequirements()));
        job.setLocation(trimToNull(request.getLocation()));
        job.setEmploymentType(normalize(request.getEmploymentType()));
        job.setWorkplaceType(normalize(request.getWorkplaceType()));
        job.setSalaryMin(request.getSalaryMin());
        job.setSalaryMax(request.getSalaryMax());
        job.setCurrency(normalizeCurrency(request.getCurrency()));
        job.setStatus("DRAFT");
        job.setApplicationDeadline(request.getApplicationDeadline());

        Job savedJob = jobRepository.saveAndFlush(job);

        // Reload database-generated timestamps.
        entityManager.refresh(savedJob);

        return savedJob;
    }

    // Return all published jobs.
    @Transactional(readOnly = true)
    public List<Job> getPublishedJobs() {
        return jobRepository
                .findByStatusOrderByCreatedAtDesc("PUBLISHED");
    }

    // Return all jobs belonging to a recruiter.
    @Transactional(readOnly = true)
    public List<Job> getRecruiterJobs(String recruiterEmail) {
        return jobRepository
                .findByRecruiter_EmailOrderByCreatedAtDesc(recruiterEmail);
    }

    // Return one published job.
    @Transactional(readOnly = true)
    public Job getPublishedJobById(Long jobId) {
        return jobRepository
                .findByIdAndStatus(jobId, "PUBLISHED")
                .orElseThrow(() ->
                        new NoSuchElementException(
                                "Published job not found with ID: " + jobId));
    }

    // Publish a draft job owned by this recruiter.
    @Transactional
    public Job publishJob(Long jobId, String recruiterEmail) {
        Job job = jobRepository
                .findByIdAndRecruiter_Email(jobId, recruiterEmail)
                .orElseThrow(() ->
                        new NoSuchElementException(
                                "Job not found for this recruiter"));

        if (!"DRAFT".equals(job.getStatus())) {
            throw new IllegalStateException(
                    "Only draft jobs can be published");
        }

        job.setStatus("PUBLISHED");

        return jobRepository.save(job);
    }

    // Update a job owned by this recruiter.
    @Transactional
    public Job updateJob(
            Long jobId,
            String recruiterEmail,
            UpdateJobRequest request) {

        Job job = jobRepository
                .findByIdAndRecruiter_Email(jobId, recruiterEmail)
                .orElseThrow(() ->
                        new NoSuchElementException(
                                "Job not found for this recruiter"));

        validateJobRequest(
                request.getEmploymentType(),
                request.getWorkplaceType(),
                request.getSalaryMin(),
                request.getSalaryMax(),
                request.getCurrency()
        );

        job.setTitle(request.getTitle().trim());
        job.setDescription(request.getDescription().trim());
        job.setRequirements(trimToNull(request.getRequirements()));
        job.setLocation(trimToNull(request.getLocation()));
        job.setEmploymentType(normalize(request.getEmploymentType()));
        job.setWorkplaceType(normalize(request.getWorkplaceType()));
        job.setSalaryMin(request.getSalaryMin());
        job.setSalaryMax(request.getSalaryMax());
        job.setCurrency(normalizeCurrency(request.getCurrency()));
        job.setApplicationDeadline(request.getApplicationDeadline());

        return jobRepository.save(job);
    }

    // Shared validation for create and update requests.
    private void validateJobRequest(
            String employmentType,
            String workplaceType,
            BigDecimal salaryMin,
            BigDecimal salaryMax,
            String currency) {

        if (salaryMin != null && salaryMin.signum() < 0) {
            throw new IllegalArgumentException(
                    "Minimum salary cannot be negative");
        }

        if (salaryMax != null && salaryMax.signum() < 0) {
            throw new IllegalArgumentException(
                    "Maximum salary cannot be negative");
        }

        if (salaryMin != null
                && salaryMax != null
                && salaryMin.compareTo(salaryMax) > 0) {
            throw new IllegalArgumentException(
                    "Minimum salary cannot exceed maximum salary");
        }

        if (currency != null
                && !currency.trim().matches("[A-Za-z]{3}")) {
            throw new IllegalArgumentException(
                    "Currency must be a 3-letter code, such as INR");
        }

        if (!isAllowed(
                employmentType,
                "FULL_TIME",
                "PART_TIME",
                "CONTRACT",
                "INTERNSHIP",
                "TEMPORARY")) {
            throw new IllegalArgumentException(
                    "Invalid employment type");
        }

        if (!isAllowed(
                workplaceType,
                "ONSITE",
                "REMOTE",
                "HYBRID")) {
            throw new IllegalArgumentException(
                    "Invalid workplace type");
        }
    }

    private boolean isAllowed(String value, String... allowedValues) {
        if (value == null) {
            return false;
        }

        String normalized = normalize(value);

        for (String allowed : allowedValues) {
            if (allowed.equals(normalized)) {
                return true;
            }
        }

        return false;
    }

    private String normalize(String value) {
        return value.trim().toUpperCase(Locale.ROOT);
    }

    private String normalizeCurrency(String currency) {
        if (currency == null || currency.isBlank()) {
            return "INR";
        }

        return normalize(currency);
    }

    private String trimToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }

        return value.trim();
    }

    @Transactional
    public Job closeJob(Long jobId, String recruiterEmail) {

        Job job = jobRepository
                .findByIdAndRecruiter_Email(jobId, recruiterEmail)
                .orElseThrow(() ->
                        new java.util.NoSuchElementException(
                                "Job not found for this recruiter"));

        if (!"PUBLISHED".equals(job.getStatus())) {
            throw new IllegalStateException(
                    "Only published jobs can be closed");
        }

        job.setStatus("CLOSED");

        return jobRepository.save(job);
    }

    @Transactional
    public Job archiveJob(Long jobId, String recruiterEmail) {
        Job job = jobRepository
                .findByIdAndRecruiter_Email(jobId, recruiterEmail)
                .orElseThrow(() ->
                        new java.util.NoSuchElementException(
                                "Job not found for this recruiter"));

        if (!"CLOSED".equals(job.getStatus())) {
            throw new IllegalStateException(
                    "Only closed jobs can be archived");
        }

        job.setStatus("ARCHIVED");
        return jobRepository.save(job);
    }

    public List<Job> searchPublishedJobs(String keyword) {
        if (keyword == null || keyword.isBlank()) {
            return getPublishedJobs();
        }

        return jobRepository
                .findByStatusAndTitleContainingIgnoreCaseOrderByCreatedAtDesc(
                        "PUBLISHED",
                        keyword.trim()
                );
    }

    @Transactional(readOnly = true)
    public List<Job> filterPublishedJobs(
            String location,
            String employmentType,
            String workplaceType,
            BigDecimal minSalary,
            BigDecimal maxSalary) {

        return jobRepository.filterPublishedJobs(
                location == null || location.isBlank()
                        ? null : location.trim(),
                employmentType == null || employmentType.isBlank()
                        ? null : employmentType.trim().toUpperCase(),
                workplaceType == null || workplaceType.isBlank()
                        ? null : workplaceType.trim().toUpperCase(),
                minSalary,
                maxSalary
        );
    }



}
