package com.d.workerfind.service;

import com.d.workerfind.dto.LoginRequest;
import com.d.workerfind.dto.LoginResponse;
import com.d.workerfind.dto.RegisterRequest;
import com.d.workerfind.entity.Role;
import com.d.workerfind.entity.User;
import com.d.workerfind.repository.RoleRepository;
import com.d.workerfind.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;
import java.util.NoSuchElementException;
import java.util.Set;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public User register(RegisterRequest request) {
        String email = request.getEmail()
                .trim()
                .toLowerCase(Locale.ROOT);

        if (userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException("Email is already registered");
        }

        String requestedRole = request.getRole() == null
                ? "CANDIDATE"
                : request.getRole().trim().toUpperCase(Locale.ROOT);

        if (!"CANDIDATE".equals(requestedRole)
                && !"RECRUITER".equals(requestedRole)) {
            throw new IllegalArgumentException(
                    "Invalid role. Allowed roles: CANDIDATE, RECRUITER");
        }

        Role role = roleRepository.findByName(requestedRole)
                .orElseThrow(() -> new IllegalStateException(
                        "Required role not found in database: " + requestedRole));

        User user = new User();
        user.setFullName(request.getFullName().trim());
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setAccountStatus("ACTIVE");
        user.setRoles(Set.of(role));

        return userRepository.save(user);
    }

    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        String email = request.getEmail()
                .trim()
                .toLowerCase(Locale.ROOT);

        User user = userRepository.findWithRolesByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Invalid email or password"));

        if (!passwordEncoder.matches(
                request.getPassword(), user.getPasswordHash())) {
            throw new IllegalArgumentException(
                    "Invalid email or password");
        }

        if (!"ACTIVE".equals(user.getAccountStatus())) {
            throw new IllegalArgumentException(
                    "This account is not active");
        }

        String primaryRole = user.getRoles().stream()
                .map(Role::getName)
                .filter(name -> "RECRUITER".equalsIgnoreCase(name))
                .findFirst()
                .orElse("CANDIDATE");

        String token = jwtService.generateToken(user.getEmail());

        return new LoginResponse(
                token,
                "Bearer",
                3600,
                user.getEmail(),
                primaryRole
        );
    }

    @Transactional
    public void resetPassword(String email, String newPassword) {
        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException("Email address is required");
        }

        if (newPassword == null
                || newPassword.length() < 8
                || newPassword.length() > 72) {
            throw new IllegalArgumentException(
                    "New password must be between 8 and 72 characters");
        }

        String normalizedEmail = email.trim().toLowerCase(Locale.ROOT);

        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new NoSuchElementException(
                        "No account found with that email address"));

        if (!"ACTIVE".equals(user.getAccountStatus())) {
            throw new IllegalStateException("This account is not active");
        }

        user.setPasswordHash(passwordEncoder.encode(newPassword));
        userRepository.save(user);
    }
}