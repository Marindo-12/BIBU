package com.example.demo.web;

import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class CatalogueController {

    public record OuvrageResume(int id, String titre, int total, List<String> codesDisponibles) {}
    public record AdherentResume(int id, String nom, String prenom, String numero) {}

    private final JdbcClient jdbc;

    @GetMapping("/ouvrages")
    public List<OuvrageResume> ouvrages() {
        return jdbc.sql("""
                SELECT o.id_ouvrage, o.titre, COUNT(e.id_exemplaire) AS total,
                       GROUP_CONCAT(CASE WHEN e.statut_exemplaire = 'DISPONIBLE' AND e.etat <> 'DETERIORE'
                                    THEN e.code_barres END ORDER BY e.code_barres) AS codes
                FROM ouvrage o LEFT JOIN exemplaire e ON e.id_ouvrage = o.id_ouvrage
                GROUP BY o.id_ouvrage, o.titre
                ORDER BY o.titre
                """)
                .query((rs, i) -> {
                    String codes = rs.getString("codes");
                    return new OuvrageResume(rs.getInt("id_ouvrage"), rs.getString("titre"),
                            rs.getInt("total"), codes == null ? List.of() : List.of(codes.split(",")));
                })
                .list();
    }

    @GetMapping("/adherents")
    public List<AdherentResume> adherents() {
        return jdbc.sql("""
                SELECT id_adherent, nom, prenom, numero_inscription FROM adherent
                WHERE statut_adherent = 'ACTIF' ORDER BY nom, prenom
                """)
                .query((rs, i) -> new AdherentResume(rs.getInt(1), rs.getString(2),
                        rs.getString(3), rs.getString(4)))
                .list();
    }
}
