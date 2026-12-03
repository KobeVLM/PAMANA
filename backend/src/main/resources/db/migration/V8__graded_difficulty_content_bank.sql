-- Add learner difficulty preference
ALTER TABLE users
    ADD COLUMN IF NOT EXISTS preferred_difficulty VARCHAR(20) NOT NULL DEFAULT 'AUTO';

-- Expand vocabulary_items into modular content bank with dialogue templates & tiered distractors
ALTER TABLE vocabulary_items
    ADD COLUMN IF NOT EXISTS difficulty_tier VARCHAR(20) NOT NULL DEFAULT 'STANDARD',
    ADD COLUMN IF NOT EXISTS challenge_distractors TEXT,
    ADD COLUMN IF NOT EXISTS dialogue_template TEXT;

-- Create syllable_items content bank for Module 1
CREATE TABLE IF NOT EXISTS syllable_items (
    id UUID PRIMARY KEY,
    sub_level VARCHAR(20) NOT NULL,
    set_id INTEGER NOT NULL,
    consonant VARCHAR(10),
    vowel VARCHAR(10),
    target_syllable VARCHAR(20) NOT NULL,
    word_context VARCHAR(50),
    audio_url TEXT NOT NULL,
    consonant_audio_url TEXT,
    vowel_audio_url TEXT,
    difficulty_tier VARCHAR(20) NOT NULL DEFAULT 'STANDARD',
    foundational_distractors VARCHAR(100) NOT NULL,
    standard_distractors VARCHAR(100) NOT NULL,
    challenge_distractors VARCHAR(100) NOT NULL,
    CONSTRAINT uq_syllable_sublevel_set UNIQUE (sub_level, set_id)
);
