
package com.d.workerfind.controller;

import com.d.workerfind.dto.ApplicationResponse;
import com.d.workerfind.dto.CreateJobRequest;
import com.d.workerfind.dto.JobResponse;
import com.d.workerfind.dto.UpdateJobRequest;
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

    public JobController(JobService jobService) {
        this.jobService = jobService;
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



}
