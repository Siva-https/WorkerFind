
package com.d.workerfind.controller;

import com.d.workerfind.dto.ApplicationResponse;
import com.d.workerfind.dto.ApplicationStatusHistoryResponse;
import com.d.workerfind.dto.ApplyJobRequest;
import com.d.workerfind.dto.ScheduleInterviewRequest;
import com.d.workerfind.entity.Application;
import com.d.workerfind.service.ApplicationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import java.io.IOException;

import java.util.List;

@RestController
@RequestMapping("/api/candidate/applications")
public class ApplicationController {

    private final ApplicationService applicationService;

    public ApplicationController(ApplicationService applicationService) {
        this.applicationService = applicationService;
    }

    @PostMapping("/jobs/{jobId}")
    @ResponseStatus(HttpStatus.CREATED)
    public ApplicationResponse applyForJob(
            @PathVariable Long jobId,
            @Valid @RequestBody(required = false) ApplyJobRequest request,
            Authentication authentication) {

        Application application = applicationService.applyForJob(
                jobId,
                authentication.getName(),
                request
        );

        return ApplicationResponse.from(application);
    }

    @GetMapping("/me")
    public List<ApplicationResponse> getMyApplications(
            Authentication authentication) {

        return applicationService
                .getMyApplications(authentication.getName())
                .stream()
                .map(ApplicationResponse::from)
                .toList();
    }

    @PatchMapping("/{applicationId}/withdraw")
    public ApplicationResponse withdrawApplication(
            @PathVariable Long applicationId,
            Authentication authentication) {

        Application application = applicationService.withdrawApplication(
                applicationId,
                authentication.getName()
        );

        return ApplicationResponse.from(application);
    }

    @GetMapping("/{applicationId}/offer")
    public ResponseEntity<Resource> downloadMyOffer(
            @PathVariable Long applicationId,
            Authentication authentication) throws IOException {

        ApplicationService.DownloadableOffer offer =
                applicationService.downloadOffer(
                        applicationId,
                        authentication.getName()
                );

        Resource resource = new FileSystemResource(offer.path());

        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"offer-letter.pdf\""
                )
                .body(resource);
    }
    @GetMapping("/{applicationId}/history")
    public List<ApplicationStatusHistoryResponse> getApplicationHistory(
            @PathVariable Long applicationId,
            Authentication authentication) {

        return applicationService.getApplicationHistory(
                        applicationId,
                        authentication.getName()
                ).stream()
                .map(ApplicationStatusHistoryResponse::from)
                .toList();
    }
}