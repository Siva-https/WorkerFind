
package com.d.workerfind.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardOpenOption;
import java.util.UUID;

@Service
public class CandidateCvService {

    private final Path uploadDirectory;
    private final long maxSize;

    public CandidateCvService(
            @Value("${workerfind.cv.upload-dir}") String uploadDir,
            @Value("${workerfind.cv.max-size}") long maxSize) {

        this.uploadDirectory = Paths.get(uploadDir)
                .toAbsolutePath()
                .normalize();
        this.maxSize = maxSize;
    }

    public StoredCv store(MultipartFile file) throws IOException {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException(
                    "Please select a PDF file.");
        }

        if (file.getSize() > maxSize) {
            throw new IllegalArgumentException(
                    "CV file must not exceed 5 MB.");
        }

        String originalName = file.getOriginalFilename();

        if (originalName == null
                || !originalName.toLowerCase()
                .endsWith(".pdf")) {
            throw new IllegalArgumentException(
                    "Only PDF files are allowed.");
        }

        if (!"application/pdf".equalsIgnoreCase(
                file.getContentType())) {
            throw new IllegalArgumentException(
                    "The uploaded file must have PDF content type.");
        }

        // Verify the PDF signature.
        byte[] signature = new byte[5];

        try (InputStream input = file.getInputStream()) {
            int bytesRead = input.read(signature);

            if (bytesRead != 5
                    || signature[0] != '%'
                    || signature[1] != 'P'
                    || signature[2] != 'D'
                    || signature[3] != 'F'
                    || signature[4] != '-') {
                throw new IllegalArgumentException(
                        "The file does not have a valid PDF signature.");
            }
        }

        Files.createDirectories(uploadDirectory);

        String storedName = UUID.randomUUID() + ".pdf";
        Path destination = uploadDirectory
                .resolve(storedName)
                .normalize();

        if (!destination.startsWith(uploadDirectory)) {
            throw new IllegalArgumentException(
                    "Invalid file path.");
        }

        try (InputStream input = file.getInputStream()) {
            Files.copy(input, destination);
        } catch (IOException exception) {
            Files.deleteIfExists(destination);
            throw exception;
        }

        return new StoredCv(
                originalName,
                destination.toString(),
                "application/pdf"
        );
    }

    public Path getStoredCvPath(String storagePath) throws IOException {
        if (storagePath == null || storagePath.isBlank()) {
            throw new IllegalArgumentException("No CV has been uploaded.");
        }

        Path requestedPath = Paths.get(storagePath)
                .toAbsolutePath()
                .normalize();

        if (!requestedPath.startsWith(uploadDirectory)
                || !Files.isRegularFile(requestedPath)
                || !Files.isReadable(requestedPath)) {
            throw new IllegalArgumentException(
                    "The stored CV file could not be found.");
        }

        return requestedPath;
    }

    public record StoredCv(
            String originalFileName,
            String storagePath,
            String contentType
    ) {}
}
