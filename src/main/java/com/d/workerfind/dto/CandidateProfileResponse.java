
package com.d.workerfind.dto;

import com.d.workerfind.entity.CandidateProfile;
import java.time.LocalDateTime;

public record CandidateProfileResponse(
        Long id,
        String fullName,
        String email,
        String phone,
        String location,
        String professionalSummary,
        String skills,
        String education,
        String experience,
        String desiredJobTitle,
        String cvFileName,
        String cvContentType,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
    public static CandidateProfileResponse from(
            CandidateProfile profile) {

        return new CandidateProfileResponse(
                profile.getId(),
                profile.getUser().getFullName(),
                profile.getUser().getEmail(),
                profile.getPhone(),
                profile.getLocation(),
                profile.getProfessionalSummary(),
                profile.getSkills(),
                profile.getEducation(),
                profile.getExperience(),
                profile.getDesiredJobTitle(),
                profile.getCvFileName(),
                profile.getCvContentType(),
                profile.getCreatedAt(),
                profile.getUpdatedAt()
        );
    }
}
