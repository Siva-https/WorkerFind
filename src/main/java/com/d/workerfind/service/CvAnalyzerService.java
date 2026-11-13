
package com.d.workerfind.service;

import org.springframework.stereotype.Service;

import java.io.IOException;
import java.util.Set;

@Service
public class CvAnalyzerService {

    private final CandidateCvService candidateCvService;
    private final CvPdfTextExtractor cvPdfTextExtractor;
    private final CvSkillExtractor cvSkillExtractor;

    public CvAnalyzerService(
            CandidateCvService candidateCvService,
            CvPdfTextExtractor cvPdfTextExtractor,
            CvSkillExtractor cvSkillExtractor) {

        this.candidateCvService = candidateCvService;
        this.cvPdfTextExtractor = cvPdfTextExtractor;
        this.cvSkillExtractor = cvSkillExtractor;
    }

    public CvAnalysisResult analyzeCv(String storagePath) throws IOException {

        var cvPath = candidateCvService.getStoredCvPath(storagePath);

        String extractedText = cvPdfTextExtractor.extractText(cvPath);

        Set<String> detectedSkills =
                cvSkillExtractor.extractSkills(extractedText);

        return new CvAnalysisResult(
                extractedText,
                detectedSkills
        );
    }

    public record CvAnalysisResult(
            String extractedText,
            Set<String> detectedSkills
    ) {}
}
