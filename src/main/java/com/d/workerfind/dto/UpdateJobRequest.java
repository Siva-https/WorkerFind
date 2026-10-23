
package com.d.workerfind.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Getter
@Setter
public class UpdateJobRequest {

    @NotBlank(message = "Job title is required")
    @Size(max = 200)
    private String title;

    @NotBlank(message = "Job description is required")
    private String description;

    private String requirements;

    @Size(max = 150)
    private String location;

    @NotBlank(message = "Employment type is required")
    private String employmentType;

    @NotBlank(message = "Workplace type is required")
    private String workplaceType;

    @DecimalMin(value = "0.0", message = "Minimum salary cannot be negative")
    private BigDecimal salaryMin;

    @DecimalMin(value = "0.0", message = "Maximum salary cannot be negative")
    private BigDecimal salaryMax;

    @Size(min = 3, max = 3, message = "Currency must be a 3-letter code")
    private String currency = "INR";

    @FutureOrPresent(message = "Application deadline cannot be in the past")
    private LocalDate applicationDeadline;
}
