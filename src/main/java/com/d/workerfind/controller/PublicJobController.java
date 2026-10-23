
package com.d.workerfind.controller;

import com.d.workerfind.dto.JobResponse;
import com.d.workerfind.entity.Job;
import com.d.workerfind.service.JobService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.NoSuchElementException;

@RestController
@RequestMapping("/api/jobs")
public class PublicJobController {

    private final JobService jobService;

    public PublicJobController(JobService jobService) {
        this.jobService = jobService;
    }

    @GetMapping
    public List<JobResponse> getPublishedJobs() {
        return jobService.getPublishedJobs()
                .stream()
                .map(JobResponse::from)
                .toList();
    }

    @GetMapping("/{id}")
    public JobResponse getPublishedJobById(
            @PathVariable Long id) {

        try {
            Job job = jobService.getPublishedJobById(id);
            return JobResponse.from(job);

        } catch (NoSuchElementException exception) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Published job not found"
            );
        }
    }
}
