package com.pamana.common;

import com.pamana.auth.Role;
import com.pamana.auth.User;
import com.pamana.auth.UserRepository;
import com.pamana.adaptive.AdaptiveTierResolver;
import com.pamana.progress.AnswerEventRepository;
import com.pamana.syllable.SyllableProgress;
import com.pamana.syllable.SyllableProgressRepository;
import com.pamana.vocabulary.VocabularyItem;
import com.pamana.vocabulary.VocabularyItemRepository;
import com.pamana.vocabulary.WordMastery;
import com.pamana.vocabulary.WordMasteryRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DifficultyResolverTest {

    @Mock private UserRepository userRepository;
    @Mock private SyllableProgressRepository syllableProgressRepository;
    @Mock private WordMasteryRepository wordMasteryRepository;
    @Mock private VocabularyItemRepository vocabularyItemRepository;
    @Mock private AnswerEventRepository answerEventRepository;
    @Mock private AdaptiveTierResolver adaptiveTierResolver;

    @InjectMocks private DifficultyResolver resolver;

    private User learnerWithPreference(DifficultyPreference pref) {
        User u = new User("Nene", "nene@example.com", "hash", Role.LEARNER);
        u.setPreferredDifficulty(pref);
        return u;
    }

    @Test
    void explicitQueryParamOverridesUserPreferenceAndAdaptiveHistory() {
        UUID userId = UUID.randomUUID();
        assertEquals(DifficultyTier.CHALLENGE, resolver.resolveForSyllable(userId, "challenge"));
        assertEquals(DifficultyTier.FOUNDATIONAL, resolver.resolveForVocabulary(userId, "self_body", "FOUNDATIONAL"));
    }

    @Test
    void userPreferenceOverridesAdaptiveHistoryWhenNotAuto() {
        UUID userId = UUID.randomUUID();
        when(userRepository.findById(userId)).thenReturn(Optional.of(learnerWithPreference(DifficultyPreference.FOUNDATIONAL)));

        assertEquals(DifficultyTier.FOUNDATIONAL, resolver.resolveForSyllable(userId, null));
    }

    @Test
    void newLearnerWithNoAttemptsDefaultsToStandard() {
        UUID userId = UUID.randomUUID();
        when(userRepository.findById(userId)).thenReturn(Optional.of(learnerWithPreference(DifficultyPreference.AUTO)));
        when(syllableProgressRepository.findByUserId(userId)).thenReturn(List.of());

        assertEquals(DifficultyTier.STANDARD, resolver.resolveForSyllable(userId, null));
    }

    @Test
    void syllableAdaptiveMapsLowMidHighAccuracyToTiers() {
        UUID userId = UUID.randomUUID();
        when(userRepository.findById(userId)).thenReturn(Optional.of(learnerWithPreference(DifficultyPreference.AUTO)));

        SyllableProgress low = new SyllableProgress(userId, "pagsama", 1);
        low.setAttempts(1);
        low.setAccuracy(BigDecimal.valueOf(50.0));
        when(syllableProgressRepository.findByUserId(userId)).thenReturn(List.of(low));
        assertEquals(DifficultyTier.FOUNDATIONAL, resolver.resolveForSyllable(userId, "AUTO"));

        SyllableProgress mid = new SyllableProgress(userId, "pagsama", 1);
        mid.setAttempts(1);
        mid.setAccuracy(BigDecimal.valueOf(75.0));
        when(syllableProgressRepository.findByUserId(userId)).thenReturn(List.of(mid));
        assertEquals(DifficultyTier.STANDARD, resolver.resolveForSyllable(userId, null));

        SyllableProgress high = new SyllableProgress(userId, "pagsama", 1);
        high.setAttempts(1);
        high.setAccuracy(BigDecimal.valueOf(90.0));
        when(syllableProgressRepository.findByUserId(userId)).thenReturn(List.of(high));
        assertEquals(DifficultyTier.CHALLENGE, resolver.resolveForSyllable(userId, null));
    }

    @Test
    void vocabularyAdaptiveUsesDomainAttemptHistory() {
        UUID userId = UUID.randomUUID();
        UUID itemId = UUID.randomUUID();
        VocabularyItem item = new VocabularyItem("mata", "self_body", "/audio/words/mata.mp3", "/images/mata.png", 1);
        item.setId(itemId);

        WordMastery wm = new WordMastery(userId, itemId);
        wm.setStatus("red");
        wm.setOverallAccuracy(BigDecimal.valueOf(33.33));

        when(userRepository.findById(userId)).thenReturn(Optional.of(learnerWithPreference(DifficultyPreference.AUTO)));
        when(vocabularyItemRepository.findByDomain("self_body")).thenReturn(List.of(item));
        when(wordMasteryRepository.findByUserId(userId)).thenReturn(List.of(wm));

        assertEquals(DifficultyTier.FOUNDATIONAL, resolver.resolveForVocabulary(userId, "self_body", null));
    }
}
