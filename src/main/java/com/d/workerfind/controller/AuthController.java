
package com.d.workerfind.controller;

import com.d.workerfind.dto.LoginRequest;
import com.d.workerfind.dto.LoginResponse;
import com.d.workerfind.dto.RegisterRequest;
import com.d.workerfind.entity.User;
import com.d.workerfind.service.AuthService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public ResponseEntity<Map<String, Object>> register(
            @Valid @RequestBody RegisterRequest request) {

        User user = authService.register(request);

        Map<String, Object> response = Map.of(
                "message", "Registration successful",
                "id", user.getId(),
                "fullName", user.getFullName(),
                "email", user.getEmail(),
                "roles", user.getRoles().stream()
                        .map(role -> role.getName())
                        .toList()
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(
            @Valid @RequestBody LoginRequest request) {

        LoginResponse response = authService.login(request);

        return ResponseEntity.ok(response);
    }


}
