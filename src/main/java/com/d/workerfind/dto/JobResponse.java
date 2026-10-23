
package com.d.workerfind.dto;

import com.d.workerfind.entity.Job;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;

@Getter
@AllArgsConstructor
public class JobResponse {

    private Long id;
    private String title;
    private String description;
    private String requirements;
    private String location;
    private String employmentType;
    private String workplaceType;
    private BigDecimal salaryMin;
    private BigDecimal salaryMax;
    private String currency;
    private String status;
    private LocalDate applicationDeadline;
    private Long recruiterId;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;

    public static JobResponse from(Job job) {
        return new JobResponse(
                job.getId(),
                job.getTitle(),
                job.getDescription(),
                job.getRequirements(),
                job.getLocation(),
                job.getEmploymentType(),
                job.getWorkplaceType(),
                job.getSalaryMin(),
                job.getSalaryMax(),
                job.getCurrency(),
                job.getStatus(),
                job.getApplicationDeadline(),
                job.getRecruiter().getId(),
                job.getCreatedAt(),
                job.getUpdatedAt()
        );
    }
}
