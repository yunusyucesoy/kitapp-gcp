package com.beratcan.app.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.google.cloud.pubsub.v1.Publisher;
import com.google.protobuf.ByteString;
import com.google.pubsub.v1.PubsubMessage;
import com.google.pubsub.v1.TopicName;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.concurrent.TimeUnit;

/**
 * E-posta gönderimini tek noktadan yönetir.
 *
 * - app.email.transport=pubsub : e-posta bir Pub/Sub topic'ine JSON mesaj olarak yayınlanır,
 *                                gönderimi Cloud Function (functions/email-sender) yapar.
 * - app.email.transport=smtp   : e-posta doğrudan SMTP ile gönderilir (lokal geliştirme).
 */
@Slf4j
@Service
public class EmailDispatcher {

    private final ObjectProvider<JavaMailSender> mailSenderProvider;
    private final ObjectMapper objectMapper;

    @Value("${app.email.transport:smtp}")
    private String transport;

    @Value("${app.email.pubsub.project-id:}")
    private String projectId;

    @Value("${app.email.pubsub.topic:email-jobs}")
    private String topic;

    @Value("${app.email.from:noreply@yourapp.com}")
    private String fromEmail;

    private Publisher publisher;

    public EmailDispatcher(ObjectProvider<JavaMailSender> mailSenderProvider, ObjectMapper objectMapper) {
        this.mailSenderProvider = mailSenderProvider;
        this.objectMapper = objectMapper;
    }

    @PostConstruct
    void init() throws Exception {
        if (isPubSub()) {
            if (projectId == null || projectId.isBlank()) {
                throw new IllegalStateException("EMAIL_TRANSPORT=pubsub requires GCP_PROJECT_ID");
            }
            publisher = Publisher.newBuilder(TopicName.of(projectId, topic)).build();
            log.info("Email transport: Pub/Sub topic projects/{}/topics/{}", projectId, topic);
        } else {
            log.info("Email transport: SMTP");
        }
    }

    @PreDestroy
    void shutdown() throws InterruptedException {
        if (publisher != null) {
            publisher.shutdown();
            publisher.awaitTermination(10, TimeUnit.SECONDS);
        }
    }

    /**
     * HTML e-posta gönder (veya Pub/Sub'a kuyrukla)
     */
    public void send(String to, String subject, String htmlBody) throws MessagingException {
        if (isPubSub()) {
            publish(to, subject, htmlBody);
        } else {
            sendSmtp(to, subject, htmlBody);
        }
    }

    private boolean isPubSub() {
        return "pubsub".equalsIgnoreCase(transport);
    }

    private void publish(String to, String subject, String htmlBody) throws MessagingException {
        try {
            String json = objectMapper.writeValueAsString(Map.of(
                    "to", to,
                    "from", fromEmail,
                    "subject", subject,
                    "html", htmlBody));
            PubsubMessage message = PubsubMessage.newBuilder()
                    .setData(ByteString.copyFromUtf8(json))
                    .build();
            String messageId = publisher.publish(message).get(10, TimeUnit.SECONDS);
            log.info("Email job published to Pub/Sub: messageId={}", messageId);
        } catch (Exception e) {
            throw new MessagingException("Email job could not be published: " + e.getMessage(), e);
        }
    }

    private void sendSmtp(String to, String subject, String htmlBody) throws MessagingException {
        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
        if (mailSender == null) {
            throw new MessagingException("SMTP is not configured");
        }
        MimeMessage message = mailSender.createMimeMessage();
        MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
        helper.setTo(to);
        helper.setSubject(subject);
        helper.setText(htmlBody, true); // HTML formatında
        helper.setFrom(fromEmail);
        mailSender.send(message);
    }
}
