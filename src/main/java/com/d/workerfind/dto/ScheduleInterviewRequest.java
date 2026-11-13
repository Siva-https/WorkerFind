
package com.d.workerfind.dto;

import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import lombok.Getter;
import lombok.Setter;

import java.time.OffsetDateTime;

@Getter
@Setter
public class ScheduleInterviewRequest {

    @NotNull(message = "Interview date is required")
    @Future(message = "Interview date must be in the future")
    private OffsetDateTime interviewDate;

    @NotBlank(message = "Interview type is required")
    @Pattern(
            regexp = "ONLINE|IN_PERSON",
            message = "Interview type must be ONLINE or IN_PERSON"
    )
    private String interviewType;

    private String meetingLink;

    private String interviewLocation;

    private String interviewInstructions;
}
