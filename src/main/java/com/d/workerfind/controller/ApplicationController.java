
package com.d.workerfind.controller;

import com.d.workerfind.dto.ApplicationResponse;
import com.d.workerfind.dto.ApplyJobRequest;
import com.d.workerfind.entity.Application;
import com.d.workerfind.service.ApplicationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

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
}
