### Module 1 Pakinggan at Kilalanin (Syllable Recognition)

#### Progress and resume rules

Each of the four sub-levels has five sets. Sub-level progress is the percentage of distinct sets answered correctly at least once; retries do not erase solved progress. The learner resumes at the first unsolved set in the earliest incomplete sub-level. Accuracy is separate from progress and does not determine the active sub-level. Module 1 is complete, and Module 2 may unlock, only after all 20 sets have been solved at least once and overall accuracy is at least 80%.

#### 1.1 Pagsama (Phoneme Blending)

##### Use Case Diagram

![](../../assets/images/srs_11_pagsama_phoneme_blending_use_case_diagram.png)

##### Use Case Description

| **Field**        | **Details**                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Use Case ID      | UC-1.1                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Transaction Name | Pagsama - Phoneme Blending                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Actor(s)         | Grade 2 Learner                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Description      | System plays an isolated consonant sound then isolated vowel sound. Learner selects the correct resulting syllable blend from 4 written options. Targets MATATAG Q1 competency: distinguishing that B + A = BA, not BE or BI.                                                                                                                                                                                                                      |
| Precondition     | Learner logged in. Module 1 unlocked (is_unlocked = TRUE). Pagsama sub-level active.                                                                                                                                                                                                                                                                                                                                                               |
| Normal Flow      | 1\. Lola NPC: "Pakinggan at Pagsamahin!" <br>2\. System plays consonant sound (e.g., /B/). <br>3\. System plays vowel sound (e.g., /A/). <br>4\. 4 syllable tile options displayed (BA, BE, BI, BO). <br>5\. Learner selects tile. <br>6\. Correct: green highlight + confirmation audio "B at A ay BA!" + accuracy recorded. <br>7\. Incorrect: red flash + hint audio + unlimited retry. 8. 3 correct of 4 items → next consonant group unlocks. |
| Alternative Flow | A1. Audio fails → retry button + text label shown. A2. Repeated incorrect → hint replays each time; no penalty.                                                                                                                                                                                                                                                                                                                                    |
| Postcondition    | Accuracy is recorded in syllable_progress (sub_level = 'pagsama'). Pagsama is complete when all five sets have been solved at least once; accuracy remains a separate measure.                                                                                                                                                                                                                                                                      |

##### Activity Diagram

![](../../assets/images/srs_11_pagsama_phoneme_blending_activity_diagram.png)

##### Wireframe

![](../../assets/images/srs_11_pagsama_phoneme_blending_wireframe.png)

#### 1.2 Pakinggan (Syllable Recognition)

##### Use Case Diagram

![](../../assets/images/srs_12_pakinggan_syllable_recognition_use_case_diagram.png)

##### Use Case Description

| **Field**        | **Details**                                                                                                                                                                                                                                                                                                                                  |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Use Case ID      | UC-1.2                                                                                                                                                                                                                                                                                                                                       |
| Transaction Name | Pakinggan - Syllable Recognition                                                                                                                                                                                                                                                                                                             |
| Actor(s)         | Grade 2 Learner                                                                                                                                                                                                                                                                                                                              |
| Description      | System plays a complete syllable. Learner selects the matching written syllable from 4 options. Develops receptive phonological awareness aligned with MATATAG Q1 phonics competency.                                                                                                                                                        |
| Precondition     | All five Pagsama sets have been solved at least once. Pakinggan sub-level is active.                                                                                                                                                                                                                                                          |
| Normal Flow      | 1\. Lola NPC: "Pakinggan!" <br>2\. System plays complete syllable (e.g., "BA"). <br>3\. 4 written syllable options displayed. <br>4\. Learner selects matching syllable. <br>5\. Correct: green highlight + confirmation + accuracy recorded. <br>6\. Incorrect: hint replays + unlimited retry. <br>7\. 3 of 4 correct → next syllable set. |
| Alternative Flow | A1. Audio fails → retry button shown. <br>A2. Repeated incorrect → hint replays each time; no penalty.                                                                                                                                                                                                                                       |
| Postcondition    | Accuracy is recorded in syllable_progress (sub_level = 'pakinggan'). Pakinggan is complete when all five sets have been solved at least once; accuracy remains a separate measure.                                                                                                                                                            |

##### Activity Diagram

![](../../assets/images/srs_12_pakinggan_syllable_recognition_activity_diagram.png)

##### Wireframe

![](../../assets/images/srs_12_pakinggan_syllable_recognition_wireframe.png)

#### 1.3 Kilalanin (Syllable in Word Identification)

##### Use Case Diagram

![](../../assets/images/srs_13_kilalanin_syllable_in_word_identification_use_case_diagram.png)

##### Use Case Description

| **Field**        | **Details**                                                                                                                                                                                                                                                                                                                                                  |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Use Case ID      | UC-1.3                                                                                                                                                                                                                                                                                                                                                       |
| Transaction Name | Kilalanin - Syllable in Word Identification                                                                                                                                                                                                                                                                                                                  |
| Actor(s)         | Grade 2 Learner                                                                                                                                                                                                                                                                                                                                              |
| Description      | System plays a 1-to-2-syllable Filipino word. Learner identifies the starting syllable from 4 written options. Develops syllable segmentation within whole words aligned with MATATAG Q1 phonics competency.                                                                                                                                                 |
| Precondition     | All five Pakinggan sets have been solved at least once. Kilalanin sub-level is active.                                                                                                                                                                                                                                                         |
| Normal Flow      | 1\. Lola NPC: "Kilalanin ang unang pantig!" <br>2\. System plays Filipino word (e.g., "bata"). <br>3\. 4 syllable options shown (BA, TA, KA, NA). <br>4\. Learner selects starting syllable. <br>5\. Correct: confirmation + accuracy recorded. <br>6\. Incorrect: hint replays word with emphasis on start + retry. <br>7\. 3 of 4 correct → next word set. |
| Alternative Flow | A1. Audio fails → text label + retry. <br>A2. Repeated incorrect → hint emphasizes starting syllable with each replay.                                                                                                                                                                                                                                       |
| Postcondition    | Accuracy is recorded (sub_level = 'kilalanin'). Kilalanin is complete when all five sets have been solved at least once; accuracy remains a separate measure.                                                                                                                                                                                                                                        |

##### Activity Diagram

![](../../assets/images/srs_13_kilalanin_syllable_in_word_identification_activity_diagram.png)

##### Wireframe

![](../../assets/images/srs_13_kilalanin_syllable_in_word_identification_wireframe.png)

#### 1.4 Rhyming Word Recognition

##### Use Case Diagram

![](../../assets/images/srs_14_rhyming_word_recognition_use_case_diagram.png)

##### Use Case Description

| **Field**        | **Details**                                                                                                                                                                                                                                                                                                                                                        |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Use Case ID      | UC-1.4                                                                                                                                                                                                                                                                                                                                                             |
| Transaction Name | Rhyming Word Recognition                                                                                                                                                                                                                                                                                                                                           |
| Actor(s)         | Grade 2 Learner                                                                                                                                                                                                                                                                                                                                                    |
| Description      | System plays two Filipino words in sequence. Learner determines whether they rhyme by selecting Yes or No. Aligned with MATATAG Q1 competency "Natutukoy ang magkatunog na salita."                                                                                                                                                                                |
| Precondition     | All five Kilalanin sets have been solved at least once. Rhyming sub-level is active.                                                                                                                                                                                                                                                            |
| Normal Flow      | 1\. Lola NPC: "Magkatunog ba?" <br>2\. System plays Word 1 (e.g., "bata"). <br>3\. System plays Word 2 (e.g., "mata"). <br>4\. Two large buttons: "Oo" and "Hindi." <br>5\. Learner selects. <br>6\. Correct: confirmation + green highlight. <br>7\. Incorrect: hint replays both words with emphasis on endings + retry. <br>8\. 3 of 4 correct → next pair set. |
| Alternative Flow | A1. No response within 30 seconds → system auto-replays both words. A2. Incorrect → hint emphasizes word endings each replay; no penalty.                                                                                                                                                                                                                          |
| Postcondition    | Accuracy is recorded (sub_level = 'rhyming'). Rhyming is complete when all five sets have been solved at least once; accuracy remains a separate measure.                                                                                                                                                                                                                                               |

##### Activity Diagram

![](../../assets/images/srs_14_rhyming_word_recognition_activity_diagram.png)

##### Wireframe

#### 1.5 Module 1 Progression Lock Evaluation

##### Use Case Diagram

![](../../assets/images/srs_15_module_1_progression_lock_evaluation_use_case_diagram.png)

##### Use Case Description

| **Field**        | **Details**                                                                                                                                                                                                                                                                                                                                     |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Use Case ID      | UC-1.5                                                                                                                                                                                                                                                                                                                                          |
| Transaction Name | Module 1 Progression Lock Evaluation                                                                                                                                                                                                                                                                                                            |
| Actor(s)         | System (automated)                                                                                                                                                                                                                                                                                                                              |
| Description      | System evaluates whether the learner has solved all 20 Module 1 sets at least once and achieved ≥80% average accuracy. If both conditions are met, Module 2 unlocks on the Pamana Trail.                                                                                                                                                    |
| Precondition     | Learner has completed at least one Module 1 sub-level. Evaluation triggered by POST /api/syllables/evaluate/{userId}.                                                                                                                                                                                                                           |
| Normal Flow      | 1\. System retrieves the learner's solved-set status and accuracy. <br>2\. Computes completion from distinct solved sets and average accuracy across all 4 sub-levels. <br>3\. If all 20 sets are solved and accuracy is ≥80%: Module 2 unlocks on the Pamana Trail. <br>4\. Otherwise, Module 2 stays locked and solved-set progress remains available. |
| Alternative Flow | A1. Any set remains unsolved or average accuracy is below 80% → Module 2 stays locked.                                                                                                                                                                                                                                                        |
| Postcondition    | module_progress updated. If unlocked: Module 2 is_unlocked = TRUE. Pamana Trail reflects status.                                                                                                                                                                                                                                                |

##### Activity Diagram

![](../../assets/images/srs_15_module_1_progression_lock_evaluation_activity_diagram.png)

##### Wireframe

![](../../assets/images/srs_15_module_1_progression_lock_evaluation_wireframe.png)

##### . .

