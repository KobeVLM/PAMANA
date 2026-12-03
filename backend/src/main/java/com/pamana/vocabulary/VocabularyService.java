package com.pamana.vocabulary;

import com.pamana.vocabulary.VocabularyService;
import com.pamana.vocabulary.VocabularyItemRepository;
import com.pamana.vocabulary.WordMasteryRepository;
import com.pamana.vocabulary.VocabularyItem;
import com.pamana.vocabulary.WordMastery;
import com.pamana.vocabulary.dto.VocabularyWordResponse;
import com.pamana.vocabulary.dto.WordMasteryResponse;
import com.pamana.vocabulary.dto.MatchOptionsResponse;
import com.pamana.adaptive.ContentBankItem;
import com.pamana.adaptive.ContentBankRepository;
import com.pamana.adaptive.TieredDistractors;
import com.pamana.progress.AnswerEventService;
import com.pamana.progress.ModuleProgress;
import com.pamana.common.BaseGameService;
import com.pamana.common.DifficultyResolver;
import com.pamana.common.DifficultyTier;
import com.pamana.common.dto.DialogueResponse;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class VocabularyService extends BaseGameService {

    private static final Logger log = LoggerFactory.getLogger(VocabularyService.class);

    private final VocabularyItemRepository vocabularyItemRepository;
    private final WordMasteryRepository wordMasteryRepository;
    private final DifficultyResolver difficultyResolver;
    private final AnswerEventService answerEventService;
    private final ContentBankRepository contentBankRepository;

    public VocabularyService(VocabularyItemRepository vocabularyItemRepository,
            WordMasteryRepository wordMasteryRepository,
            DifficultyResolver difficultyResolver,
            AnswerEventService answerEventService,
            ContentBankRepository contentBankRepository) {
        this.vocabularyItemRepository = vocabularyItemRepository;
        this.wordMasteryRepository = wordMasteryRepository;
        this.difficultyResolver = difficultyResolver;
        this.answerEventService = answerEventService;
        this.contentBankRepository = contentBankRepository;
    }

    @Transactional(readOnly = true)
    public String getActiveDomain(UUID userId) {
        // Evaluate active module via locks
        Optional<ModuleProgress> mod2 = moduleProgressRepository.findByUserIdAndModuleNumber(userId, 2);
        Optional<ModuleProgress> mod3 = moduleProgressRepository.findByUserIdAndModuleNumber(userId, 3);

        if (mod3.isPresent() && mod3.get().getIsUnlocked() && !mod3.get().getIsComplete()) {
            return "family_home";
        }
        // Default to self_body if Module 2 is active
        return "self_body";
    }

    @Transactional
    public VocabularyWordResponse getNextWord(UUID userId, Integer moduleNumber) {
        String activeDomain = resolveDomain(userId, moduleNumber);
        log.info("Fetching next unmastered word for user: {}, activeDomain: {}", userId, activeDomain);

        List<VocabularyItem> domainItems = vocabularyItemRepository.findByDomainOrderByOrdinalAsc(activeDomain);

        for (VocabularyItem item : domainItems) {
            Optional<WordMastery> masteryOpt = wordMasteryRepository.findByUserIdAndVocabItemId(userId, item.getId());
            if (masteryOpt.isEmpty() || !"green".equalsIgnoreCase(masteryOpt.get().getStatus())) {
                log.info("Found next unmastered word: '{}' (ordinal={})", item.getWord(), item.getOrdinal());
                return new VocabularyWordResponse(
                        item.getId(),
                        item.getWord(),
                        item.getDomain(),
                        item.getAudioUrl(),
                        item.getImageUrl(),
                        item.getOrdinal());
            }
        }

        log.info("All vocabulary words in domain '{}' are mastered for user: {}", activeDomain, userId);
        return null; // Return null to indicate domain completion
    }

    /**
     * Picks the domain to play. An explicit module number (from a module screen
     * or a retake) wins; otherwise fall back to the unlock-based active domain.
     */
    private String resolveDomain(UUID userId, Integer moduleNumber) {
        if (moduleNumber != null) {
            if (moduleNumber == 2) {
                return "self_body";
            }
            if (moduleNumber == 3) {
                return "family_home";
            }
        }
        return getActiveDomain(userId);
    }

    @Transactional(readOnly = true)
    public MatchOptionsResponse getMatchOptions(UUID wordId, String step) {
        return getMatchOptions(wordId, step, null, null);
    }

    @Transactional(readOnly = true)
    public MatchOptionsResponse getMatchOptions(UUID wordId, String step, UUID userId, String requestedTier) {
        log.info("Compiling match options for wordId: {}, step: {}, tier: {}", wordId, step, requestedTier);

        VocabularyItem target = vocabularyItemRepository.findById(wordId)
                .orElseThrow(() -> new IllegalArgumentException("Vocabulary item not found with ID: " + wordId));

        DifficultyTier tier = difficultyResolver.resolveForVocabulary(userId, target.getDomain(), requestedTier);

        List<VocabularyItem> sameDomainItems = vocabularyItemRepository.findByDomain(target.getDomain());
        List<VocabularyItem> distractors = selectTieredDistractors(
                target, sameDomainItems, tier, 3, hasExplicitTierPreference(userId, requestedTier));

        // Shuffle and take 3 distractors. The tier is part of the seed: options
        // stay stable while the tier does, but change when it changes.
        long seed = (long) wordId.hashCode() + (step != null ? step.hashCode() : 0) + tier.hashCode();
        Collections.shuffle(distractors, new Random(seed));
        List<VocabularyItem> selectedDistractors = distractors.subList(0, Math.min(3, distractors.size()));

        // Compile total choices (target + distractors)
        List<MatchOptionsResponse.OptionItem> options = new ArrayList<>();
        options.add(new MatchOptionsResponse.OptionItem(target.getId(), target.getWord(), target.getImageUrl()));
        for (VocabularyItem dist : selectedDistractors) {
            options.add(new MatchOptionsResponse.OptionItem(dist.getId(), dist.getWord(), dist.getImageUrl()));
        }

        // Shuffle choices for frontend OptionGrid
        Collections.shuffle(options, new Random(seed));

        MatchOptionsResponse response = new MatchOptionsResponse(
                target.getId(),
                target.getWord(),
                target.getImageUrl(),
                target.getAudioUrl(),
                options);
        response.setDifficultyTier(tier);
        return response;
    }

    @Transactional(readOnly = true)
    public DialogueResponse getGamitinDialogue(UUID wordId) {
        return getGamitinDialogue(wordId, null, null);
    }

    @Transactional(readOnly = true)
    public DialogueResponse getGamitinDialogue(UUID wordId, UUID userId, String requestedTier) {
        log.info("Compiling dialogue response for wordId: {}, tier: {}", wordId, requestedTier);

        VocabularyItem target = vocabularyItemRepository.findById(wordId)
                .orElseThrow(() -> new IllegalArgumentException("Vocabulary item not found with ID: " + wordId));

        DifficultyTier tier = difficultyResolver.resolveForVocabulary(userId, target.getDomain(), requestedTier);
        String template = target.getDialogueTemplate() != null ? target.getDialogueTemplate() : "Ito ay ____.";

        List<VocabularyItem> sameDomainItems = vocabularyItemRepository.findByDomain(target.getDomain());
        List<VocabularyItem> selectedDistractors = selectTieredDistractors(
                target, sameDomainItems, tier, 2, hasExplicitTierPreference(userId, requestedTier));
        long seed = (long) wordId.hashCode() + "gamitin".hashCode() + tier.hashCode();
        Collections.shuffle(selectedDistractors, new Random(seed));
        List<String> options = new ArrayList<>();
        options.add(target.getWord());
        for (VocabularyItem dist : selectedDistractors) {
            options.add(dist.getWord());
        }

        Collections.shuffle(options, new Random(seed));

        DialogueResponse response = new DialogueResponse(
                target.getId(),
                template,
                target.getWord(),
                options,
                target.getAudioUrl());
        response.setDifficultyTier(tier);
        return response;
    }

    private List<VocabularyItem> selectTieredDistractors(
            VocabularyItem target,
            List<VocabularyItem> sameDomainItems,
            DifficultyTier tier,
            int count,
            boolean explicitTier) {
        if (tier == DifficultyTier.CHALLENGE && explicitTier) {
            List<VocabularyItem> pool = sameDomainItems.stream()
                    .filter(item -> !item.getId().equals(target.getId()))
                    .collect(Collectors.toList());
            return selectDistractors(target, pool, tier, count);
        }
        return tieredDistractorItems(target, sameDomainItems, tier).stream()
                .limit(count)
                .collect(Collectors.toList());
    }

    private boolean hasExplicitTierPreference(UUID userId, String requestedTier) {
        return (requestedTier != null && !requestedTier.isBlank() && !"AUTO".equalsIgnoreCase(requestedTier.trim()))
                || difficultyResolver.hasUserPreferredTier(userId);
    }

    private List<VocabularyItem> selectDistractors(
            VocabularyItem target,
            List<VocabularyItem> pool,
            DifficultyTier tier,
            int count) {
        if (pool.isEmpty() || count <= 0) {
            return Collections.emptyList();
        }
        List<VocabularyItem> remaining = new ArrayList<>(pool);
        remaining.sort(Comparator.comparing(VocabularyItem::getOrdinal));
        List<VocabularyItem> chosen = new ArrayList<>();

        String targetWord = target.getWord().toLowerCase();
        char targetFirst = targetWord.charAt(0);
        char targetLast = targetWord.charAt(targetWord.length() - 1);

        if (tier == DifficultyTier.FOUNDATIONAL) {
            Iterator<VocabularyItem> it = remaining.iterator();
            while (it.hasNext() && chosen.size() < count) {
                VocabularyItem candidate = it.next();
                String w = candidate.getWord().toLowerCase();
                if (w.charAt(0) != targetFirst && w.length() != targetWord.length()) {
                    chosen.add(candidate);
                    it.remove();
                }
            }
        } else if (tier == DifficultyTier.CHALLENGE) {
            if (target.getChallengeDistractors() != null && !target.getChallengeDistractors().isBlank()) {
                Set<String> curated = Arrays.stream(target.getChallengeDistractors().split(","))
                        .map(s -> s.trim().toLowerCase())
                        .filter(s -> !s.isEmpty())
                        .collect(Collectors.toSet());
                Iterator<VocabularyItem> it = remaining.iterator();
                while (it.hasNext() && chosen.size() < count) {
                    VocabularyItem candidate = it.next();
                    if (curated.contains(candidate.getWord().toLowerCase())) {
                        chosen.add(candidate);
                        it.remove();
                    }
                }
            }
            Iterator<VocabularyItem> it = remaining.iterator();
            while (it.hasNext() && chosen.size() < count) {
                VocabularyItem candidate = it.next();
                String w = candidate.getWord().toLowerCase();
                if (w.charAt(0) == targetFirst || w.charAt(w.length() - 1) == targetLast) {
                    chosen.add(candidate);
                    it.remove();
                }
            }
        }

        for (VocabularyItem candidate : remaining) {
            if (chosen.size() >= count) {
                break;
            }
            chosen.add(candidate);
        }
        return chosen;
    }

    /**
     * Distractors for the learner's assigned tier, taken from the Content Bank.
     * A missing or stale pool falls back to the legacy same-domain options so a
     * partially migrated database still serves playable questions.
     */
    private List<VocabularyItem> tieredDistractorItems(VocabularyItem target,
            List<VocabularyItem> sameDomainItems, DifficultyTier tier) {
        List<VocabularyItem> legacy = sameDomainItems.stream()
                .filter(item -> !item.getId().equals(target.getId()))
                .sorted(Comparator.comparing(VocabularyItem::getOrdinal))
                .collect(Collectors.toList());

        Map<String, VocabularyItem> byWord = new HashMap<>();
        for (VocabularyItem item : legacy) {
            byWord.putIfAbsent(item.getWord().toLowerCase(Locale.ROOT), item);
        }

        Optional<ContentBankItem> pool = contentBankRepository.findByActivityAndItemKeyAndDifficultyTier(
                TieredDistractors.ACTIVITY_VOCABULARY,
                target.getWord().toLowerCase(Locale.ROOT),
                tier.name());

        if (pool.isEmpty()) {
            return legacy;
        }

        List<VocabularyItem> selected = new ArrayList<>();
        for (String label : pool.get().getDistractors().split(",")) {
            VocabularyItem item = byWord.get(label.trim());
            if (item == null) {
                log.warn("Stale Content Bank label '{}' for {} / {}; using legacy distractors",
                        label, target.getWord(), tier);
                return legacy;
            }
            selected.add(item);
        }
        return selected.isEmpty() ? legacy : selected;
    }

    @Transactional
    public WordMasteryResponse recordStepAccuracy(UUID userId, UUID wordId, String step, boolean isCorrect,
            UUID runId) {
        log.info("Recording step progress: userId={}, wordId={}, step={}, correct={}", userId, wordId, step, isCorrect);

        VocabularyItem item = vocabularyItemRepository.findById(wordId)
                .orElseThrow(() -> new IllegalArgumentException("Vocabulary item not found with ID: " + wordId));

        WordMastery mastery = wordMasteryRepository.findByUserIdAndVocabItemId(userId, wordId)
                .orElseGet(() -> {
                    WordMastery newMastery = new WordMastery(userId, wordId);
                    return wordMasteryRepository.save(newMastery);
                });

        double stepScore = isCorrect ? 100.0 : 0.0;

        if ("pakinggan".equalsIgnoreCase(step)) {
            mastery.setPakingganCompleted(true);
        } else if ("kilalanin".equalsIgnoreCase(step)) {
            mastery.setKilalaninAccuracy(BigDecimal.valueOf(stepScore).setScale(2, RoundingMode.HALF_UP));
        } else if ("basahin".equalsIgnoreCase(step)) {
            mastery.setBasahinAccuracy(BigDecimal.valueOf(stepScore).setScale(2, RoundingMode.HALF_UP));
        } else if ("gamitin".equalsIgnoreCase(step)) {
            mastery.setGamitinAccuracy(BigDecimal.valueOf(stepScore).setScale(2, RoundingMode.HALF_UP));
        }

        // Calculate rolling overall accuracy across the 3 matching/use steps
        double overall = (mastery.getKilalaninAccuracy().doubleValue() +
                mastery.getBasahinAccuracy().doubleValue() +
                mastery.getGamitinAccuracy().doubleValue()) / 3.0;
        mastery.setOverallAccuracy(BigDecimal.valueOf(overall).setScale(2, RoundingMode.HALF_UP));

        // Evaluate Status
        // Green: overall_accuracy >= 75%; Yellow: 50-74%; Red: <50%
        if (overall < 50.0) {
            mastery.setStatus("red");
        } else if (overall >= 75.0) {
            mastery.setStatus("green");
        } else {
            mastery.setStatus("yellow");
        }

        wordMasteryRepository.save(mastery);

        // The mastery row only keeps the latest result per step, so the attempt
        // history lives in answer_events. Granularity is one scored question,
        // i.e. a word's step, so retries are counted per question.
        int moduleNumber = "family_home".equalsIgnoreCase(item.getDomain()) ? 3 : 2;
        DifficultyTier tier = difficultyResolver.resolveForVocabulary(userId, item.getDomain(), null);
        answerEventService.record(
                userId,
                runId,
                AnswerEventService.ACTIVITY_MODULE,
                "vocabulary_word",
                wordId + ":" + step.toLowerCase(java.util.Locale.ROOT),
                step.toLowerCase(java.util.Locale.ROOT),
                moduleNumber,
                isCorrect,
                tier.name());

        // Check if the answered word's own domain is now fully complete (meaning
        // all words in it are green). Using the word's domain (instead of the
        // unlock-based active domain) keeps retakes of either module correct.
        evaluateDomainCompletion(userId, item.getDomain());

        return new WordMasteryResponse(
                wordId,
                mastery.getOverallAccuracy().doubleValue(),
                mastery.getStatus(),
                "green".equalsIgnoreCase(mastery.getStatus()));
    }

    private void evaluateDomainCompletion(UUID userId, String domain) {
        List<VocabularyItem> domainItems = vocabularyItemRepository.findByDomain(domain);

        boolean allGreen = true;
        double sumAccuracy = 0.0;

        for (VocabularyItem item : domainItems) {
            Optional<WordMastery> masteryOpt = wordMasteryRepository.findByUserIdAndVocabItemId(userId, item.getId());
            if (masteryOpt.isEmpty() || !"green".equalsIgnoreCase(masteryOpt.get().getStatus())) {
                allGreen = false;
                break;
            }
            sumAccuracy += masteryOpt.get().getOverallAccuracy().doubleValue();
        }

        if (allGreen && !domainItems.isEmpty()) {
            double averageAccuracy = sumAccuracy / domainItems.size();
            if ("self_body".equalsIgnoreCase(domain)) {
                log.info("All 10 Self & Body words are green! Unlocking Module 3. Avg accuracy: {}%", averageAccuracy);
                moduleLockService.evaluateAndUnlock(userId, 2, averageAccuracy);
            } else if ("family_home".equalsIgnoreCase(domain)) {
                log.info("All Family & Home words are green! Unlocking Module 4. Avg accuracy: {}%",
                        averageAccuracy);
                moduleLockService.evaluateAndUnlock(userId, 3, averageAccuracy);
            }
        }
    }
}
