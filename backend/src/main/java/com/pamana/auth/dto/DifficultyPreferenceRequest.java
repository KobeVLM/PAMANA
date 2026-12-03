package com.pamana.auth.dto;

import com.pamana.common.DifficultyPreference;
import jakarta.validation.constraints.NotNull;

public class DifficultyPreferenceRequest {
    @NotNull
    private DifficultyPreference preferredDifficulty;

    public DifficultyPreferenceRequest() {}

    public DifficultyPreferenceRequest(DifficultyPreference preferredDifficulty) {
        this.preferredDifficulty = preferredDifficulty;
    }

    public DifficultyPreference getPreferredDifficulty() {
        return preferredDifficulty;
    }

    public void setPreferredDifficulty(DifficultyPreference preferredDifficulty) {
        this.preferredDifficulty = preferredDifficulty;
    }
}
