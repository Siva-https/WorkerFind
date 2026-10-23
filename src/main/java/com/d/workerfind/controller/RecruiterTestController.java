package com.d.workerfind.controller;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
public class RecruiterTestController {

    @GetMapping("/api/recruiter/test")
    public Map<String, String> recruiterTest(
            Authentication authentication) {

        System.out.println(
                "CONTROLLER DEBUG: Reached recruiter test endpoint");

        System.out.println(
                "CONTROLLER DEBUG: User = "
                        + authentication.getName());

        System.out.println(
                "CONTROLLER DEBUG: Authorities = "
                        + authentication.getAuthorities());

        return Map.of(
                "message", "Recruiter access granted!",
                "user", authentication.getName()
        );
    }
}