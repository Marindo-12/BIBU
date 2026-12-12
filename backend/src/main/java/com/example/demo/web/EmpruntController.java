package com.example.demo.web;

import com.example.demo.service.EmpruntResultat;
import com.example.demo.service.EmpruntService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/emprunts")
@RequiredArgsConstructor
public class EmpruntController {

    public record DemandeEmprunt(@NotNull Integer idAdherent, @NotBlank String codeBarres) {}

    private final EmpruntService service;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public EmpruntResultat emprunter(@Valid @RequestBody DemandeEmprunt demande) {
        return service.emprunter(demande.idAdherent(), demande.codeBarres());
    }

    @PostMapping("/{id}/retour")
    public EmpruntResultat retourner(@PathVariable("id") Integer id) {
        return service.retourner(id);
    }
}
