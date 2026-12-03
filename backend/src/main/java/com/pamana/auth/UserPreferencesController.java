package com.pamana.auth;

import com.pamana.auth.dto.DifficultyPreferenceRequest;
import com.pamana.auth.dto.UserResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.security.Principal;
import java.util.UUID;

@RestController
@RequestMapping("/api/preferences")
public class UserPreferencesController {

    private final UserRepository userRepository;

    public UserPreferencesController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @PutMapping("/difficulty")
    @PreAuthorize("hasRole('LEARNER')")
    public ResponseEntity<UserResponse> updateDifficulty(
            @Valid @RequestBody DifficultyPreferenceRequest request,
            Principal principal) {
        UUID userId = UUID.fromString(principal.getName());
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        user.setPreferredDifficulty(request.getPreferredDifficulty());
        User saved = userRepository.save(user);
        return ResponseEntity.ok(new UserResponse(
                saved.getId(),
                saved.getName(),
                saved.getEmail(),
                saved.getRole(),
                saved.getCreatedAt(),
                saved.getPreferredDifficulty()
        ));
    }
}
