package com.example.demo.web;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import javax.imageio.ImageIO;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.file.*;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/ouvrages/couvertures")
public class CouvertureController {
    private static final long MAX_SIZE = 5L * 1024 * 1024;
    private final Path directory;

    public CouvertureController(@Value("${app.storage.covers-directory:uploads/covers}") String location) {
        this.directory = Paths.get(location).toAbsolutePath().normalize();
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, String> upload(@RequestParam("file") MultipartFile file) throws IOException {
        if (file.isEmpty() || file.getSize() > MAX_SIZE) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "L’image doit peser au maximum 5 Mo.");
        }
        byte[] bytes = file.getBytes();
        String format;
        try (var input = ImageIO.createImageInputStream(new ByteArrayInputStream(bytes))) {
            var readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) throw new IOException("Format d’image invalide.");
            var reader = readers.next();
            try {
                reader.setInput(input, true, true);
                format = reader.getFormatName().toLowerCase(Locale.ROOT);
                int width = reader.getWidth(0), height = reader.getHeight(0);
                if ((width * (long) height) > 40_000_000L) throw new IOException("Dimensions d’image trop grandes.");
            } finally { reader.dispose(); }
        } catch (IOException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Seules les images JPEG ou PNG valides sont acceptées.");
        }
        String extension = switch (format) { case "jpeg", "jpg" -> "jpg"; case "png" -> "png"; default -> null; };
        if (extension == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Seules les images JPEG ou PNG sont acceptées.");
        Files.createDirectories(directory);
        String filename = UUID.randomUUID() + "." + extension;
        Files.write(directory.resolve(filename), bytes, StandardOpenOption.CREATE_NEW);
        return Map.of("url", "/api/ouvrages/couvertures/" + filename);
    }

    @GetMapping(value = "/{filename:.+}")
    public ResponseEntity<Resource> afficher(@PathVariable String filename) {
        if (!filename.matches("[0-9a-fA-F-]{36}\\.(jpg|png)")) return ResponseEntity.notFound().build();
        Path file = directory.resolve(filename).normalize();
        if (!file.startsWith(directory) || !Files.isRegularFile(file)) return ResponseEntity.notFound().build();
        MediaType type = filename.endsWith(".png") ? MediaType.IMAGE_PNG : MediaType.IMAGE_JPEG;
        return ResponseEntity.ok().contentType(type).cacheControl(CacheControl.noCache())
                .header("X-Content-Type-Options", "nosniff").body(new FileSystemResource(file));
    }
}
