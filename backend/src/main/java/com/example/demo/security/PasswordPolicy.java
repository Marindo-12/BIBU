package com.example.demo.security;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;

@Component
public class PasswordPolicy {
    private static final String MESSAGE =
            "Le mot de passe doit contenir au moins 12 caractères, une majuscule, une minuscule, un chiffre et un caractère spécial.";

    public boolean estValide(String password) {
        if (password == null || password.length() < 12 || password.length() > 72
                || password.getBytes(StandardCharsets.UTF_8).length > 72) {
            return false;
        }
        boolean majuscule = password.chars().anyMatch(Character::isUpperCase);
        boolean minuscule = password.chars().anyMatch(Character::isLowerCase);
        boolean chiffre = password.chars().anyMatch(Character::isDigit);
        boolean special = password.chars().anyMatch(caractere -> !Character.isLetterOrDigit(caractere));
        return majuscule && minuscule && chiffre && special;
    }

    public void verifier(String password) {
        if (!estValide(password)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, MESSAGE);
        }
    }

    public String message() {
        return MESSAGE;
    }
}
