
package com.d.workerfind.dto;

import jakarta.validation.constraints.Size;

public record CandidateProfileRequest(

        @Size(max = 20, message = "Phone number must not exceed 20 characters")
        String phone,

        @Size(max = 150, message = "Location must not exceed 150 characters")
        String location,

        @Size(max = 5000, message = "Professional summary must not exceed 5000 characters")
        String professionalSummary,

        @Size(max = 3000, message = "Skills must not exceed 3000 characters")
        String skills,

        @Size(max = 5000, message = "Education must not exceed 5000 characters")
        String education,

        @Size(max = 10000, message = "Experience must not exceed 10000 characters")
        String experience,

        @Size(max = 150, message = "Desired job title must not exceed 150 characters")
        String desiredJobTitle

) {
}
