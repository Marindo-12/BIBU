package com.example.demo.web;

import com.example.demo.security.PasswordResetService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/auth/password-reset")
@RequiredArgsConstructor
public class PasswordResetController {
    private final PasswordResetService passwordResetService;

    public record DemandeReinitialisation(
            @NotBlank @Email @Size(max = 254) String email
    ) {}

    public record ConfirmationReinitialisation(
            @NotBlank @Size(max = 100) String token,
            @NotBlank @Size(min = 12, max = 72) String nouveauMotDePasse
    ) {}

    @PostMapping("/request")
    public Map<String, String> demander(@Valid @RequestBody DemandeReinitialisation request) {
        passwordResetService.demanderReinitialisation(request.email());
        return Map.of("message",
                "Si un compte est associé à cette adresse, un lien de réinitialisation sera envoyé par e-mail.");
    }

    @PostMapping("/confirm")
    public Map<String, String> confirmer(@Valid @RequestBody ConfirmationReinitialisation request) {
        passwordResetService.reinitialiserMotDePasse(request.token(), request.nouveauMotDePasse());
        return Map.of("message", "Votre mot de passe a été modifié. Vous pouvez maintenant vous connecter.");
    }
}
