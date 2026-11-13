
package com.d.workerfind.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;

@Service
public class OfferLetterService {

    private final Path uploadDirectory;
    private final long maxSize;

    public OfferLetterService(
            @Value("${workerfind.offer.upload-dir}") String uploadDir,
            @Value("${workerfind.offer.max-size}") long maxSize) {

        this.uploadDirectory = Paths.get(uploadDir)
                .toAbsolutePath()
                .normalize();

        this.maxSize = maxSize;
    }

    public StoredOffer store(MultipartFile file) throws IOException {

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException(
                    "Please select an offer letter PDF.");
        }

        if (file.getSize() > maxSize) {
            throw new IllegalArgumentException(
                    "Offer letter must not exceed 5 MB.");
        }

        String originalName = file.getOriginalFilename();

        if (originalName == null
                || !originalName.toLowerCase().endsWith(".pdf")) {
            throw new IllegalArgumentException(
                    "Only PDF files are allowed.");
        }

        if (!"application/pdf".equalsIgnoreCase(
                file.getContentType())) {
            throw new IllegalArgumentException(
                    "The uploaded file must have PDF content type.");
        }

        // Verify PDF signature.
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
            throw new IllegalArgumentException("Invalid file path.");
        }

        try (InputStream input = file.getInputStream()) {
            Files.copy(input, destination);
        } catch (IOException exception) {
            Files.deleteIfExists(destination);
            throw exception;
        }

        return new StoredOffer(
                originalName,
                destination.toString(),
                "application/pdf"
        );
    }

    public Path getStoredOfferPath(String storagePath)
            throws IOException {

        if (storagePath == null || storagePath.isBlank()) {
            throw new IllegalArgumentException(
                    "No offer letter has been uploaded.");
        }

        Path requestedPath = Paths.get(storagePath)
                .toAbsolutePath()
                .normalize();

        if (!requestedPath.startsWith(uploadDirectory)
                || !Files.isRegularFile(requestedPath)
                || !Files.isReadable(requestedPath)) {
            throw new IllegalArgumentException(
                    "The stored offer letter could not be found.");
        }

        return requestedPath;
    }

    public record StoredOffer(
            String originalFileName,
            String storagePath,
            String contentType
    ) {}
    public void deleteStoredOffer(String storagePath) throws IOException {

        if (storagePath == null || storagePath.isBlank()) {
            return;
        }

        Path requestedPath = Paths.get(storagePath)
                .toAbsolutePath()
                .normalize();

        if (!requestedPath.startsWith(uploadDirectory)) {
            throw new IllegalArgumentException(
                    "Invalid offer file path.");
        }

        Files.deleteIfExists(requestedPath);
    }
}
