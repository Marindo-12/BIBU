# Password Reset with Admin Approval - Design Document

## Intent & Why
Implement a secure password reset flow where users request a reset via email, an admin reviews and approves the request, then the user receives a secure reset link to set a new password. This adds an admin gate for security-sensitive password changes.

## Goals
- Users can request password reset via email (public endpoint)
- Admins can view, approve, or reject pending reset requests
- Approved requests generate a secure, time-limited reset token (1 hour)
- Users access a reset password page via email link
- Users submit new password (min 12 chars) to complete reset
- Audit trail of all reset requests and actions

## Non-Goals
- Self-service reset without admin approval
- SMS or alternative delivery methods
- Password history / reuse prevention (can be added later)

## Anti-Goals
- No token exposure in URLs/logs beyond the email link
- No bypass of admin approval
- No infinite token validity

## Constraints
- Existing: EmailOtpService for sending emails, JwtUtil for tokens, BCrypt for hashing
- Existing: Role-based auth (ADMIN, BIBLIOTHECAIRE, ADHERENT) with privileges
- Existing: Utilisateur entity with email, identifiant, motDePasseHash
- DB: MySQL, JPA/Hibernate

## Approach Selected: Admin-Approved Reset Requests (Approach 1)

**Why:** Matches requirements exactly, provides admin UI, audit trail, secure token flow.

**Alternatives considered:**
- Approach 2 (self-service): Rejected - doesn't require admin approval
- Approach 3 (admin acts via email links): Rejected - less secure, no admin UI

## Design

### Data Model

**New Entity: `PasswordResetRequest`**
```java
@Entity @Table(name = "password_reset_request")
public class PasswordResetRequest {
    @Id @GeneratedValue
    private Integer id;

    @ManyToOne @JoinColumn(name = "id_utilisateur")
    private Utilisateur utilisateur;  // user who requested

    @Column(name = "email_utilise", nullable = false)
    private String emailUtilise;      // email at time of request

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ResetStatus statut = ResetStatus.EN_ATTENTE; // EN_ATTENTE, APPROUVEE, REJETEE, EXPIREE, UTILISEE

    @Column(name = "date_demande", nullable = false)
    private LocalDateTime dateDemande;

    @Column(name = "date_traitement")
    private LocalDateTime dateTraitement;

    @ManyToOne @JoinColumn(name = "id_admin_traiteur")
    private Utilisateur adminTraiteur; // admin who approved/rejected

    @Column(name = "token_reset", length = 512)
    private String tokenReset;         // JWT token for reset (only when approved)

    @Column(name = "token_expire_le")
    private LocalDateTime tokenExpireLe;

    @Column(name = "motif_rejet")
    private String motifRejet;         // optional rejection reason
}
```

**Enum: `ResetStatus`** - EN_ATTENTE, APPROUVEE, REJETEE, EXPIREE, UTILISEE

### API Endpoints

#### Public (no auth)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/forgot-password` | Request password reset (email in body) |
| GET | `/api/auth/reset-password/validate?token=xxx` | Validate reset token |
| POST | `/api/auth/reset-password` | Submit new password with token |

#### Admin (requires ADMIN role + PERM_GERER_COMPTES)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/admin/password-reset-requests` | List all requests (filter by status) |
| POST | `/api/admin/password-reset-requests/{id}/approve` | Approve request → sends reset email |
| POST | `/api/admin/password-reset-requests/{id}/reject` | Reject request with reason |

### Token Design
- JWT token with claims: `sub` (user id), `type: "PASSWORD_RESET"`, `email`, `exp` (1 hour)
- Signed with existing JWT secret
- Single-use: marked UTILISEE after successful reset

### Email Templates
1. **To user (request received):** "Your password reset request has been received and is pending admin approval."
2. **To user (approved):** Contains reset link: `https://app.bibu.local/reset-password?token=xxx`
3. **To user (rejected):** "Your password reset request was rejected. Reason: [motif]"
4. **To admins (optional notification):** New pending request notification

### Frontend Reset Page
- Route: `/reset-password?token=xxx`
- Validates token via `GET /api/auth/reset-password/validate`
- Form: new password (min 12), confirm password
- Submits to `POST /api/auth/reset-password`
- Shows success/error states

### Security Considerations
- Rate limiting on `/forgot-password` (max 3 requests/hour per email)
- Token invalidated on: use, expiry, password change via other means
- Admin actions audited (who approved/rejected, when)
- Tokens not logged

## Implementation Order
1. Database migration (entity + table)
2. Repository & Entity
3. Service layer (PasswordResetService)
4. AuthController additions (public endpoints)
5. AdminController additions (admin endpoints)
6. Email template methods in EmailOtpService (or new service)
7. SecurityConfig: permit public endpoints
8. Frontend reset page
9. Tests