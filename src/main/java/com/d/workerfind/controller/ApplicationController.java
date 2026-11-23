package com.d.workerfind.controller;

import com.d.workerfind.dto.ApplicationResponse;
import com.d.workerfind.dto.ApplicationStatusHistoryResponse;
import com.d.workerfind.dto.ApplyJobRequest;
import com.d.workerfind.entity.Application;
import com.d.workerfind.service.ApplicationService;
import jakarta.validation.Valid;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/candidate/applications")
public class ApplicationController {

    private final ApplicationService applicationService;

    public ApplicationController(ApplicationService applicationService) {
        this.applicationService = applicationService;
    }

    // Submit a job application (with optional cover letter in request body)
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

    // List applications for the currently authenticated candidate
    @GetMapping("/me")
    public List<ApplicationResponse> getMyApplications(
            Authentication authentication) {

        return applicationService
                .getMyApplications(authentication.getName())
                .stream()
                .map(ApplicationResponse::from)
                .toList();
    }

    // Withdraw a candidate's application while still in APPLIED status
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

    // Record candidate's Yes (accepted = true) or No (accepted = false) response to an offer
    @PatchMapping("/{applicationId}/offer-response")
    public ApplicationResponse respondToOffer(
            @PathVariable Long applicationId,
            @RequestBody Map<String, Boolean> body,
            Authentication authentication) {

        Boolean accepted = body.get("accepted");
        if (accepted == null) {
            throw new IllegalArgumentException("'accepted' (true/false) is required");
        }

        Application updated = applicationService.respondToOffer(
                applicationId,
                authentication.getName(),
                accepted
        );

        return ApplicationResponse.from(updated);
    }

    // Download offer letter PDF if attached to the application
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

    // View status change history for an application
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