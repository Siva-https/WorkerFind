
package com.d.workerfind.controller;

import com.d.workerfind.dto.CreateJobRequest;
import com.d.workerfind.dto.JobResponse;
import com.d.workerfind.dto.UpdateJobRequest;
import com.d.workerfind.entity.Job;
import com.d.workerfind.service.JobService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;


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


}
