package com.example.demo.web;

import com.example.demo.entity.Auteur;
import com.example.demo.entity.RoleAuteur;
import com.example.demo.repository.AuteurRepository;
import com.example.demo.repository.EcrireRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/auteurs")
@RequiredArgsConstructor
public class AuteurController {

    private final AuteurRepository auteurRepository;
    private final EcrireRepository ecrireRepository;
    private final JdbcClient jdbc;

    public record AuteurDTO(
            Integer id,
            String nomAuteur,
            String prenomAuteur,
            String nationalite,
            Integer anneeNaissance,
            Integer anneeDeces,
            String biographie,
            Integer nbOuvrages,
            List<String> roles
    ) {}

    public record CreateAuteurRequest(
            @NotBlank @Size(max = 100) String nomAuteur,
            @Size(max = 100) String prenomAuteur,
            @Size(max = 50) String nationalite,
            Integer anneeNaissance,
            Integer anneeDeces,
            @Size(max = 2000) String biographie
    ) {}

    public record UpdateAuteurRequest(
            String nomAuteur,
            String prenomAuteur,
            String nationalite,
            Integer anneeNaissance,
            Integer anneeDeces,
            String biographie
    ) {}

    @GetMapping
    public List<AuteurDTO> lister() {
        return jdbc.sql("""
                SELECT a.id_auteur, a.nom_auteur, a.prenom_auteur, a.nationalite,
                       a.date_naissance, a.date_deces, a.biographie,
                       COUNT(e.id_ouvrage) AS nb_ouvrages,
                       GROUP_CONCAT(DISTINCT e.role_auteur ORDER BY e.role_auteur) AS roles
                FROM auteur a
                LEFT JOIN ecrire e ON e.id_auteur = a.id_auteur
                GROUP BY a.id_auteur, a.nom_auteur, a.prenom_auteur, a.nationalite,
                         a.date_naissance, a.date_deces, a.biographie
                ORDER BY a.nom_auteur, a.prenom_auteur
                """)
                .query((rs, i) -> new AuteurDTO(
                        rs.getInt("id_auteur"),
                        rs.getString("nom_auteur"),
                        rs.getString("prenom_auteur"),
                        rs.getString("nationalite"),
                        rs.getObject("date_naissance", LocalDate.class) == null
                                ? null : rs.getObject("date_naissance", LocalDate.class).getYear(),
                        rs.getObject("date_deces", LocalDate.class) == null
                                ? null : rs.getObject("date_deces", LocalDate.class).getYear(),
                        rs.getString("biographie"),
                        rs.getInt("nb_ouvrages"),
                        rs.getString("roles") == null ? List.of() : List.of(rs.getString("roles").split(","))
                ))
                .list();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AuteurDTO creer(@Valid @RequestBody CreateAuteurRequest request) {
        Auteur auteur = new Auteur();
        auteur.setNomAuteur(request.nomAuteur());
        auteur.setPrenomAuteur(request.prenomAuteur());
        auteur.setNationalite(request.nationalite());
        auteur.setDateNaissance(request.anneeNaissance() == null ? null : LocalDate.of(request.anneeNaissance(), 1, 1));
        auteur.setDateDeces(request.anneeDeces() == null ? null : LocalDate.of(request.anneeDeces(), 1, 1));
        auteur.setBiographie(request.biographie());

        Auteur saved = auteurRepository.save(auteur);
        return lister().stream()
                .filter(a -> a.id().equals(saved.getId()))
                .findFirst()
                .orElseThrow();
    }

    @PutMapping("/{id}")
    public AuteurDTO modifier(@PathVariable Integer id, @Valid @RequestBody UpdateAuteurRequest request) {
        Auteur auteur = auteurRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Auteur introuvable"));

        if (request.nomAuteur() != null) auteur.setNomAuteur(request.nomAuteur());
        if (request.prenomAuteur() != null) auteur.setPrenomAuteur(request.prenomAuteur());
        if (request.nationalite() != null) auteur.setNationalite(request.nationalite());
        if (request.anneeNaissance() != null) auteur.setDateNaissance(LocalDate.of(request.anneeNaissance(), 1, 1));
        if (request.anneeDeces() != null) auteur.setDateDeces(LocalDate.of(request.anneeDeces(), 1, 1));
        if (request.biographie() != null) auteur.setBiographie(request.biographie());

        Auteur saved = auteurRepository.save(auteur);
        return lister().stream()
                .filter(a -> a.id().equals(saved.getId()))
                .findFirst()
                .orElseThrow();
    }
}