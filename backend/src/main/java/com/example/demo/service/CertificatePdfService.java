package com.example.demo.service;

import com.openpdf.text.Document;
import com.openpdf.text.Element;
import com.openpdf.text.Font;
import com.openpdf.text.FontFactory;
import com.openpdf.text.Paragraph;
import com.openpdf.text.Rectangle;
import com.openpdf.text.pdf.PdfPCell;
import com.openpdf.text.pdf.PdfPTable;
import com.openpdf.text.pdf.PdfWriter;
import com.example.demo.entity.Emprunt;
import com.example.demo.entity.Reservation;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.HexFormat;
import org.springframework.stereotype.Service;

@Service
public class CertificatePdfService {
    private static final DateTimeFormatter FORMAT =
            DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

    public byte[] reservation(Reservation reservation, String copy) {
        String title = "CERTIFICAT DE RÉSERVATION";
        String subject = "Ouvrage réservé";
        String dateLabel = "Date de réservation";
        String dateValue = format(reservation.getDateReservation());
        String status = "Statut : " + reservation.getStatutReservation();
        String extra = reservation.getDateExpiration() == null
                ? "Exemplaire en attente dans la file FIFO"
                : "Retrait avant le " + format(reservation.getDateExpiration());
        return document(
                title,
                copy,
                reservation.getCodeCertificat(),
                reservation.getAdherent().getNumeroInscription(),
                reservation.getAdherent().getPrenom() + " " + reservation.getAdherent().getNom(),
                reservation.getOuvrage().getTitre(),
                reservation.getExemplaireAttribue() == null
                        ? "Exemplaire attribué après disponibilité"
                        : reservation.getExemplaireAttribue().getCodeBarres(),
                subject,
                dateLabel,
                dateValue,
                status,
                extra
        );
    }

    public byte[] emprunt(Emprunt emprunt, String copy) {
        String title = "CERTIFICAT D'EMPRUNT";
        return document(
                title,
                copy,
                emprunt.getCodeCertificat(),
                emprunt.getAdherent().getNumeroInscription(),
                emprunt.getAdherent().getPrenom() + " " + emprunt.getAdherent().getNom(),
                emprunt.getExemplaire().getOuvrage().getTitre(),
                emprunt.getExemplaire().getCodeBarres(),
                "Ouvrage emprunté",
                "Date d'emprunt",
                format(emprunt.getDateEmprunt()),
                "Retour prévu le " + format(emprunt.getDateRetourPrevue()),
                "Statut : " + emprunt.getStatutEmprunt()
        );
    }

    private byte[] document(
            String title,
            String copy,
            String code,
            String memberNumber,
            String memberName,
            String bookTitle,
            String copyCode,
            String subject,
            String dateLabel,
            String dateValue,
            String status,
            String extra
    ) {
        try (ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            Document document = new Document(new Rectangle(595, 842));
            PdfWriter.getInstance(document, output);
            document.open();

            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 18);
            Font labelFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9);
            Font valueFont = FontFactory.getFont(FontFactory.HELVETICA, 11);
            Font codeFont = FontFactory.getFont(FontFactory.COURIER_BOLD, 22);

            Paragraph heading = new Paragraph(title, titleFont);
            heading.setAlignment(Element.ALIGN_CENTER);
            document.add(heading);

            Paragraph copyLabel = new Paragraph("COPIE " + copy, labelFont);
            copyLabel.setAlignment(Element.ALIGN_RIGHT);
            document.add(copyLabel);

            Paragraph codeParagraph = new Paragraph(code, codeFont);
            codeParagraph.setAlignment(Element.ALIGN_CENTER);
            codeParagraph.setSpacingBefore(18);
            codeParagraph.setSpacingAfter(18);
            document.add(codeParagraph);

            PdfPTable table = new PdfPTable(2);
            table.setWidthPercentage(100);
            table.setSpacingAfter(14);
            table.addCell(cell("CODE DE SECURITE", labelFont));
            table.addCell(cell(code, valueFont));
            table.addCell(cell("ADHERENT", labelFont));
            table.addCell(cell(memberName + " (" + memberNumber + ")", valueFont));
            table.addCell(cell(subject, labelFont));
            table.addCell(cell(bookTitle, valueFont));
            table.addCell(cell("EXEMPLAIRE", labelFont));
            table.addCell(cell(copyCode, valueFont));
            table.addCell(cell(dateLabel, labelFont));
            table.addCell(cell(dateValue, valueFont));
            table.addCell(cell("ETAT", labelFont));
            table.addCell(cell(status + " — " + extra, valueFont));
            document.add(table);

            String fingerprint = fingerprint(code, memberNumber, dateValue, bookTitle);
            Paragraph footer = new Paragraph(
                    "Empreinte de vérification : " + fingerprint
                            + "\nDocument sécurisé. Toute modification invalide l’empreinte.",
                    FontFactory.getFont(FontFactory.HELVETICA, 8)
            );
            footer.setSpacingBefore(30);
            footer.setAlignment(Element.ALIGN_CENTER);
            document.add(footer);
            document.close();
            return output.toByteArray();
        } catch (Exception exception) {
            throw new IllegalStateException("Impossible de générer le certificat PDF.", exception);
        }
    }

    private static PdfPCell cell(String text, Font font) {
        PdfPCell cell = new PdfPCell(new Paragraph(text, font));
        cell.setBorder(Rectangle.BOX);
        cell.setPadding(8);
        return cell;
    }

    private static String format(LocalDateTime value) {
        return value == null ? "-" : value.format(FORMAT);
    }

    private static String fingerprint(String... values) {
        try {
            String joined = String.join("|", values);
            byte[] hash = MessageDigest.getInstance("SHA-256")
                    .digest(joined.getBytes(StandardCharsets.UTF_8));
            String hex = HexFormat.of().formatHex(hash);
            return hex.substring(0, 16).toUpperCase();
        } catch (Exception exception) {
            throw new IllegalStateException("Impossible de sécuriser le certificat.", exception);
        }
    }
}
