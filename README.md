<div align="center">
  <img src="frontend/public/images/Logo1.png" alt="PAMANA Logo" width="150" />

  # PAMANA: Heritage Quest
  **A Gamified Web-Based Filipino Learning Application for Grade 2 Learners**

  *Capstone Project*

  [![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
  [![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
  [![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.3-6DB33F?style=for-the-badge&logo=spring-boot&logoColor=white)](https://spring.io/projects/spring-boot)
  [![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Supabase-3ECF8E?style=for-the-badge&logo=postgresql&logoColor=white)](https://supabase.com/)
  [![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
</div>

---

## Project Information

| Field | Details |
|---|---|
| **Project Title** | PAMANA: Heritage Quest |
| **Project Type** | Capstone Project / Web-Based Learning System |
| **Target Users** | Grade 2 Filipino learners, Parents/Guardians |
| **Domain** | Filipino Language Learning, Gamified Educational Technology |
| **Proponents** | *Kyle Ed C. Maningo, Rudyard Axel L. Gersamio, Sharaine Allyson A. Salutan, Lyndon Luke A. Morre, Kobe Vincent L. Marikit* |
| **Adviser** | *Dr. Cheryl B. Pantaleon* |
| **Panel / Evaluators** | *Dr. Cheryl B. Pantaleon & Ralph P. Laviste* |
| **Academic Year** | *2026-2027* |


## Abstract

**PAMANA** (Heritage Quest) is a full-stack, gamified web application designed to support the MATATAG Grade 2 Filipino curriculum. The system uses interactive storytelling, scaffolded language activities, and progress tracking to help young learners practice Filipino vocabulary, syllable recognition, and sentence construction.

The learning experience is framed around a narrative where a Grade 2 child visits Lolo and Lola in the province. To complete *Pamanang Gawain* and communicate with their grandparents, the learner progresses through the **Pamana Trail**—a sequence of four learning modules with guided feedback, adaptive support (scoped), and parent-facing progress reports.

## Project Context

PAMANA was developed to address the need for an engaging, child-friendly Filipino learning tool that aligns with Grade 2 language competencies. The system combines instructional content with game mechanics (module progression, visual feedback, story-driven motivation) and support features for parents/guardians to monitor learner progress.

## Objectives

### General Objective
To design and develop a gamified web-based Filipino learning application for Grade 2 learners that supports curriculum-aligned practice and provides progress visibility for parents/guardians.

### Specific Objectives
- To implement a story-driven module progression system (Pamana Trail) for Grade 2 Filipino learning activities.
- To provide interactive learning modules for syllable recognition, vocabulary development, and sentence construction.
- To apply adaptive difficulty support for vocabulary and syllable activities based on recent learner performance.
- To record learner progress, session activity, and answer/replay telemetry for monitoring and evaluation.
- To provide parent/guardian features for linking learner accounts, viewing dashboard metrics, and generating PDF progress reports.

## System Scope

### Included in the Current System
- Role-based access for **Learner** and **Parent** users (with backend role support for Teacher where applicable).
- 4-module Pamana Trail with module locking/unlocking and progress tracking.
- Module 1: Syllable recognition activities (*Pagsama*, *Pakinggan*, *Kilalanin*, *Rhyming*).
- Modules 2 & 3: Vocabulary spiraling activities (*Pakinggan-Kilalanin-Basahin-Gamitin*) for *Sarili at Katawan* and *Pamilya at Tahanan*.
- Module 4: Sentence arrangement activities (*paturol* and *patanong*) with Tier 1 → Tier 2 progression.
- Adaptive difficulty (P3 scope): vocabulary + syllables only, server-resolved rolling 10-answer window.
- Parent dashboard, learner linking (email/join code), and PDF report generation (partial/complete).
- Story Part 1/2 playback (Part 2 unlocks after Module 4 completion).
- Session tracking and append-only answer/replay telemetry.

### Out of Scope / Deferred
- **Klase/Hamon** classroom management and leaderboard features (removed/deferred).
- **P5 Pronunciation scoring/feedback** (blocked pending re-recorded Lolo/Lola audio assets and teacher pronunciation sign-off).
- In-app analytics dashboard for replay frequency/tier distribution (telemetry is stored in backend tables).

## Key Features

### Learner Features
- **Pamana Trail:** Visual module map with progression and unlock rules.
- **Module 1 - Tunog at Letra (Syllables):** Four sub-levels: *Pagsama*, *Pakinggan*, *Kilalanin*, and *Rhyming* using a 4-option activity flow.
- **Module 2 - Sarili at Katawan (Vocabulary):** 4-step learning loop (*Pakinggan, Kilalanin, Basahin, Gamitin*) with word mastery tracking.
- **Module 3 - Pamilya at Tahanan (Vocabulary):** Same spiraling structure for family/home vocabulary.
- **Module 4 - Pangungusap (Sentence Construction):** Drag-and-drop sentence arrangement with Tier 1 and Tier 2 tasks; reunion ending screen upon completion.
- **Adaptive Difficulty (Scoped):** Server-side tier resolution (`FOUNDATIONAL`, `STANDARD`, `CHALLENGE`) for vocabulary and syllable activities based on the last 10 relevant scored answers.
- **Story Experience:** Story Part 1/Part 2 player with Part 2 locked until Module 4 completion.
- **Practice Mode:** Learners can practice activities; practice answers are logged as telemetry without changing mastery/progress tables.

### Parent/Guardian Features
- **Learner Linking:** Link learner accounts using email or learner join code.
- **Progress Dashboard:** View accuracy trend, mastered/review word counts, average session duration, trail completion, word mastery list, and recent session history.
- **PDF Progress Reports:** Download module reports (partial or complete), including module-specific progress details.

### System/Support Features
- **Session Logging:** Start/end session tracking for duration metrics.
- **Answer & Replay Telemetry:** Append-only event logging for learning interactions and replay actions.
- **Settings:** Local BGM/SFX/character settings and learner difficulty preference saved through the backend.

## System Architecture

PAMANA uses a three-tier web architecture:

1. **Frontend (Client):** React SPA for learner/parent interfaces, game interactions, and dashboard views.
2. **Backend (Application Server):** Spring Boot REST API for authentication, business rules, progression/adaptive logic, telemetry, and reporting.
3. **Database (Data Layer):** PostgreSQL (Supabase in deployment) for persistent user, progress, telemetry, and content data.

### Technology Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS, Radix/shadcn-style UI components, React Router, Axios, Recharts, Framer Motion |
| **Backend** | Spring Boot 3.3, Java 17, Spring Security, JWT (JJWT), Spring Data JPA, Flyway, Apache PDFBox |
| **Database** | PostgreSQL (local), Supabase PostgreSQL (hosted/deployment) |
| **Testing** | JUnit/Spring Boot Test (backend), Vitest + Testing Library (frontend) |
| **Other** | PWA support (`vite-plugin-pwa`) |

## Core Modules (Academic/Functional Mapping)

| Module | Learning Focus | Current Implementation |
|---|---|---|
| **Module 1** | Syllable recognition and sound-letter awareness | `Pagsama`, `Pakinggan`, `Kilalanin`, `Rhyming`; set-based progression; completion based on solved sets + accuracy rule |
| **Module 2** | Vocabulary: *Sarili at Katawan* | 4-step spiral (`Pakinggan-Kilalanin-Basahin-Gamitin`), mastery status tracking |
| **Module 3** | Vocabulary: *Pamilya at Tahanan* | Same 4-step spiral (`Pakinggan-Kilalanin-Basahin-Gamitin`), mastery status tracking |
| **Module 4** | Sentence construction | Drag-and-drop sentence ordering, Tier 1/2 tasks, module completion and reunion ending |

## Adaptive Difficulty (P3) Summary

- **Scope:** Vocabulary and syllable activities only (Module 4 sentence tier progression remains fixed).
- **Resolver:** Server-side rolling window of the last 10 relevant scored answers.
- **Policy:** `< 3` answers = `STANDARD`; `< 60%` = `FOUNDATIONAL`; `> 85%` = `CHALLENGE`; otherwise `STANDARD`.
- **Data rule:** Passive `pakinggan` exposure is excluded from adaptive scoring; vocabulary and syllable histories are evaluated independently.
- **Content source:** DB-backed `content_bank` (seeded in Java).

## Installation and Local Setup

### Prerequisites
- **Node.js** v18+ and **npm**
- **Java JDK 17+**
- **PostgreSQL** (local) or a Supabase PostgreSQL database
- **Git**

### 1. Clone the Repository
```bash
git clone https://github.com/KobeVLM/PAMANA.git
cd PAMANA
```

### 2. Backend Setup (Spring Boot)
```bash
cd backend
```

Create a `.env` file in `backend/` (or configure environment variables):

```env
DB_URL=jdbc:postgresql://localhost:5432/pamana_db
DB_USERNAME=postgres
DB_PASSWORD=your_password
JWT_SECRET=your_secret_key_here
```

Run the backend:

```bash
# Windows
mvnw.cmd spring-boot:run

# macOS/Linux
./mvnw spring-boot:run
```

Backend default URL: `http://localhost:8080`

### 3. Frontend Setup (React + Vite)
Open a new terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend default URL: `http://localhost:5173`

> Note: Configure the frontend API base URL as needed for your local/environment setup (see `frontend/src/lib/api.ts`).

## Testing and Validation Status

### Automated Checks (Project)
- Backend and frontend automated tests are included in the repository (JUnit/Spring Boot Test, Vitest + Testing Library).
- Feature-level implementation status is tracked in `docs/FEATURE_COMPLETION_MATRIX.md`.

### Validation / Defense Notes
- Official user-validation targets (e.g., SUS, accuracy/replay/wrong-attempt targets, evaluator rating, longitudinal retention) require **actual learner/teacher pilot data** and cannot be claimed from code-only checks.
- **P5 Pronunciation** remains **blocked** until re-recorded Lolo/Lola audio assets and teacher pronunciation sign-off are available.

## Documentation

- `docs/PAMANA_SDD.md` — Main Software Design Description (current reference)
- `docs/project-brain.md` — Central project context / source of truth
- `docs/FEATURE_COMPLETION_MATRIX.md` — Implemented features and known limitations
- `docs/PAMANA-refactoring-status.md` — Refactoring status and progress
- `docs/PAMANA_SDD_update_checklist.md` — SDD update checklist
- `docs/proposal/` — Proposal and background materials
- `docs/srs/` — SRS materials
- `docs/sdd/` — SDD support materials

## Known Limitations

- No in-app analytics UI for replay frequency or adaptive tier distribution (telemetry is stored in DB tables).
- P5 pronunciation feature is not yet enabled as a validated complete feature (asset/sign-off dependency).
- Some validation metrics are pending real pilot deployment/evaluation.
- Story fallback MP4 paths in frontend config may be stale relative to active YouTube-based story playback (verify before release).

## Future Work / Recommendations

- Complete P5 pronunciation assets and teacher validation, then integrate pronunciation scoring flow end-to-end.
- Add an analytics/admin view for telemetry (replay frequency, tier distribution, attempt patterns).
- Conduct pilot testing with Grade 2 learners and parent/teacher evaluators to collect official validation metrics.
- Continue UI/UX accessibility and performance refinements based on pilot feedback.

## Project Team

| Name | Role | Responsibilities |
|---|---|---|
| *Kyle Ed C. Maningo* | *Full-Stack Developer* | *Led project management, handled full-stack development, and refined and enhanced the game's frontend design and visuals..* |
| *Kobe Vincent L. Marikit* | *Full-Stack Developer* | *Handled full-stack development, backend implementation, database integration, deployment, version control and system functionality.* |
| *Lyndon Luke A. Morre* | *Full-Stack Developer* | *Created initial UI/UX designs, developed frontend components, conducted functional testing, and optimized system performance.* |
| *Sharaine Allyson A. Salutan* | *QA / Research / Documentatio* | *Handled research documentation, data gathering, quality assurance, software testing, and user evaluation.* |
| *Rudyard Axel L. Gersamio* | *QA / Research /Documentation* | *Conducted quality assurance, software testing, data gathering, technical documentation, and system evaluation.* |

## Acknowledgment

Developed for Grade 2 Filipino learners as part of an academic capstone project.  
Special thanks to the project adviser, panel members, teachers, parents, and learners who participated in evaluation and feedback.

---

<div align="center">
  <i>Developed with care for Grade 2 Filipino Learners</i>
</div>
