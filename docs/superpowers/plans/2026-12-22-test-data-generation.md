# Test Data Generation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Create a comprehensive test data generation script that populates the BIBU library management system with realistic data (categories, authors, books, copies, members, loans, reservations) to make the website look production-ready and visually rich.

**Architecture:** A Spring Boot CommandLineRunner or standalone Java class that executes on application startup (or via a dedicated profile) to seed the database with realistic test data. Uses the existing JPA repositories and entity classes to ensure data integrity and proper relationships.

**Tech Stack:** Java 21, Spring Boot 3.x, Spring Data JPA, MySQL 8.4+, Flyway migrations

**Spec:** This plan implements test data generation for the BIBU library system based on the existing database schema (V1__schema.sql, V2__donnees_initiales.sql, V3__comptes_et_suppression_donnees_demo.sql) and entity classes.

## Global Constraints

- Use existing JPA repositories and entities — no raw SQL inserts
- Data must respect all foreign key constraints and check constraints from schema
- Categories: Étudiant (quota 3, 15 days), Enseignant (quota 10, 30 days), Personnel (quota 5, 21 days)
- Book states: NEUF, BON, ABIME, DETERIORE
- Copy states: DISPONIBLE, EMPRUNTE, RESERVE, PERDU, RETIRE
- Loan states: EN_COURS, RETOURNE, PERDU
- Reservation states: EN_ATTENTE, DISPONIBLE, SATISFAITE, EXPIREE, ANNULEE
- Adherent states: ACTIF, SUSPENDU, INACTIF
- All dates use LocalDateTime or LocalDate appropriately
- Password hashing via BCrypt for any user accounts
- Must be idempotent (safe to run multiple times)

## Review Focus

1. **Duplicate ISBNs** — Multiple runs must not create duplicate books (ISBN unique constraint)
2. **Duplicate barcodes** — Multiple runs must not create duplicate exemplaire codes (code_barres unique)
3. **Member login conflicts** — Adherent identifiant/email must be unique across runs
4. **Referential integrity** — All foreign keys must resolve to existing entities
5. **State consistency** — RESERVE copies must have matching reservations, EMPRUNTE copies must have active loans

---

### Task 1: Create TestDataGenerator Service Class

**Files:**
- Create: `backend/src/main/java/com/example/demo/service/TestDataGenerator.java`

**Interfaces:**
- Consumes: All repository interfaces (AuteurRepository, OuvrageRepository, ExemplaireRepository, AdherentRepository, CategorieProfilRepository, EmpruntRepository, ReservationRepository, UtilisateurRepository, ParametreRepository)
- Produces: Populated database with test data

- [ ] **Step 1: Write the failing test**

```java
// In TestDataGeneratorTest.java
@Test
void testDataGeneratorCreatesCategories() {
    testDataGenerator.generate();
    assertThat(categorieProfilRepository.count()).isGreaterThanOrEqualTo(3);
}
```

- [ ] **Step 2: Run test to verify it fails**

Run: `./mvnw test -Dtest=TestDataGeneratorTest`
Expected: FAIL - class not found

- [ ] **Step 3: Implement TestDataGenerator service**

Create `TestDataGenerator.java` as a `@Service` with `@Transactional` method `generate()` that:
- Checks if data already exists (idempotent)
- Creates categories if not exist
- Creates 20+ authors
- Creates 50+ books across domains (Informatique, Mathématiques, Physique, Littérature, Histoire, Économie, Droit, Médecine, Chimie, Biologie)
- Creates 100+ copies with varied states and locations
- Creates 50+ members across categories
- Creates active loans (some overdue)
- Creates reservations in various states
- Creates staff accounts (admin, bibliothecaire)

- [ ] **Step 4: Run test to verify it passes**

Run: `./mvnw test -Dtest=TestDataGeneratorTest`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add backend/src/main/java/com/example/demo/service/TestDataGenerator.java
git commit -m "feat: add TestDataGenerator service for test data seeding"
```

---

### Task 2: Create CommandLineRunner for Auto-Seeding

**Files:**
- Create: `backend/src/main/java/com/example/demo/config/TestDataSeeder.java`

**Interfaces:**
- Consumes: TestDataGenerator service
- Produces: Automatic data seeding on startup (configurable via profile)

- [ ] **Step 1: Write the failing test**

```java
@Test
void testDataSeederRunsOnStartup() {
    // Verify TestDataGenerator.generate() is called
}
```

- [ ] **Step 2: Run test to verify it fails**

Run: `./mvnw test -Dtest=TestDataSeederTest`
Expected: FAIL

- [ ] **Step 3: Implement TestDataSeeder**

Create `TestDataSeeder.java` implementing `CommandLineRunner`:
- Annotated with `@Profile("testdata")` to only run when profile active
- Injects TestDataGenerator
- Calls `generate()` in `run()` method
- Logs progress and summary

- [ ] **Step 4: Run test to verify it passes**

Run: `./mvnw test -Dtest=TestDataSeederTest`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add backend/src/main/java/com/example/demo/config/TestDataSeeder.java
git commit -m "feat: add TestDataSeeder CommandLineRunner with testdata profile"
```

---

### Task 3: Configure Application Properties for Test Data Profile

**Files:**
- Modify: `backend/src/main/resources/application.yml` (or create `application-testdata.yml`)

**Interfaces:**
- Consumes: Spring Boot configuration
- Produces: Profile activation and database config

- [ ] **Step 1: Add testdata profile configuration**

```yaml
spring:
  profiles:
    active: ${SPRING_PROFILES_ACTIVE:}
  flyway:
    enabled: true
---
spring:
  config:
    activate:
      on-profile: testdata
  jpa:
    hibernate:
      ddl-auto: validate
logging:
  level:
    com.example.demo.service.TestDataGenerator: DEBUG
```

- [ ] **Step 2: Verify by running with profile**

Run: `./mvnw spring-boot:run -Dspring-boot.run.profiles=testdata`
Expected: Application starts, test data generated, logs show progress

- [ ] **Step 3: Commit**

```bash
git add backend/src/main/resources/application.yml
git commit -m "config: add testdata profile for automatic test data seeding"
```

---

### Task 4: Add Maven Profile for Easy Test Data Generation

**Files:**
- Modify: `backend/pom.xml`

**Interfaces:**
- Consumes: Maven build configuration
- Produces: `mvn spring-boot:run -Ptestdata` command

- [ ] **Step 1: Add testdata profile to pom.xml**

```xml
<profile>
    <id>testdata</id>
    <properties>
        <spring.profiles.active>testdata</spring.profiles.active>
    </properties>
</profile>
```

- [ ] **Step 2: Verify**

Run: `./mvnw spring-boot:run -Ptestdata`
Expected: Runs with testdata profile active

- [ ] **Step 3: Commit**

```bash
git add backend/pom.xml
git commit -m "build: add testdata maven profile for easy test data generation"
```

---

### Task 5: Create Comprehensive Integration Test

**Files:**
- Create: `backend/src/test/java/com/example/demo/service/TestDataGeneratorIntegrationTest.java`

**Interfaces:**
- Consumes: TestDataGenerator, all repositories
- Produces: Verified test data state

- [ ] **Step 1: Write integration test**

```java
@SpringBootTest
@ActiveProfiles("test")
class TestDataGeneratorIntegrationTest {
    
    @Autowired TestDataGenerator generator;
    @Autowired CategorieProfilRepository catRepo;
    @Autowired AuteurRepository auteurRepo;
    @Autowired OuvrageRepository ouvrageRepo;
    @Autowired ExemplaireRepository exemplaireRepo;
    @Autowired AdherentRepository adherentRepo;
    @Autowired EmpruntRepository empruntRepo;
    @Autowired ReservationRepository reservationRepo;
    
    @Test
    @Transactional
    void generateCreatesCompleteDataset() {
        generator.generate();
        
        // Categories
        assertThat(catRepo.findAll()).hasSize(3);
        
        // Authors
        assertThat(auteurRepo.count()).isGreaterThanOrEqualTo(20);
        
        // Books
        assertThat(ouvrageRepo.count()).isGreaterThanOrEqualTo(50);
        
        // Copies
        assertThat(exemplaireRepo.count()).isGreaterThanOrEqualTo(100);
        
        // Members
        assertThat(adherentRepo.count()).isGreaterThanOrEqualTo(50);
        
        // Loans - some active, some returned, some overdue
        long activeLoans = empruntRepo.countByStatutEmprunt(StatutEmprunt.EN_COURS);
        long overdueLoans = empruntRepo.findAll().stream()
            .filter(e -> e.getDateRetourPrevue().isBefore(LocalDateTime.now()) 
                      && e.getStatutEmprunt() == StatutEmprunt.EN_COURS)
            .count();
        assertThat(activeLoans).isGreaterThan(10);
        assertThat(overdueLoans).isGreaterThan(5);
        
        // Reservations - various states
        assertThat(reservationRepo.count()).isGreaterThan(20);
    }
}
```

- [ ] **Step 2: Run test**

Run: `./mvnw test -Dtest=TestDataGeneratorIntegrationTest`
Expected: PASS

- [ ] **Step 3: Commit**

```bash
git add backend/src/test/java/com/example/demo/service/TestDataGeneratorIntegrationTest.java
git commit -m "test: add integration test for test data generation"
```

---

### Task 6: Create Manual Trigger Endpoint (Optional)

**Files:**
- Create: `backend/src/main/java/com/example/demo/web/TestDataController.java`

**Interfaces:**
- Consumes: TestDataGenerator
- Produces: REST endpoint POST /api/admin/test-data/generate

- [ ] **Step 1: Implement controller**

```java
@RestController
@RequestMapping("/api/admin/test-data")
@PreAuthorize("hasAuthority('GERER_CONFIGURATION')")
public class TestDataController {
    
    @PostMapping("/generate")
    public ResponseEntity<Map<String, Object>> generate() {
        generator.generate();
        return ResponseEntity.ok(Map.of("status", "success", "message", "Test data generated"));
    }
}
```

- [ ] **Step 2: Test manually**

Run app, call POST /api/admin/test-data/generate with admin token
Expected: Data generated, success response

- [ ] **Step 3: Commit**

```bash
git add backend/src/main/java/com/example/demo/web/TestDataController.java
git commit -m "feat: add admin endpoint to manually trigger test data generation"
```

---

### Task 7: Verify Frontend Displays Data Correctly

**Files:**
- No new files — verify existing frontend pages

**Interfaces:**
- Consumes: Backend API with test data
- Produces: Visual confirmation

- [ ] **Step 1: Start backend with test data**

Run: `./mvnw spring-boot:run -Ptestdata`

- [ ] **Step 2: Start frontend**

Run: `cd frontend && npm run dev`

- [ ] **Step 3: Verify pages**

Navigate to each page and verify data displays:
- Dashboard: KPIs show realistic numbers
- Catalogue: 50+ books with covers, authors, availability
- Exemplaires: 100+ copies with various states
- Adhérents: 50+ members across categories
- Emprunts/Retours: Active loans, overdue loans, return history
- Reservations: Queue with FIFO order, various states
- Administration: Categories, settings, staff accounts

- [ ] **Step 4: Commit (if any frontend adjustments needed)**

```bash
git add frontend/src/pages/*.tsx
git commit -m "fix: adjust frontend for test data display if needed"
```