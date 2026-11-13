
package com.d.workerfind.controller;

import com.d.workerfind.service.CandidateProfileService;
import com.d.workerfind.service.CvAnalyzerService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;

@RestController
@RequestMapping("/api/candidate/cv-analyzer")
public class CvAnalyzerController {

    private final CandidateProfileService candidateProfileService;
    private final CvAnalyzerService cvAnalyzerService;

    public CvAnalyzerController(
            CandidateProfileService candidateProfileService,
            CvAnalyzerService cvAnalyzerService) {

        this.candidateProfileService = candidateProfileService;
        this.cvAnalyzerService = cvAnalyzerService;
    }

    @GetMapping("/analyze")
    public ResponseEntity<CvAnalyzerService.CvAnalysisResult> analyzeMyCv()
            throws IOException {

        String storagePath =
                candidateProfileService.getMyCvStoragePath();

        CvAnalyzerService.CvAnalysisResult result =
                cvAnalyzerService.analyzeCv(storagePath);

        return ResponseEntity.ok(result);
    }
}
