package com.pamana.config;

import com.pamana.common.DifficultyTier;
import com.pamana.syllable.SyllableItem;
import com.pamana.syllable.SyllableItemRepository;
import com.pamana.vocabulary.VocabularyItemRepository;
import com.pamana.vocabulary.VocabularyItem;
import com.pamana.vocabulary.WordMasteryRepository;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.Arrays;
import java.util.List;

@Component
public class DbSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DbSeeder.class);
    private final VocabularyItemRepository vocabularyItemRepository;
    private final SyllableItemRepository syllableItemRepository;
    private final WordMasteryRepository wordMasteryRepository;

    public DbSeeder(
            VocabularyItemRepository vocabularyItemRepository,
            SyllableItemRepository syllableItemRepository,
            WordMasteryRepository wordMasteryRepository) {
        this.vocabularyItemRepository = vocabularyItemRepository;
        this.syllableItemRepository = syllableItemRepository;
        this.wordMasteryRepository = wordMasteryRepository;
    }

    @Override
    public void run(String... args) throws Exception {
        List<VocabularyItem> existingItems = vocabularyItemRepository.findAll();
        if (!existingItems.isEmpty()) {
            boolean changed = false;
            for (VocabularyItem item : existingItems) {
                if (item.getAudioUrl() != null && item.getAudioUrl().contains("/static/assets/audio/")) {
                    item.setAudioUrl(item.getAudioUrl().replace("/static/assets/audio/", "/audio/words/"));
                    changed = true;
                }
                if (item.getImageUrl() != null && item.getImageUrl().contains("/static/assets/images/")) {
                    item.setImageUrl(item.getImageUrl().replace("/static/assets/images/", "/images/"));
                    changed = true;
                }
            }
            if (changed) {
                log.info("Updating existing vocabulary asset URLs to frontend paths...");
                vocabularyItemRepository.saveAll(existingItems);
            }

            // Remove out-of-scope words without custom audio
            List<String> unneeded = List.of("laro", "luto", "linis", "basa", "ligo", "kapatid");
            List<VocabularyItem> toRemove = existingItems.stream()
                .filter(item -> unneeded.contains(item.getWord().toLowerCase()))
                .toList();
            if (!toRemove.isEmpty()) {
                log.info("Removing {} out-of-scope vocabulary items without audio: {}", toRemove.size(), unneeded);
                for (VocabularyItem rm : toRemove) {
                    wordMasteryRepository.findAll().stream()
                        .filter(wm -> wm.getVocabItemId().equals(rm.getId()))
                        .forEach(wordMasteryRepository::delete);
                    vocabularyItemRepository.delete(rm);
                }
            }
        }

        if (vocabularyItemRepository.count() == 0) {
            log.info("No vocabulary items detected in database. Seeding standard MATATAG Q1-Q2 Filipino words...");

            List<VocabularyItem> items = Arrays.asList(
                // Module 2: Self & Body (10 words)
                new VocabularyItem("mata",  "self_body",   "/audio/words/mata.mp3",  "/images/module2/mata.png",  1),
                new VocabularyItem("kamay", "self_body",   "/audio/words/kamay.mp3", "/images/module2/kamay.png", 2),
                new VocabularyItem("ilong", "self_body",   "/audio/words/ilong.mp3", "/images/module2/ilong.png", 3),
                new VocabularyItem("bibig", "self_body",   "/audio/words/bibig.mp3", "/images/module2/bibig.png", 4),
                new VocabularyItem("tenga", "self_body",   "/audio/words/tenga.mp3", "/images/module2/tenga.png", 5),
                new VocabularyItem("ulo",   "self_body",   "/audio/words/ulo.mp3",   "/images/module2/ulo.png",   6),
                new VocabularyItem("paa",   "self_body",   "/audio/words/paa.mp3",   "/images/module2/paa.png",   7),
                new VocabularyItem("likod", "self_body",   "/audio/words/likod.mp3", "/images/module2/likod.png", 8),
                new VocabularyItem("tiyan", "self_body",   "/audio/words/tiyan.mp3", "/images/module2/tiyan.png", 9),
                new VocabularyItem("noo",   "self_body",   "/audio/words/noo.mp3",   "/images/module2/noo.png",   10),
                // Module 3: Family & Home (9 words with custom audio)
                new VocabularyItem("Nanay",   "family_home", "/audio/words/nanay.mp3",   "/images/module3/nanay.png",   11),
                new VocabularyItem("Tatay",   "family_home", "/audio/words/tatay.mp3",   "/images/module3/tatay.png",   12),
                new VocabularyItem("Lola",    "family_home", "/audio/words/lola.mp3",    "/images/module3/lola.png",    13),
                new VocabularyItem("Lolo",    "family_home", "/audio/words/lolo.mp3",    "/images/module3/lolo.png",    14),
                new VocabularyItem("Kuya",    "family_home", "/audio/words/kuya.mp3",    "/images/module3/kuya.png",    15),
                new VocabularyItem("Ate",     "family_home", "/audio/words/ate.mp3",     "/images/module3/ate.png",     16),
                new VocabularyItem("bahay",   "family_home", "/audio/words/bahay.mp3",   "/images/module3/bahay.png",   17),
                new VocabularyItem("kain",    "family_home", "/audio/words/kain.mp3",    "/images/module3/kain.png",    18),
                new VocabularyItem("tulog",   "family_home", "/audio/words/tulog.mp3",   "/images/module3/tulog.png",   19)
            );

            vocabularyItemRepository.saveAll(items);
            log.info("Successfully seeded {} vocabulary items.", items.size());
        } else {
            log.info("Vocabulary items already seeded (Count: {}). Checking content bank backfill...", vocabularyItemRepository.count());
        }

        // Backfill dialogueTemplate and challengeDistractors for any vocabulary items missing them
        List<VocabularyItem> allVocab = vocabularyItemRepository.findAll();
        boolean vocabBackfilled = false;
        for (VocabularyItem v : allVocab) {
            if (v.getDialogueTemplate() == null || v.getChallengeDistractors() == null) {
                applyContentBankMetadata(v);
                vocabBackfilled = true;
            }
        }
        if (vocabBackfilled) {
            vocabularyItemRepository.saveAll(allVocab);
            log.info("Backfilled dialogue templates and challenge distractors for vocabulary items.");
        }

        if (syllableItemRepository.count() == 0) {
            log.info("No syllable items detected in database. Seeding 20 Module 1 syllable sets...");
            List<SyllableItem> syllableItems = Arrays.asList(
                // pagsama (sets 1-5)
                new SyllableItem("pagsama", 1, "B", "A", "BA", null, "/audio/syllables/ba.mp3", "/audio/phonemes/b.mp3", "/audio/phonemes/a.mp3", DifficultyTier.STANDARD, "KO,MI,TU", "BE,BI,BO", "PA,DA,NGA"),
                new SyllableItem("pagsama", 2, "K", "E", "KE", null, "/audio/syllables/ke.mp3", "/audio/phonemes/k.mp3", "/audio/phonemes/e.mp3", DifficultyTier.STANDARD, "BA,MI,DO", "KA,KI,KO", "GE,TE,PE"),
                new SyllableItem("pagsama", 3, "M", "I", "MI", null, "/audio/syllables/mi.mp3", "/audio/phonemes/m.mp3", "/audio/phonemes/i.mp3", DifficultyTier.STANDARD, "BA,KE,DO", "MA,ME,MO", "NI,NGI,LI"),
                new SyllableItem("pagsama", 4, "D", "O", "DO", null, "/audio/syllables/do.mp3", "/audio/phonemes/d.mp3", "/audio/phonemes/o.mp3", DifficultyTier.STANDARD, "BA,KE,MI", "DA,DE,DI", "TO,BO,RO"),
                new SyllableItem("pagsama", 5, "T", "U", "TU", null, "/audio/syllables/tu.mp3", "/audio/phonemes/t.mp3", "/audio/phonemes/u.mp3", DifficultyTier.STANDARD, "BA,KE,MI", "TA,TE,TI", "DU,PU,KU"),

                // pakinggan (sets 1-5)
                new SyllableItem("pakinggan", 1, "B", "A", "BA", null, "/audio/syllables/ba.mp3", "/audio/phonemes/b.mp3", "/audio/phonemes/a.mp3", DifficultyTier.STANDARD, "KE,MI,DO", "KA,MA,TA", "PA,DA,GA"),
                new SyllableItem("pakinggan", 2, "D", "E", "DE", null, "/audio/syllables/de.mp3", "/audio/phonemes/d.mp3", "/audio/phonemes/e.mp3", DifficultyTier.STANDARD, "BA,GI,LO", "BE,KE,ME", "TE,RE,PE"),
                new SyllableItem("pakinggan", 3, "G", "I", "GI", null, "/audio/syllables/gi.mp3", "/audio/phonemes/g.mp3", "/audio/phonemes/i.mp3", DifficultyTier.STANDARD, "BA,DE,LO", "BI,KI,MI", "KI,NGI,DI"),
                new SyllableItem("pakinggan", 4, "L", "O", "LO", null, "/audio/syllables/lo.mp3", "/audio/phonemes/l.mp3", "/audio/phonemes/o.mp3", DifficultyTier.STANDARD, "BA,DE,GI", "BO,KO,MO", "RO,NO,DO"),
                new SyllableItem("pakinggan", 5, "S", "U", "SU", null, "/audio/syllables/su.mp3", "/audio/phonemes/s.mp3", "/audio/phonemes/u.mp3", DifficultyTier.STANDARD, "BA,DE,GI", "BU,KU,MU", "TU,HU,PU"),

                // kilalanin (sets 1-5)
                new SyllableItem("kilalanin", 1, "M", "A", "MA", "mata", "/audio/words/mata.mp3", null, null, DifficultyTier.STANDARD, "KE,DI,LO", "BA,KA,TA", "NA,NGA,PA"),
                new SyllableItem("kilalanin", 2, "B", "A", "BA", "bahay", "/audio/words/bahay.mp3", null, null, DifficultyTier.STANDARD, "KE,MI,LO", "KA,MA,TA", "PA,DA,GA"),
                new SyllableItem("kilalanin", 3, "T", "A", "TA", "tatay", "/audio/words/tatay.mp3", null, null, DifficultyTier.STANDARD, "KE,MI,LO", "BA,KA,MA", "DA,PA,NA"),
                new SyllableItem("kilalanin", 4, "N", "A", "NA", "nanay", "/audio/words/nanay.mp3", null, null, DifficultyTier.STANDARD, "KE,DI,LO", "BA,KA,TA", "MA,NGA,LA"),
                new SyllableItem("kilalanin", 5, "B", "I", "BI", "bibig", "/audio/words/bibig.mp3", null, null, DifficultyTier.STANDARD, "KA,DE,LO", "KI,MI,TI", "PI,DI,GI"),

                // rhyming (sets 1-5)
                new SyllableItem("rhyming", 1, "T", "A", "TA", "mata", "/audio/words/mata.mp3", null, null, DifficultyTier.STANDARD, "KE,MI,LO", "BA,KA,MA", "DA,PA,NA"),
                new SyllableItem("rhyming", 2, "L", "A", "LA", "lola", "/audio/words/lola.mp3", null, null, DifficultyTier.STANDARD, "KE,MI,DO", "BA,KA,TA", "RA,NA,NGA"),
                new SyllableItem("rhyming", 3, "L", "O", "LO", "lolo", "/audio/words/lolo.mp3", null, null, DifficultyTier.STANDARD, "BA,KE,MI", "BO,KO,MO", "RO,NO,DO"),
                new SyllableItem("rhyming", 4, "NG", "A", "NGA", "tenga", "/audio/words/tenga.mp3", null, null, DifficultyTier.STANDARD, "KE,MI,LO", "BA,KA,TA", "NA,MA,GA"),
                new SyllableItem("rhyming", 5, "Y", "A", "YA", "kuya", "/audio/words/kuya.mp3", null, null, DifficultyTier.STANDARD, "KE,MI,LO", "BA,KA,TA", "WA,HA,LA")
            );
            syllableItemRepository.saveAll(syllableItems);
            log.info("Successfully seeded {} syllable items.", syllableItems.size());
        }
    }

    private void applyContentBankMetadata(VocabularyItem item) {
        String word = item.getWord().toLowerCase();
        switch (word) {
            case "mata" -> {
                item.setDialogueTemplate("Ginagamit natin ang ating ____ upang makakita.");
                item.setChallengeDistractors("ilong,bibig,noo");
            }
            case "kamay" -> {
                item.setDialogueTemplate("Maghugas ng ____ bago kumain.");
                item.setChallengeDistractors("paa,ulo,likod");
            }
            case "ilong" -> {
                item.setDialogueTemplate("Naaamoy ko ang bulaklak gamit ang aking ____.");
                item.setChallengeDistractors("mata,bibig,noo");
            }
            case "bibig" -> {
                item.setDialogueTemplate("Binubuksan natin ang ____ kapag kumakain o nagsasalita.");
                item.setChallengeDistractors("ilong,mata,tenga");
            }
            case "tenga" -> {
                item.setDialogueTemplate("Nakikinig ako sa musika gamit ang aking ____.");
                item.setChallengeDistractors("mata,ilong,noo");
            }
            case "ulo" -> {
                item.setDialogueTemplate("May suot na sombrero sa kanyang ____ si kuya.");
                item.setChallengeDistractors("noo,kamay,paa");
            }
            case "paa" -> {
                item.setDialogueTemplate("Sinuot niya ang sapatos sa kanyang ____.");
                item.setChallengeDistractors("kamay,tiyan,likod");
            }
            case "likod" -> {
                item.setDialogueTemplate("Bitbit niya ang bag sa kanyang ____.");
                item.setChallengeDistractors("tiyan,ulo,paa");
            }
            case "tiyan" -> {
                item.setDialogueTemplate("Busog na ang aking ____ dahil sa masarap na pagkain.");
                item.setChallengeDistractors("likod,paa,kamay");
            }
            case "noo" -> {
                item.setDialogueTemplate("Hinalikan ni Nanay ang aking ____.");
                item.setChallengeDistractors("ulo,mata,ilong");
            }
            case "nanay" -> {
                item.setDialogueTemplate("Si ____ ay nagluluto ng masarap na almusal.");
                item.setChallengeDistractors("tatay,lola,ate");
            }
            case "tatay" -> {
                item.setDialogueTemplate("Kasama ni ____ si Kuya sa pag-aayos ng bahay.");
                item.setChallengeDistractors("nanay,lolo,kuya");
            }
            case "lola" -> {
                item.setDialogueTemplate("Nagkukuwento si ____ ng magagandang alamat.");
                item.setChallengeDistractors("lolo,nanay,ate");
            }
            case "lolo" -> {
                item.setDialogueTemplate("Mahilig magtanim ng halaman si ____ sa hardin.");
                item.setChallengeDistractors("lola,tatay,kuya");
            }
            case "kuya" -> {
                item.setDialogueTemplate("Tinutulungan ako ni ____ sa aking takdang-aralin.");
                item.setChallengeDistractors("ate,tatay,kapatid");
            }
            case "ate" -> {
                item.setDialogueTemplate("Si ____ ang nagbabasa ng libro para sa amin.");
                item.setChallengeDistractors("kuya,nanay,kapatid");
            }
            case "bahay" -> {
                item.setDialogueTemplate("Malinis at masaya ang aming ____.");
                item.setChallengeDistractors("basa,kain,tulog");
            }
            case "kain" -> {
                item.setDialogueTemplate("Oras na para mag-____ ng tanghalian.");
                item.setChallengeDistractors("luto,tulog,linis");
            }
            case "tulog" -> {
                item.setDialogueTemplate("Gabi na, kailangan nang matulog o mag-____.");
                item.setChallengeDistractors("ligo,kain,laro");
            }
            case "laro" -> {
                item.setDialogueTemplate("Masaya kami habang nag-____ sa bakuran.");
                item.setChallengeDistractors("luto,ligo,linis");
            }
            case "luto" -> {
                item.setDialogueTemplate("Tumutulong ako kay Nanay mag-____ sa kusina.");
                item.setChallengeDistractors("laro,linis,ligo");
            }
            case "linis" -> {
                item.setDialogueTemplate("Araw-araw kaming nag-____ ng aming silid.");
                item.setChallengeDistractors("luto,ligo,basa");
            }
            case "basa" -> {
                item.setDialogueTemplate("Mahilig akong mag-____ ng mga kuwento.");
                item.setChallengeDistractors("bahay,laro,linis");
            }
            case "ligo" -> {
                item.setDialogueTemplate("Nag-____ ako tuwing umaga bago pumasok.");
                item.setChallengeDistractors("luto,laro,linis");
            }
            case "kapatid" -> {
                item.setDialogueTemplate("Mahal ko ang aking bunsong ____.");
                item.setChallengeDistractors("kuya,ate,nanay");
            }
            default -> {
                item.setDialogueTemplate("Ito ay ____.");
                item.setChallengeDistractors("");
            }
        }
    }
}
