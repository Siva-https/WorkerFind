
package com.d.workerfind.service;

import com.d.workerfind.dto.CandidateProfileRequest;
import com.d.workerfind.entity.CandidateProfile;
import com.d.workerfind.entity.User;
import com.d.workerfind.repository.CandidateProfileRepository;
import com.d.workerfind.repository.UserRepository;
import com.d.workerfind.dto.CandidateProfileResponse;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Path;

@Service
public class CandidateProfileService {

    private final CandidateProfileRepository profileRepository;
    private final UserRepository userRepository;
    private final CandidateCvService candidateCvService;

    public CandidateProfileService(
            CandidateProfileRepository profileRepository,
            UserRepository userRepository,CandidateCvService candidateCvService) {
        this.profileRepository = profileRepository;
        this.userRepository = userRepository;
        this.candidateCvService = candidateCvService;
    }
    @Transactional(readOnly = true)
    public CandidateProfileResponse getMyProfile() {
        User user = getAuthenticatedCandidate();

        CandidateProfile profile = profileRepository.findByUserId(user.getId())
                .orElseGet(() -> {
                    CandidateProfile newProfile = new CandidateProfile();
                    newProfile.setUser(user);
                    return newProfile;
                });

        return CandidateProfileResponse.from(profile);
    }

    @Transactional
    public CandidateProfileResponse saveMyProfile(CandidateProfileRequest request) {
        User user = getAuthenticatedCandidate();

        CandidateProfile profile = profileRepository
                .findByUserId(user.getId())
                .orElseGet(() -> {
                    CandidateProfile newProfile = new CandidateProfile();
                    newProfile.setUser(user);
                    return newProfile;
                });

        profile.setPhone(request.phone());
        profile.setLocation(request.location());
        profile.setProfessionalSummary(request.professionalSummary());
        profile.setSkills(request.skills());
        profile.setEducation(request.education());
        profile.setExperience(request.experience());
        profile.setDesiredJobTitle(request.desiredJobTitle());

        CandidateProfile savedProfile = profileRepository.save(profile);

        return CandidateProfileResponse.from(savedProfile);
    }

    @Transactional(readOnly = true)
    public DownloadableCv downloadMyCv() throws IOException {
        User user = getAuthenticatedCandidate();

        CandidateProfile profile = profileRepository
                .findByUserId(user.getId())
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "No CV has been uploaded."));

        Path path = candidateCvService.getStoredCvPath(
                profile.getCvStoragePath());

        return new DownloadableCv(
                path,
                profile.getCvFileName(),
                profile.getCvContentType()
        );
    }

    public record DownloadableCv(
            Path path,
            String fileName,
            String contentType
    ) {}

    private User getAuthenticatedCandidate() {
        Authentication authentication = SecurityContextHolder
                .getContext()
                .getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication.getName() == null
                || "anonymousUser".equals(authentication.getName())) {
            throw new AccessDeniedException("Authentication is required.");
        }

        User user = userRepository.findByEmail(
                        authentication.getName().trim().toLowerCase())
                .orElseThrow(() ->
                        new IllegalStateException(
                                "Authenticated user was not found."));

        boolean isCandidate = user.getRoles().stream()
                .anyMatch(role -> "CANDIDATE".equalsIgnoreCase(role.getName()));

        if (!isCandidate) {
            throw new AccessDeniedException(
                    "Only candidates can access candidate profiles.");
        }

        return user;
    }

    @Transactional
    public CandidateProfileResponse uploadMyCv(MultipartFile file)
            throws IOException {

        User user = getAuthenticatedCandidate();

        CandidateProfile profile = profileRepository
                .findByUserId(user.getId())
                .orElseGet(() -> {
                    CandidateProfile newProfile = new CandidateProfile();
                    newProfile.setUser(user);
                    return newProfile;
                });

        CandidateCvService.StoredCv storedCv = candidateCvService.store(file);

        profile.setCvFileName(storedCv.originalFileName());
        profile.setCvStoragePath(storedCv.storagePath());
        profile.setCvContentType(storedCv.contentType());

        CandidateProfile savedProfile = profileRepository.save(profile);

        return CandidateProfileResponse.from(savedProfile);
    }

    @Transactional(readOnly = true)
    public String getMyCvStoragePath() {

        User user = getAuthenticatedCandidate();

        CandidateProfile profile = profileRepository
                .findByUserId(user.getId())
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Please upload your CV before analyzing."));

        if (profile.getCvStoragePath() == null
                || profile.getCvStoragePath().isBlank()) {
            throw new IllegalArgumentException(
                    "Please upload your CV before analyzing.");
        }

        return profile.getCvStoragePath();
    }


}
