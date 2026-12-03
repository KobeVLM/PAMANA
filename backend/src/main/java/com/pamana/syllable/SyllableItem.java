package com.pamana.syllable;

import com.pamana.common.DifficultyTier;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.util.UUID;

@Entity
@Table(name = "syllable_items", uniqueConstraints = {
        @UniqueConstraint(name = "uq_syllable_sublevel_set", columnNames = {"sub_level", "set_id"})
})
public class SyllableItem {

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private UUID id;

    @NotBlank
    @Column(name = "sub_level", nullable = false, length = 20)
    private String subLevel;

    @NotNull
    @Column(name = "set_id", nullable = false)
    private Integer setId;

    @Column(length = 10)
    private String consonant;

    @Column(length = 10)
    private String vowel;

    @NotBlank
    @Column(name = "target_syllable", nullable = false, length = 20)
    private String targetSyllable;

    @Column(name = "word_context", length = 50)
    private String wordContext;

    @NotBlank
    @Column(name = "audio_url", nullable = false, columnDefinition = "TEXT")
    private String audioUrl;

    @Column(name = "consonant_audio_url", columnDefinition = "TEXT")
    private String consonantAudioUrl;

    @Column(name = "vowel_audio_url", columnDefinition = "TEXT")
    private String vowelAudioUrl;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(name = "difficulty_tier", nullable = false, length = 20)
    private DifficultyTier difficultyTier = DifficultyTier.STANDARD;

    @NotBlank
    @Column(name = "foundational_distractors", nullable = false, length = 100)
    private String foundationalDistractors;

    @NotBlank
    @Column(name = "standard_distractors", nullable = false, length = 100)
    private String standardDistractors;

    @NotBlank
    @Column(name = "challenge_distractors", nullable = false, length = 100)
    private String challengeDistractors;

    public SyllableItem() {}

    public SyllableItem(
            String subLevel,
            Integer setId,
            String consonant,
            String vowel,
            String targetSyllable,
            String wordContext,
            String audioUrl,
            String consonantAudioUrl,
            String vowelAudioUrl,
            DifficultyTier difficultyTier,
            String foundationalDistractors,
            String standardDistractors,
            String challengeDistractors) {
        this.subLevel = subLevel;
        this.setId = setId;
        this.consonant = consonant;
        this.vowel = vowel;
        this.targetSyllable = targetSyllable;
        this.wordContext = wordContext;
        this.audioUrl = audioUrl;
        this.consonantAudioUrl = consonantAudioUrl;
        this.vowelAudioUrl = vowelAudioUrl;
        this.difficultyTier = difficultyTier;
        this.foundationalDistractors = foundationalDistractors;
        this.standardDistractors = standardDistractors;
        this.challengeDistractors = challengeDistractors;
    }

    public UUID getId() { return id; }
    public String getSubLevel() { return subLevel; }
    public Integer getSetId() { return setId; }
    public String getConsonant() { return consonant; }
    public String getVowel() { return vowel; }
    public String getTargetSyllable() { return targetSyllable; }
    public String getWordContext() { return wordContext; }
    public String getAudioUrl() { return audioUrl; }
    public String getConsonantAudioUrl() { return consonantAudioUrl; }
    public String getVowelAudioUrl() { return vowelAudioUrl; }
    public DifficultyTier getDifficultyTier() { return difficultyTier; }
    public String getFoundationalDistractors() { return foundationalDistractors; }
    public String getStandardDistractors() { return standardDistractors; }
    public String getChallengeDistractors() { return challengeDistractors; }

    public String getDistractorsForTier(DifficultyTier tier) {
        return switch (tier) {
            case FOUNDATIONAL -> foundationalDistractors;
            case STANDARD -> standardDistractors;
            case CHALLENGE -> challengeDistractors;
        };
    }
}
