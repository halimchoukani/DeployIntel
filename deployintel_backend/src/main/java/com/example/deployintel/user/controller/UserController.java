package com.example.deployintel.user.controller;


import com.example.deployintel.auth.dto.UserResponse;
import com.example.deployintel.user.dto.AssignRoleRequest;
import com.example.deployintel.user.service.UserService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;
import org.springframework.security.core.Authentication;
import com.example.deployintel.auth.security.UserPrincipal;
import com.example.deployintel.user.dto.ChangePasswordRequest;
import com.example.deployintel.user.dto.UpdateProfileRequest;
import com.example.deployintel.user.entity.User;
import java.util.Map;
@RestController
@RequestMapping("/api/v1/users")
public class UserController {

    @Autowired
    private UserService userService;

    @PatchMapping("/{userId}/role")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UserResponse> assignRole(
            @PathVariable UUID userId,
            @Valid @RequestBody AssignRoleRequest request
    ) {
        return ResponseEntity.ok(
                userService.assignRole(
                        userId,
                        request.role()
                )
        );
    }

    @PatchMapping("/{userId}/deactivate")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UserResponse> deactivateUser(
            @PathVariable UUID userId
    ) {
        return ResponseEntity.ok(userService.deactivateUser(userId));
    }

    @PatchMapping("/{userId}/block")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UserResponse> blockUser(
            @PathVariable UUID userId
    ) {
        return ResponseEntity.ok(userService.blockUser(userId));
    }

    @PatchMapping("/{userId}/activate-user")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UserResponse> activateUser(
            @PathVariable UUID userId
    ) {
        return ResponseEntity.ok(userService.activateUser(userId));
    }

    @PutMapping("/profile")
    public ResponseEntity<UserResponse> updateProfile(
            Authentication authentication,
            @Valid @RequestBody UpdateProfileRequest request
    ) {
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        return ResponseEntity.ok(userService.updateProfile(principal.getId(), request));
    }

    @GetMapping("/me")
    public Map<String, Object> getMe(Authentication authentication) {
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        User user = userService.getUserEntity(principal.getId());
        return Map.ofEntries(
                Map.entry("id", user.getId()),
                Map.entry("email", user.getEmail()),
                Map.entry("role", user.getRole()),
                Map.entry("status", user.getStatus()),
                Map.entry("firstName", user.getFirstName() != null ? user.getFirstName() : ""),
                Map.entry("lastName", user.getLastName() != null ? user.getLastName() : ""),
                Map.entry("phone", user.getPhone() != null ? user.getPhone() : ""),
                Map.entry("avatarUrl", user.getAvatarUrl() != null ? user.getAvatarUrl() : ""),
                Map.entry("company", user.getCompany() != null ? user.getCompany() : ""),
                Map.entry("location", user.getLocation() != null ? user.getLocation() : ""),
                Map.entry("githubConnected", user.getGithubAccessToken() != null && !user.getGithubAccessToken().isBlank())
        );
    }

    @PutMapping("/me")
    public ResponseEntity<UserResponse> updateMe(
            Authentication authentication,
            @Valid @RequestBody UpdateProfileRequest request
    ) {
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        return ResponseEntity.ok(userService.updateProfile(principal.getId(), request));
    }

    @PutMapping("/me/password")
    public ResponseEntity<Map<String, String>> changePassword(
            Authentication authentication,
            @Valid @RequestBody ChangePasswordRequest request
    ) {
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        userService.changePassword(principal.getId(), request);
        return ResponseEntity.ok(Map.of("message", "Password updated successfully"));
    }
}
