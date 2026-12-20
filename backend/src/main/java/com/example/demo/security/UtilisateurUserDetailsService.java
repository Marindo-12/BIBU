package com.example.demo.security;

import com.example.demo.repository.UtilisateurRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class UtilisateurUserDetailsService implements UserDetailsService {
    private final UtilisateurRepository utilisateurRepository;
    private final JdbcClient jdbc;

    public java.util.Set<com.example.demo.entity.PrivilegeUtilisateur> loadPrivileges(Integer utilisateurId) {
        return new java.util.HashSet<>(jdbc.sql("SELECT privilege FROM utilisateur_privilege WHERE id_utilisateur = :id")
                .param("id", utilisateurId)
                .query((rs, row) -> com.example.demo.entity.PrivilegeUtilisateur.valueOf(rs.getString("privilege")))
                .list());
    }

    @Override
    public UserDetails loadUserByUsername(String identifiant) throws UsernameNotFoundException {
        var utilisateur = utilisateurRepository.findByIdentifiantIgnoreCaseOrEmailIgnoreCase(identifiant, identifiant)
                .orElseThrow(() -> new UsernameNotFoundException("Compte introuvable"));
        utilisateur.setPrivileges(loadPrivileges(utilisateur.getId()));
        return utilisateur;
    }
}
