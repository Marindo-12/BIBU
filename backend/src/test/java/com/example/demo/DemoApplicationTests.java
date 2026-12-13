package com.example.demo;

import com.example.demo.repository.AuteurRepository;
import com.example.demo.repository.EcrireRepository;
import com.example.demo.repository.ExemplaireRepository;
import com.example.demo.repository.OuvrageRepository;
import com.example.demo.entity.RoleUtilisateur;
import com.example.demo.entity.Utilisateur;
import com.example.demo.repository.UtilisateurRepository;
import com.example.demo.security.JwtUtil;
import com.example.demo.security.EmailOtpService;
import com.example.demo.service.ImportOuvrageService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class DemoApplicationTests {

	@Autowired
	private ImportOuvrageService importOuvrageService;

	@Autowired
	private ObjectMapper objectMapper;

	@Autowired
	private OuvrageRepository ouvrageRepository;

	@Autowired
	private AuteurRepository auteurRepository;

	@Autowired
	private EcrireRepository ecrireRepository;

	@Autowired
	private ExemplaireRepository exemplaireRepository;

	@Autowired
	private UtilisateurRepository utilisateurRepository;

	@Autowired
	private JwtUtil jwtUtil;

	@LocalServerPort
	private int port;

	@MockitoBean
	private EmailOtpService emailOtpService;

	@Test
	void contextLoads() {
	}

	@Test
	@Transactional
	void importsBooksWithAuthorsLinksAndCopies() {
		var auteur = new ImportOuvrageService.ImportAuteur(
				"Dupont", "Jean", "Française", LocalDate.of(1980, 5, 12),
				null, "Auteur spécialisé en informatique.", null);
		var exemplaire = new ImportOuvrageService.ImportExemplaire(
				"IT-IMPORT-001", "neuf", "RAY-A01", LocalDate.of(2026, 1, 15),
				new BigDecimal("250.00"), "disponible");
		var ouvrage = new ImportOuvrageService.ImportOuvrage(
				"9782100821234", "Architecture des systèmes informatiques",
				"Conception et organisation", "2e édition", 2024, "Français",
				"Dunod", "Introduction à l'architecture informatique.",
				"Informatique", "004.2", List.of(auteur), List.of(exemplaire));

		ImportOuvrageService.RapportImportation rapport = importOuvrageService.importer(
				new ImportOuvrageService.ImportOuvragesRequest(List.of(ouvrage)));

		assertEquals(1, rapport.ouvragesImportes());
		assertEquals(1, rapport.auteursCrees());
		assertEquals(0, rapport.auteursReutilises());
		assertEquals(1, rapport.exemplairesCrees());
		assertEquals(1, ouvrageRepository.count());
		assertEquals(1, auteurRepository.count());
		assertEquals(1, ecrireRepository.count());
		assertEquals(1, exemplaireRepository.count());
	}

	@Test
	void acceptsDictionaryFieldNamesInSnakeCase() throws Exception {
		String json = """
				{"ouvrages":[{"titre":"Livre","sous_titre":"Sous-titre","annee_publication":2024,
				"auteurs":[{"nom_auteur":"Dupont","date_naissance":"1980-05-12"}],
				"exemplaires":[{"code_barres":"EX-JSON-001","etat":"abîmé","rayon":"R1",
				"date_acquisition":"2026-01-15","statut_exemplaire":"disponible"}]}]}
				""";

		ImportOuvrageService.ImportOuvragesRequest request = objectMapper.readValue(
				json, ImportOuvrageService.ImportOuvragesRequest.class);

		assertEquals("Sous-titre", request.ouvrages().get(0).sousTitre());
		assertEquals("Dupont", request.ouvrages().get(0).auteurs().get(0).nomAuteur());
		assertEquals(LocalDate.of(1980, 5, 12), request.ouvrages().get(0).auteurs().get(0).dateNaissance());
		assertEquals("EX-JSON-001", request.ouvrages().get(0).exemplaires().get(0).codeBarres());
	}

	@Test
	void acceptsPreAuthenticationTokenForEmailCodeVerification() throws Exception {
		String identifiant = "test-preauth-" + UUID.randomUUID();
		Utilisateur utilisateur = new Utilisateur();
		utilisateur.setIdentifiant(identifiant);
		utilisateur.setEmail("preauth@example.test");
		utilisateur.setNom("Test");
		utilisateur.setPrenom("Preauth");
		utilisateur.setMotDePasseHash("unused-test-hash");
		utilisateur.setRole(RoleUtilisateur.BIBLIOTHECAIRE);
		utilisateur.setActif(true);
		utilisateurRepository.save(utilisateur);

		String token = jwtUtil.generatePreAuthenticationToken(identifiant);
		HttpRequest request = HttpRequest.newBuilder()
				.uri(URI.create("http://localhost:" + port + "/api/auth/verify-2fa"))
				.header("Authorization", "Bearer " + token)
				.header("Content-Type", "application/json")
				.POST(HttpRequest.BodyPublishers.ofString("{\"code\":\"123456\"}"))
				.build();
		HttpResponse<String> response = HttpClient.newHttpClient()
				.send(request, HttpResponse.BodyHandlers.ofString());

		assertEquals(200, response.statusCode());
		assertTrue(response.body().contains("\"role\":\"BIBLIOTHECAIRE\""));
	}
}
