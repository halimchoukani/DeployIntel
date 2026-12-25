package com.example.deployintel.notification.service;

import com.example.deployintel.notification.config.MailProperties;
import jakarta.mail.*;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeBodyPart;
import jakarta.mail.internet.MimeMessage;
import jakarta.mail.internet.MimeMultipart;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class EmailService {

    private final MailProperties mailProperties;

    /**
     * Sends a styled HTML + plain-text notification email to one or more recipients asynchronously.
     * When SMTP is disabled or not configured, logs the email safely so callers never fail.
     */
    @Async
    public void sendToMany(
            Collection<String> recipients,
            String subject,
            String heading,
            String message,
            String ctaLabel,
            String ctaPath
    ) {
        if (recipients == null || recipients.isEmpty()) {
            return;
        }

        List<String> validRecipients = recipients.stream()
                .filter(Objects::nonNull)
                .map(String::trim)
                .filter(e -> !e.isEmpty() && e.contains("@"))
                .distinct()
                .toList();

        if (validRecipients.isEmpty()) {
            return;
        }

        String fullUrl = buildFullUrl(ctaPath);
        String plainText = buildPlainText(heading, message, ctaLabel, fullUrl);
        String htmlBody = buildHtml(heading, message, ctaLabel, fullUrl);

        if (!mailProperties.isEnabled() || mailProperties.getHost() == null || mailProperties.getHost().isBlank()) {
            log.info("[Email:Simulated] to={} | subject=\"{}\" | body=\"{}\"{}",
                    validRecipients,
                    subject,
                    message,
                    fullUrl != null ? " | link=" + fullUrl : "");
            return;
        }

        try {
            Session session = createSession();
            for (String recipient : validRecipients) {
                try {
                    MimeMessage mime = new MimeMessage(session);
                    mime.setFrom(new InternetAddress(mailProperties.getFrom(), "DeployIntel"));
                    mime.setRecipients(Message.RecipientType.TO, InternetAddress.parse(recipient));
                    mime.setSubject(subject, "UTF-8");

                    MimeMultipart multipart = new MimeMultipart("alternative");

                    MimeBodyPart textPart = new MimeBodyPart();
                    textPart.setText(plainText, "UTF-8");
                    multipart.addBodyPart(textPart);

                    MimeBodyPart htmlPart = new MimeBodyPart();
                    htmlPart.setContent(htmlBody, "text/html; charset=UTF-8");
                    multipart.addBodyPart(htmlPart);

                    mime.setContent(multipart);
                    Transport.send(mime);
                    log.info("[Email:Sent] to={} | subject=\"{}\"", recipient, subject);
                } catch (Exception perRecipientEx) {
                    log.warn("[Email:Failed] to={} | subject=\"{}\" | error={}",
                            recipient, subject, perRecipientEx.getMessage());
                }
            }
        } catch (Exception e) {
            log.error("[Email:SessionError] subject=\"{}\" | error={}", subject, e.getMessage());
        }
    }

    public String buildFullUrl(String ctaPath) {
        if (ctaPath == null || ctaPath.isBlank()) return null;
        if (ctaPath.startsWith("http://") || ctaPath.startsWith("https://")) return ctaPath;
        String base = mailProperties.getAppBaseUrl() != null ? mailProperties.getAppBaseUrl().replaceAll("/$", "") : "http://localhost:3000";
        return base + (ctaPath.startsWith("/") ? ctaPath : "/" + ctaPath);
    }

    private Session createSession() {
        Properties props = new Properties();
        props.put("mail.smtp.host", mailProperties.getHost());
        props.put("mail.smtp.port", String.valueOf(mailProperties.getPort()));
        props.put("mail.smtp.connectiontimeout", "5000");
        props.put("mail.smtp.timeout", "10000");
        props.put("mail.smtp.writetimeout", "10000");

        if (mailProperties.isSsl()) {
            props.put("mail.smtp.ssl.enable", "true");
        } else if (mailProperties.isStarttls()) {
            props.put("mail.smtp.starttls.enable", "true");
        }

        boolean hasAuth = mailProperties.getUsername() != null && !mailProperties.getUsername().isBlank();
        props.put("mail.smtp.auth", String.valueOf(hasAuth));

        if (hasAuth) {
            return Session.getInstance(props, new Authenticator() {
                @Override
                protected PasswordAuthentication getPasswordAuthentication() {
                    return new PasswordAuthentication(mailProperties.getUsername(), mailProperties.getPassword());
                }
            });
        }
        return Session.getInstance(props);
    }

    private String buildPlainText(String heading, String message, String ctaLabel, String fullUrl) {
        StringBuilder sb = new StringBuilder();
        sb.append("DeployIntel — ").append(heading).append("\n\n");
        sb.append(message).append("\n");
        if (fullUrl != null) {
            sb.append("\n").append(ctaLabel != null ? ctaLabel : "Open in DeployIntel").append(": ").append(fullUrl).append("\n");
        }
        sb.append("\n--\nIntelligence before deployment.");
        return sb.toString();
    }

    private String buildHtml(String heading, String message, String ctaLabel, String fullUrl) {
        String safeHeading = escapeHtml(heading);
        String safeMessage = escapeHtml(message).replace("\n", "<br/>");
        String ctaHtml = fullUrl != null
                ? "<p style=\"margin:24px 0 8px;\"><a href=\"" + escapeHtml(fullUrl)
                + "\" style=\"display:inline-block;padding:10px 18px;background:#5850ec;color:#ffffff;"
                + "text-decoration:none;border-radius:8px;font-weight:600;font-size:13px;\">"
                + escapeHtml(ctaLabel != null ? ctaLabel : "Open in DeployIntel") + "</a></p>"
                : "";
        return """
                <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#f4f4f5;padding:24px;">
                  <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e4e4e7;border-radius:14px;overflow:hidden;">
                    <div style="background:#5850ec;padding:16px 24px;color:#ffffff;font-weight:700;font-size:15px;">
                      DeployIntel
                    </div>
                    <div style="padding:24px;color:#18181b;">
                      <h2 style="margin:0 0 12px;font-size:18px;">%s</h2>
                      <p style="margin:0;font-size:14px;line-height:1.55;color:#3f3f46;">%s</p>
                      %s
                    </div>
                    <div style="padding:14px 24px;background:#fafafa;border-top:1px solid #e4e4e7;font-size:11px;color:#71717a;">
                      DeployIntel &middot; Intelligence before deployment.
                    </div>
                  </div>
                </div>
                """.formatted(safeHeading, safeMessage, ctaHtml);
    }

    private String escapeHtml(String s) {
        if (s == null) return "";
        return s.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;");
    }
}
