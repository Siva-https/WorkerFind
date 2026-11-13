
package com.d.workerfind.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateApplicationStatusRequest {

    @NotBlank(message = "Status is required")
    @Pattern(
            regexp = "UNDER_REVIEW|SHORTLISTED|INTERVIEW|OFFERED|REJECTED",
            message = "Status must be UNDER_REVIEW, SHORTLISTED, INTERVIEW, OFFERED, or REJECTED"
    )
    private String status;
}
