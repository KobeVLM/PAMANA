package com.pamana.common;

import java.util.Optional;

public enum DifficultyPreference {
    AUTO,
    FOUNDATIONAL,
    STANDARD,
    CHALLENGE;

    public Optional<DifficultyTier> toTier() {
        return switch (this) {
            case FOUNDATIONAL -> Optional.of(DifficultyTier.FOUNDATIONAL);
            case STANDARD -> Optional.of(DifficultyTier.STANDARD);
            case CHALLENGE -> Optional.of(DifficultyTier.CHALLENGE);
            case AUTO -> Optional.empty();
        };
    }
}
