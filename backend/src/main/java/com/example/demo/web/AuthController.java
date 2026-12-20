package com.example.demo.web;

import com.example.demo.entity.RoleUtilisateur;
import com.example.demo.entity.Utilisateur;
import com.example.demo.entity.PrivilegeUtilisateur;
import com.example.demo.security.EmailCodeException;
import com.example.demo.security.EmailOtpService;
import com.example.demo.security.AppareilFiableService;
import com.example.demo.security.JwtUtil;
import com.example.demo.security.LoginAttemptService;
import com.example.demo.repository.UtilisateurRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.Authentication;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.List;
@RestController
@RequestMapping("/api/auth")
@Validated
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final JwtUtil jwtUtil;
    private final UtilisateurRepository utilisateurRepository;
    private final EmailOtpService emailOtpService;
    private final AppareilFiableService appareilFiableService;
    private final LoginAttemptService loginAttemptService;

    public AuthController(AuthenticationManager authenticationManager,
                          JwtUtil jwtUtil,
                          UtilisateurRepository utilisateurRepository,
                          EmailOtpService emailOtpService,
                          AppareilFiableService appareilFiableService,
                          LoginAttemptService loginAttemptService) {
        this.authenticationManager = authenticationManager;
        this.jwtUtil = jwtUtil;
        this.utilisateurRepository = utilisateurRepository;
        this.emailOtpService = emailOtpService;
        this.appareilFiableService = appareilFiableService;
        this.loginAttemptService = loginAttemptService;
    }

    public record LoginRequest(
            @NotBlank String identifiant,
            @NotBlank String password,
            String trustedDeviceToken
    ) {}

    public record LoginResponse(
            String token,
            RoleUtilisateur role,
            boolean configuration2faRequise,
            boolean verification2faRequise,
            UserInfo utilisateur,
            String trustedDeviceToken
    ) {}

    public record VerifyTwoFactorRequest(@NotBlank String code, boolean rememberDevice) {}

    public record UserInfo(
            Integer id,
            String identifiant,
            String nom,
            String prenom,
            String email,
            RoleUtilisateur role,
            Integer adherentId,
            String categorie,
            List<PrivilegeUtilisateur> privileges
    ) {}

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request) {
        String messageEchec = "Identifiant ou mot de passe invalide. Après 5 échecs, réessayez dans 30 minutes.";
        if (!loginAttemptService.autoriserTentative(request.identifiant())) {
            return ResponseEntity.status(401).body(Map.of("error", messageEchec));
        }
        try {
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.identifiant(), request.password())
            );
            Utilisateur utilisateur = (Utilisateur) authentication.getPrincipal();
            loginAttemptService.reinitialiserApresSucces(utilisateur.getId());
            if (appareilFiableService.estFiable(utilisateur.getId(), request.trustedDeviceToken())) {
                return ResponseEntity.ok(new LoginResponse(
                        jwtUtil.generateAuthenticationToken(utilisateur.getIdentifiant(), utilisateur.getRole()),
                        utilisateur.getRole(), false, false, toUserInfo(utilisateur), null
                ));
            }
            emailOtpService.envoyerCode(utilisateur);
            return ResponseEntity.ok(new LoginResponse(
                    jwtUtil.generatePreAuthenticationToken(utilisateur.getIdentifiant()),
                    utilisateur.getRole(),
                    false,
                    true,
                    toUserInfo(utilisateur),
                    null
            ));
        } catch (EmailCodeException e) {
            return ResponseEntity.status(e.getStatus()).body(Map.of("error", e.getMessage()));
        } catch (AuthenticationException e) {
            loginAttemptService.enregistrerEchec(request.identifiant());
            return ResponseEntity.status(401).body(Map.of("error", messageEchec));
        }
    }

    @PostMapping("/verify-2fa")
    public ResponseEntity<?> verifyTwoFactor(Authentication authentication,
                                             @Valid @RequestBody VerifyTwoFactorRequest request) {
        if (authentication == null || !(authentication.getPrincipal() instanceof Utilisateur utilisateur)) {
            return ResponseEntity.status(401).build();
        }
        try {
            emailOtpService.verifierCode(utilisateur, request.code());
        } catch (EmailCodeException e) {
            return ResponseEntity.status(e.getStatus()).body(Map.of("error", e.getMessage()));
        }
        String trustedDeviceToken = request.rememberDevice()
                ? appareilFiableService.memoriser(utilisateur.getId()) : null;
        return ResponseEntity.ok(new LoginResponse(
                jwtUtil.generateAuthenticationToken(utilisateur.getIdentifiant(), utilisateur.getRole()),
                utilisateur.getRole(),
                false,
                false,
                toUserInfo(utilisateur),
                trustedDeviceToken
        ));
    }

    @PostMapping("/resend-2fa")
    public ResponseEntity<?> resendTwoFactor(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof Utilisateur utilisateur)) {
            return ResponseEntity.status(401).build();
        }
        try {
            emailOtpService.envoyerCode(utilisateur);
            return ResponseEntity.ok(Map.of("message", "Un nouveau code a été envoyé par e-mail."));
        } catch (EmailCodeException e) {
            return ResponseEntity.status(e.getStatus()).body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/me")
    public ResponseEntity<?> me(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof Utilisateur utilisateur)) {
            return ResponseEntity.status(401).build();
        }
        return ResponseEntity.ok(toUserInfo(utilisateur));
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logout() {
        return ResponseEntity.ok(Map.of("message", "Déconnexion réussie"));
    }

    private UserInfo toUserInfo(Utilisateur utilisateur) {
        return new UserInfo(
                utilisateur.getId(),
                utilisateur.getIdentifiant(),
                utilisateur.getNom(),
                utilisateur.getPrenom(),
                utilisateur.getEmail(),
                utilisateur.getRole(),
                utilisateur.getAdherent() != null ? utilisateur.getAdherent().getId() : null,
                utilisateur.getAdherent() != null && utilisateur.getAdherent().getCategorie() != null
                        ? utilisateur.getAdherent().getCategorie().getNomCategorie()
                        : utilisateur.getRole().name(),
                utilisateur.getPrivileges().stream().toList()
        );
    }
}
