package com.pamana.vocabulary;

import com.pamana.vocabulary.VocabularyController;
import com.pamana.vocabulary.VocabularyService;
import com.pamana.vocabulary.VocabularyItemRepository;
import com.pamana.vocabulary.dto.VocabularyProgressRequest;
import com.pamana.vocabulary.dto.VocabularyWordResponse;
import com.pamana.vocabulary.dto.WordMasteryResponse;
import com.pamana.vocabulary.dto.MatchOptionsResponse;
import com.pamana.common.dto.DialogueResponse;
import com.pamana.progress.ModuleLockService;


import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api")
public class VocabularyController {

    private static final Logger log = LoggerFactory.getLogger(VocabularyController.class);

    private final VocabularyService vocabularyService;
    private final VocabularyItemRepository vocabularyItemRepository;
    private final ModuleLockService moduleLockService;

    public VocabularyController(VocabularyService vocabularyService,
                                VocabularyItemRepository vocabularyItemRepository,
                                ModuleLockService moduleLockService) {
        this.vocabularyService = vocabularyService;
        this.vocabularyItemRepository = vocabularyItemRepository;
        this.moduleLockService = moduleLockService;
    }

    @GetMapping("/vocabulary/next")
    @PreAuthorize("hasRole('LEARNER')")
    public ResponseEntity<VocabularyWordResponse> getNextWord(
            @RequestParam(required = false) Integer moduleNumber,
            Principal principal) {
        UUID userId = UUID.fromString(principal.getName());
        log.info("REST API: Fetch next vocabulary word for user: {}, module: {}", userId, moduleNumber);

        int targetModule = (moduleNumber != null) ? moduleNumber : 2;
        if (!moduleLockService.isModuleUnlocked(userId, targetModule)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }

        VocabularyWordResponse response = vocabularyService.getNextWord(userId, moduleNumber);
        if (response == null) {
            // Returns HTTP 204 No Content to indicate that the active domain vocabulary is fully mastered
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.ok(response);
    }

    @GetMapping("/vocabulary/all")
    @PreAuthorize("hasAnyRole('LEARNER', 'PARENT')")
    public ResponseEntity<List<com.pamana.vocabulary.dto.VocabularyWordResponse>> getAllVocabulary() {
        List<com.pamana.vocabulary.VocabularyItem> items = vocabularyItemRepository.findAll();
        List<com.pamana.vocabulary.dto.VocabularyWordResponse> responses = items.stream()
                .map(item -> new com.pamana.vocabulary.dto.VocabularyWordResponse(
                        item.getId(),
                        item.getWord(),
                        item.getDomain(),
                        item.getAudioUrl(),
                        item.getImageUrl(),
                        item.getOrdinal()
                ))
                .collect(java.util.stream.Collectors.toList());
        return ResponseEntity.ok(responses);
    }

    @GetMapping("/vocabulary/match/{wordId}")
    @PreAuthorize("hasRole('LEARNER')")
    public ResponseEntity<MatchOptionsResponse> getMatchOptions(
            @PathVariable UUID wordId,
            @RequestParam String step,
            @RequestParam(required = false) String tier,
            Principal principal) {
        UUID userId = UUID.fromString(principal.getName());
        log.info("REST API: Fetch match options for word: {}, step: {}, tier: {}", wordId, step, tier);

        MatchOptionsResponse response = vocabularyService.getMatchOptions(wordId, step, userId, tier);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/vocabulary/gamitin/{wordId}")
    @PreAuthorize("hasRole('LEARNER')")
    public ResponseEntity<DialogueResponse> getGamitinDialogue(
            @PathVariable UUID wordId,
            @RequestParam(required = false) String tier,
            Principal principal) {
        UUID userId = UUID.fromString(principal.getName());
        log.info("REST API: Fetch Gamitin dialogue completion details for word: {}, tier: {}", wordId, tier);

        DialogueResponse response = vocabularyService.getGamitinDialogue(wordId, userId, tier);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/vocabulary/progress")
    @PreAuthorize("hasRole('LEARNER')")
    public ResponseEntity<WordMasteryResponse> recordProgress(
            @Valid @RequestBody VocabularyProgressRequest request,
            Principal principal) {
        UUID userId = UUID.fromString(principal.getName());
        log.info("REST API: Submit vocabulary progress for user: {}, wordId: {}, step: {}", userId, request.getWordId(), request.getStep());

        VocabularyItem item = vocabularyItemRepository.findById(request.getWordId())
                .orElse(null);
        if (item != null) {
            int targetModule = "family_home".equalsIgnoreCase(item.getDomain()) ? 3 : 2;
            if (!moduleLockService.isModuleUnlocked(userId, targetModule)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
        }

        WordMasteryResponse response = vocabularyService.recordStepAccuracy(
                userId,
                request.getWordId(),
                request.getStep(),
                request.isCorrect(),
                request.getRunId()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
}
