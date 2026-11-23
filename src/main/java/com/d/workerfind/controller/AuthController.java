package com.d.workerfind.controller;

import com.d.workerfind.dto.LoginRequest;
import com.d.workerfind.dto.LoginResponse;
import com.d.workerfind.dto.RegisterRequest;
import com.d.workerfind.entity.User;
import com.d.workerfind.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(
            @Valid @RequestBody RegisterRequest request) {

        User created = authService.register(request);

        return ResponseEntity.status(HttpStatus.CREATED).body(
                Map.of(
                        "id", created.getId(),
                        "fullName", created.getFullName(),
                        "email", created.getEmail(),
                        "accountStatus", created.getAccountStatus()
                )
        );
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(
            @Valid @RequestBody LoginRequest request) {

        LoginResponse response = authService.login(request);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgotPassword(
            @RequestBody Map<String, String> payload) {

        authService.resetPassword(
                payload.get("email"),
                payload.get("newPassword")
        );

        return ResponseEntity.ok(
                Map.of("message", "Password has been reset successfully. Please sign in.")
        );
    }
}