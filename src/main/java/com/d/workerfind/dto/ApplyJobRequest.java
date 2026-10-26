
package com.d.workerfind.dto;

import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ApplyJobRequest {

    @Size(max = 5000, message = "Cover letter cannot exceed 5000 characters")
    private String coverLetter;
}
