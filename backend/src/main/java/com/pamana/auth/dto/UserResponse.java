package com.pamana.auth.dto;

import com.pamana.auth.Role;
import com.pamana.auth.dto.UserResponse;
import com.pamana.common.DifficultyPreference;

import java.time.LocalDateTime;
import java.util.UUID;

public class UserResponse {

    private UUID id;
    private String name;
    private String email;
    private Role role;
    private LocalDateTime createdAt;
    private DifficultyPreference preferredDifficulty;

    public UserResponse() {
    }

    public UserResponse(UUID id, String name, String email, Role role, LocalDateTime createdAt) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.role = role;
        this.createdAt = createdAt;
        this.preferredDifficulty = DifficultyPreference.AUTO;
    }

    public UserResponse(UUID id, String name, String email, Role role, LocalDateTime createdAt, DifficultyPreference preferredDifficulty) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.role = role;
        this.createdAt = createdAt;
        this.preferredDifficulty = preferredDifficulty != null ? preferredDifficulty : DifficultyPreference.AUTO;
    }

    // Getters and Setters
    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public Role getRole() {
        return role;
    }

    public void setRole(Role role) {
        this.role = role;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public DifficultyPreference getPreferredDifficulty() {
        return preferredDifficulty;
    }

    public void setPreferredDifficulty(DifficultyPreference preferredDifficulty) {
        this.preferredDifficulty = preferredDifficulty;
    }
}
