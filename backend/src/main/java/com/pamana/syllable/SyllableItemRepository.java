package com.pamana.syllable;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface SyllableItemRepository extends JpaRepository<SyllableItem, UUID> {
    Optional<SyllableItem> findBySubLevelAndSetId(String subLevel, Integer setId);
}
