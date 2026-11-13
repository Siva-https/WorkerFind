
package com.d.workerfind.controller;

import com.d.workerfind.dto.CandidateProfileRequest;
import com.d.workerfind.dto.CandidateProfileResponse;
import com.d.workerfind.service.CandidateProfileService;

import jakarta.validation.Valid;

import org.springframework.core.io.Resource;
import org.springframework.core.io.FileSystemResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.bind.annotation.RequestPart;
import java.io.IOException;

@RestController
@RequestMapping("/api/candidate/profile")
public class CandidateProfileController {

    private final CandidateProfileService profileService;

    public CandidateProfileController(CandidateProfileService profileService) {
        this.profileService = profileService;
    }

    @GetMapping
    public ResponseEntity<CandidateProfileResponse> getMyProfile() {
        return ResponseEntity.ok(profileService.getMyProfile());
    }

    @PutMapping
    public ResponseEntity<CandidateProfileResponse> saveMyProfile(
            @Valid @RequestBody CandidateProfileRequest request) {

        return ResponseEntity.ok(
                profileService.saveMyProfile(request));
    }

    @GetMapping("/cv")
    public ResponseEntity<Resource> downloadMyCv() throws IOException {
        CandidateProfileService.DownloadableCv cv =
                profileService.downloadMyCv();

        Resource resource = new FileSystemResource(cv.path());

        String safeFileName = cv.fileName()
                .replaceAll("[\\r\\n\"\\\\]", "_");

        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"" + safeFileName + "\""
                )
                .body(resource);
    }

    @PostMapping(
            value = "/cv",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<CandidateProfileResponse> uploadMyCv(
            @RequestPart("file") MultipartFile file) throws IOException {

        return ResponseEntity.ok(
                profileService.uploadMyCv(file)
        );
    }

}
