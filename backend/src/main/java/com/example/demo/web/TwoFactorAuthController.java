package com.example.demo.web;

import com.example.demo.entity.Utilisateur;
import com.example.demo.repository.UtilisateurRepository;
import com.example.demo.security.TotpUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/2fa")
@RequiredArgsConstructor
public class TwoFactorAuthController {
    private final UtilisateurRepository utilisateurRepository;
    private final TotpUtil totpUtil;

    public record SetupResponse(String secret, String qrCodeBase64, String qrCodeUrl) {}

    @GetMapping("/setup")
    public ResponseEntity<?> setup(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof Utilisateur utilisateur)) {
            return ResponseEntity.status(401).build();
        }
        if (utilisateur.isDeuxFacteursActifs()) {
            return ResponseEntity.badRequest().body(Map.of("error", "La 2FA est déjà activée"));
        }

        if (utilisateur.getSecret2fa() == null || utilisateur.getSecret2fa().isBlank()) {
            utilisateur.setSecret2fa(totpUtil.generateSecret());
            utilisateurRepository.save(utilisateur);
        }
        String secret = utilisateur.getSecret2fa();
        String issuer = "BIBU";
        String qrCodeUrl = totpUtil.generateQrCodeUrl(secret, utilisateur.getIdentifiant(), issuer);
        String qrCodeBase64 = totpUtil.generateQrCodeBase64(secret, utilisateur.getIdentifiant(), issuer);
        return ResponseEntity.ok(new SetupResponse(secret, qrCodeBase64, qrCodeUrl));
    }

    @GetMapping("/status")
    public ResponseEntity<?> status(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof Utilisateur utilisateur)) {
            return ResponseEntity.status(401).build();
        }
        return ResponseEntity.ok(Map.of("enabled", utilisateur.isDeuxFacteursActifs()));
    }
}
