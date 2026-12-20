package com.example.demo.security;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.*;

class PasswordPolicyTest {
    private final PasswordPolicy policy = new PasswordPolicy();

    @Test
    void acceptsLongPasswordWithAllRequiredCharacterClasses() {
        assertTrue(policy.estValide("Securite-Universite-2026!"));
        assertDoesNotThrow(() -> policy.verifier("Securite-Universite-2026!"));
    }

    @Test
    void rejectsPasswordMissingAnyRequiredCharacterClass() {
        assertFalse(policy.estValide("lowercase-password-12!"));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class, () -> policy.verifier("lowercase-password-12!"));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
    }

    @Test
    void enforcesBcryptInputLimitInUtf8Bytes() {
        assertFalse(policy.estValide("É".repeat(37) + "A1!"));
    }
}
