
package com.d.workerfind.controller;

import com.d.workerfind.dto.*;
import com.d.workerfind.entity.Application;
import com.d.workerfind.entity.Job;
import com.d.workerfind.service.JobService;
import com.d.workerfind.service.ApplicationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;


@RestController
@RequestMapping("/api/recruiter/jobs")
public class JobController {

    private final JobService jobService;
    private final ApplicationService applicationService;

    public JobController(JobService jobService,ApplicationService applicationService) {
        this.jobService = jobService;
        this.applicationService = applicationService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public JobResponse createJob(
            @Valid @RequestBody CreateJobRequest request,
            Authentication authentication) {

        Job job = jobService.createJob(
                request,
                authentication.getName()
        );

        return JobResponse.from(job);
    }

    @PostMapping("/{id}/publish")
    public JobResponse publishJob(
            @PathVariable Long id,
            Authentication authentication) {

        Job job = jobService.publishJob(
                id,
                authentication.getName()
        );

        return JobResponse.from(job);
    }

    @PutMapping("/{id}")
    public JobResponse updateJob(
            @PathVariable Long id,
            @Valid @RequestBody UpdateJobRequest request,
            Authentication authentication) {

        Job job = jobService.updateJob(
                id,
                authentication.getName(),
                request
        );

        return JobResponse.from(job);
    }
    @PostMapping("/{id}/close")
    public JobResponse closeJob(
            @PathVariable Long id,
            Authentication authentication) {

        Job job = jobService.closeJob(
                id,
                authentication.getName()
        );

        return JobResponse.from(job);
    }

    @PostMapping("/{id}/archive")
    public JobResponse archiveJob(
            @PathVariable Long id,
            Authentication authentication) {

        Job job = jobService.archiveJob(
                id,
                authentication.getName()
        );

        return JobResponse.from(job);
    }

    @GetMapping("/{id}/applications")
    public List<ApplicationResponse> getJobApplications(
            @PathVariable Long id,
            Authentication authentication) {

        return applicationService
                .getApplicationsForRecruiterJob(
                        id,
                        authentication.getName()
                )
                .stream()
                .map(ApplicationResponse::from)
                .toList();
    }

    @PatchMapping("/applications/{applicationId}/status")
    public ApplicationResponse updateApplicationStatus(
            @PathVariable Long applicationId,
            @Valid @RequestBody UpdateApplicationStatusRequest request,
            Authentication authentication) {

        Application application = applicationService.updateApplicationStatus(
                applicationId,
                authentication.getName(),
                request.getStatus()
        );

        return ApplicationResponse.from(application);
    }




}
