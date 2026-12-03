package com.pamana.common;

import com.pamana.auth.User;
import com.pamana.auth.UserRepository;
import com.pamana.adaptive.AdaptiveTier;
import com.pamana.adaptive.AdaptiveTierResolver;
import com.pamana.progress.AnswerEvent;
import com.pamana.progress.AnswerEventRepository;
import com.pamana.syllable.SyllableProgress;
import com.pamana.syllable.SyllableProgressRepository;
import com.pamana.vocabulary.VocabularyItem;
import com.pamana.vocabulary.VocabularyItemRepository;
import com.pamana.vocabulary.WordMastery;
import com.pamana.vocabulary.WordMasteryRepository;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Component
public class DifficultyResolver {

    private final UserRepository userRepository;
    private final SyllableProgressRepository syllableProgressRepository;
    private final WordMasteryRepository wordMasteryRepository;
    private final VocabularyItemRepository vocabularyItemRepository;
    private final AnswerEventRepository answerEventRepository;
    private final AdaptiveTierResolver adaptiveTierResolver;

    public DifficultyResolver(
            UserRepository userRepository,
            SyllableProgressRepository syllableProgressRepository,
            WordMasteryRepository wordMasteryRepository,
            VocabularyItemRepository vocabularyItemRepository,
            AnswerEventRepository answerEventRepository,
            AdaptiveTierResolver adaptiveTierResolver) {
        this.userRepository = userRepository;
        this.syllableProgressRepository = syllableProgressRepository;
        this.wordMasteryRepository = wordMasteryRepository;
        this.vocabularyItemRepository = vocabularyItemRepository;
        this.answerEventRepository = answerEventRepository;
        this.adaptiveTierResolver = adaptiveTierResolver;
    }

    public DifficultyTier resolveForSyllable(UUID userId, String requestedTier) {
        Optional<DifficultyTier> explicit = parseExplicitTier(requestedTier);
        if (explicit.isPresent()) {
            return explicit.get();
        }

        Optional<DifficultyTier> preferred = resolveUserPreference(userId);
        if (preferred.isPresent()) {
            return preferred.get();
        }

        Optional<DifficultyTier> adaptive = resolveAdaptiveTier(
                userId, AdaptiveTierResolver.ITEM_TYPE_SYLLABLE, null);
        if (adaptive.isPresent()) {
            return adaptive.get();
        }

        List<SyllableProgress> records = syllableProgressRepository.findByUserId(userId);
        List<Double> accuracies = records.stream()
                .filter(r -> r.getAccuracy() != null && r.getAttempts() != null && r.getAttempts() > 0)
                .map(r -> r.getAccuracy().doubleValue())
                .toList();

        return tierFromAccuracies(accuracies);
    }

    public DifficultyTier resolveForVocabulary(UUID userId, String domain, String requestedTier) {
        Optional<DifficultyTier> explicit = parseExplicitTier(requestedTier);
        if (explicit.isPresent()) {
            return explicit.get();
        }

        Optional<DifficultyTier> preferred = resolveUserPreference(userId);
        if (preferred.isPresent()) {
            return preferred.get();
        }

        Optional<DifficultyTier> adaptive = resolveAdaptiveTier(
                userId, AdaptiveTierResolver.ITEM_TYPE_VOCABULARY, "pakinggan");
        if (adaptive.isPresent()) {
            return adaptive.get();
        }

        Set<UUID> domainItemIds = vocabularyItemRepository.findByDomain(domain).stream()
                .map(VocabularyItem::getId)
                .collect(Collectors.toSet());

        List<WordMastery> masteries = wordMasteryRepository.findByUserId(userId);
        List<Double> accuracies = masteries.stream()
                .filter(m -> domainItemIds.contains(m.getVocabItemId()))
                .filter(m -> !"grey".equalsIgnoreCase(m.getStatus()) && m.getOverallAccuracy() != null)
                .map(m -> m.getOverallAccuracy().doubleValue())
                .toList();

        return tierFromAccuracies(accuracies);
    }

    private Optional<DifficultyTier> resolveUserPreference(UUID userId) {
        if (userId == null) {
            return Optional.empty();
        }
        return userRepository.findById(userId)
                .map(User::getPreferredDifficulty)
                .flatMap(DifficultyPreference::toTier);
    }

    public boolean hasUserPreferredTier(UUID userId) {
        return resolveUserPreference(userId).isPresent();
    }

    private Optional<DifficultyTier> resolveAdaptiveTier(UUID userId, String itemType, String excludedStep) {
        if (userId == null) {
            return Optional.empty();
        }
        List<AnswerEvent> recent = answerEventRepository.findTop10ByUserIdAndItemTypeOrderByAnsweredAtDesc(
                userId, itemType);
        long scored = recent.stream()
                .filter(event -> event.getCorrect() != null)
                .filter(event -> excludedStep == null || !excludedStep.equalsIgnoreCase(event.getStep()))
                .count();
        if (scored < 3) {
            return Optional.empty();
        }
        AdaptiveTier tier = adaptiveTierResolver.resolve(userId, itemType, excludedStep);
        return Optional.of(DifficultyTier.valueOf(tier.value()));
    }

    private Optional<DifficultyTier> parseExplicitTier(String requestedTier) {
        if (requestedTier == null || requestedTier.isBlank() || "AUTO".equalsIgnoreCase(requestedTier.trim())) {
            return Optional.empty();
        }
        try {
            return Optional.of(DifficultyTier.valueOf(requestedTier.trim().toUpperCase()));
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException("Invalid difficulty tier: " + requestedTier);
        }
    }

    private DifficultyTier tierFromAccuracies(List<Double> accuracies) {
        if (accuracies.isEmpty()) {
            return DifficultyTier.STANDARD;
        }
        double avg = accuracies.stream().mapToDouble(Double::doubleValue).average().orElse(70.0);
        if (avg < 60.0) {
            return DifficultyTier.FOUNDATIONAL;
        }
        if (avg < 85.0) {
            return DifficultyTier.STANDARD;
        }
        return DifficultyTier.CHALLENGE;
    }
}
