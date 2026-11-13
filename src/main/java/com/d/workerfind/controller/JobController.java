
package com.d.workerfind.controller;

import com.d.workerfind.dto.*;
import com.d.workerfind.entity.Application;
import com.d.workerfind.entity.Job;
import com.d.workerfind.service.ApplicationService;
import com.d.workerfind.service.JobService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;

import java.io.IOException;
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
    @GetMapping
    public List<JobResponse> getRecruiterJobs(
            Authentication authentication) {

        return jobService
                .getRecruiterJobs(authentication.getName())
                .stream()
                .map(JobResponse::from)
                .toList();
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

    @PutMapping("/applications/{applicationId}/interview")
    public ApplicationResponse scheduleInterview(
            @PathVariable Long applicationId,
            @Valid @RequestBody ScheduleInterviewRequest request,
            Authentication authentication) {

        Application application = applicationService.scheduleInterview(
                applicationId,
                authentication.getName(),
                request
        );

        return ApplicationResponse.from(application);
    }
    @PostMapping(
            value = "/applications/{applicationId}/offer",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ApplicationResponse issueOffer(
            @PathVariable Long applicationId,
            @RequestPart("file") MultipartFile file,
            Authentication authentication) throws IOException {

        Application application = applicationService.issueOffer(
                applicationId,
                authentication.getName(),
                file
        );

        return ApplicationResponse.from(application);
    }


    @GetMapping("/applications/{applicationId}/cv")
    public ResponseEntity<Resource> downloadCandidateCv(
            @PathVariable Long applicationId,
            Authentication authentication) throws IOException {

        ApplicationService.DownloadableCv cv =
                applicationService.downloadCandidateCv(
                        applicationId,
                        authentication.getName()
                );

        Resource resource = new FileSystemResource(cv.path());

        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment()
                                .filename(cv.fileName())
                                .build()
                                .toString()
                )
                .body(resource);
    }
}
