package com.example.demo.service;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import org.springframework.stereotype.Service;

@Service
public class ExternalBookSearchService {

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();
    private final ObjectMapper objectMapper;

    public ExternalBookSearchService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public record ExternalBook(
            String isbn,
            String title,
            Integer publicationYear,
            String language,
            String publisher,
            String authors,
            String subject,
            String coverUrl
    ) {}

    public List<ExternalBook> search(String query, int limit) throws Exception {
        if (query == null || query.isBlank()) {
            return List.of();
        }
        int safeLimit = Math.max(1, Math.min(limit, 20));
        String encoded = URLEncoder.encode(query.trim(), StandardCharsets.UTF_8);
        URI uri = URI.create("https://openlibrary.org/search.json?q=" + encoded
                + "&limit=" + safeLimit + "&fields=title,author_name,isbn,first_publish_year,publisher,language,subject,cover_i");

        HttpRequest request = HttpRequest.newBuilder(uri)
                .timeout(Duration.ofSeconds(15))
                .header("Accept", "application/json")
                .GET()
                .build();
        HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            throw new IllegalStateException("L'API Open Library a répondu avec le statut " + response.statusCode());
        }

        JsonNode root = objectMapper.readTree(response.body());
        JsonNode docs = root.get("docs");
        if (docs == null || !docs.isArray()) {
            return List.of();
        }

        List<ExternalBook> results = new ArrayList<>();
        for (JsonNode doc : docs) {
            String isbn = firstText(doc.get("isbn"));
            if (isbn.isBlank()) {
                continue;
            }
            results.add(new ExternalBook(
                    isbn,
                    text(doc.get("title")),
                    integer(doc.get("first_publish_year")),
                    firstText(doc.get("language")).toUpperCase(Locale.ROOT),
                    firstText(doc.get("publisher")),
                    firstText(doc.get("author_name")),
                    firstText(doc.get("subject")),
                    doc.hasNonNull("cover_i")
                            ? "https://covers.openlibrary.org/b/id/" + doc.get("cover_i").asLong() + "-L.jpg"
                            : null
            ));
        }
        return results;
    }

    private static String text(JsonNode node) {
        return node == null || node.isNull() ? "" : node.asText();
    }

    private static String firstText(JsonNode node) {
        if (node == null || node.isNull()) {
            return "";
        }
        if (node.isArray() && node.size() > 0) {
            return node.get(0).asText();
        }
        return node.asText();
    }

    private static Integer integer(JsonNode node) {
        if (node == null || node.isNull()) {
            return null;
        }
        return node.asInt();
    }
}
