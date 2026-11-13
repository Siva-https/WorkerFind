package com.d.workerfind.security;

import com.d.workerfind.entity.User;
import com.d.workerfind.repository.UserRepository;
import com.d.workerfind.service.JwtService;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.stream.Collectors;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final UserRepository userRepository;

    public JwtAuthenticationFilter(
            JwtService jwtService,
            UserRepository userRepository) {
        this.jwtService = jwtService;
        this.userRepository = userRepository;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain)
            throws ServletException, IOException {

        String requestUri = request.getRequestURI();

        System.out.println("JWT DEBUG: Request = " + requestUri);

        String authorizationHeader =
                request.getHeader("Authorization");

        // Continue without a token. Spring Security protects restricted routes.
        if (authorizationHeader == null
                || !authorizationHeader.startsWith("Bearer ")) {


            filterChain.doFilter(request, response);
            return;
        }

        System.out.println("JWT DEBUG: Bearer token received");

        String token = authorizationHeader.substring(7).trim();

        if (token.isEmpty()) {
            System.out.println("JWT DEBUG: Bearer token is empty");
            rejectToken(response);
            return;
        }

        try {
            // Extract the email from the signed token.
            String email = jwtService.extractEmail(token);

            System.out.println(
                    "JWT DEBUG: Token subject = " + email);

            // Load the user and roles from PostgreSQL.
            User user = userRepository
                    .findWithRolesByEmail(email)
                    .orElse(null);

            System.out.println(
                    "JWT DEBUG: User found = " + (user != null));

            if (user == null) {
                System.out.println(
                        "JWT DEBUG: No database user matches token subject");
                rejectToken(response);
                return;
            }

            System.out.println(
                    "JWT DEBUG: Account status = "
                            + user.getAccountStatus());

            System.out.println(
                    "JWT DEBUG: Roles = "
                            + user.getRoles().stream()
                            .map(role -> role.getName())
                            .toList());

            // Check account status.
            if (!"ACTIVE".equals(user.getAccountStatus())) {
                System.out.println(
                        "JWT DEBUG: User account is not ACTIVE");
                rejectToken(response);
                return;
            }

            // Verify the token subject and expiration.
            if (!jwtService.isTokenValid(token, user.getEmail())) {
                System.out.println(
                        "JWT DEBUG: Token validation returned false");
                rejectToken(response);
                return;
            }

            // Convert database roles to Spring Security authorities.
            var authorities = user.getRoles().stream()
                    .map(role -> new SimpleGrantedAuthority(
                            "ROLE_" + role.getName()))
                    .collect(Collectors.toSet());

            var authentication =
                    new UsernamePasswordAuthenticationToken(
                            user.getEmail(),
                            null,
                            authorities
                    );

            authentication.setDetails(
                    new WebAuthenticationDetailsSource()
                            .buildDetails(request)
            );

            SecurityContextHolder.getContext()
                    .setAuthentication(authentication);

            System.out.println(
                    "JWT DEBUG: Authentication successful for "
                            + email);

        } catch (ExpiredJwtException exception) {

            System.err.println(
                    "JWT DEBUG: Token expired: "
                            + exception.getMessage());

            SecurityContextHolder.clearContext();
            rejectToken(response, "Your session time is over. Please log in again.");
            return;

        } catch (JwtException | IllegalArgumentException exception) {

            System.err.println(
                    "JWT DEBUG: Token validation failed: "
                            + exception.getClass().getSimpleName()
                            + " - " + exception.getMessage());

            SecurityContextHolder.clearContext();
            rejectToken(response);
            return;
        }

        filterChain.doFilter(request, response);
    }

    private void rejectToken(HttpServletResponse response)
            throws IOException {
        rejectToken(response, "Invalid or expired JWT token");
    }

    private void rejectToken(HttpServletResponse response, String message)
            throws IOException {

        SecurityContextHolder.clearContext();

        if (response.isCommitted()) {
            return;
        }

        response.setStatus(
                HttpServletResponse.SC_UNAUTHORIZED);

        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");

        response.getWriter().write(
                "{\"error\":\"" + message + "\"}"
        );

        System.out.println("JWT DEBUG: Request rejected with 401");
    }
}