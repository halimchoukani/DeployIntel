package com.example.deployintel.notification.service;

import com.example.deployintel.notification.entity.Notification;
import com.example.deployintel.notification.entity.NotificationType;
import com.example.deployintel.notification.repository.NotificationRepository;
import com.example.deployintel.project.entity.Project;
import com.example.deployintel.project.member.entity.ProjectMember;
import com.example.deployintel.project.member.repository.ProjectMemberRepository;
import com.example.deployintel.project.repository.ProjectRepository;
import com.example.deployintel.user.entity.User;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final EmailService emailService;

    @Transactional
    public Notification notify(
            UUID userId,
            NotificationType type,
            String title,
            String message,
            String entityType,
            UUID entityId
    ) {
        if (userId == null) return null;
        Notification n = Notification.builder()
                .userId(userId)
                .type(type)
                .title(title)
                .message(message)
                .read(false)
                .entityType(entityType)
                .entityId(entityId)
                .createdAt(OffsetDateTime.now())
                .build();
        return notificationRepository.save(n);
    }

    @Transactional
    public void notifyUserWithEmail(
            UUID userId,
            String email,
            NotificationType type,
            String title,
            String message,
            String entityType,
            UUID entityId,
            String ctaPath
    ) {
        notify(userId, type, title, message, entityType, entityId);
        if (email != null && !email.isBlank()) {
            emailService.sendToMany(List.of(email), "[DeployIntel] " + title, title, message, "Open in DeployIntel", ctaPath);
        }
    }

    /**
     * Sends an in-app notification and email to all members of a project (including the project owner),
     * deduplicated by user ID / email.
     */
    @Transactional
    public void notifyProjectGroup(
            UUID projectId,
            NotificationType type,
            String title,
            String message,
            String entityType,
            UUID entityId,
            String ctaPath,
            boolean sendEmail
    ) {
        if (projectId == null) return;

        Map<UUID, String> recipients = new LinkedHashMap<>();

        projectRepository.findById(projectId).ifPresent((Project p) -> {
            User owner = p.getOwner();
            if (owner != null && owner.getId() != null) {
                recipients.put(owner.getId(), owner.getEmail());
            }
        });

        List<ProjectMember> members = projectMemberRepository.findByProjectIdWithUser(projectId);
        for (ProjectMember m : members) {
            User u = m.getUser();
            if (u != null && u.getId() != null) {
                recipients.putIfAbsent(u.getId(), u.getEmail());
            }
        }

        if (recipients.isEmpty()) {
            log.debug("No project recipients found for project {} (event={})", projectId, type);
            return;
        }

        OffsetDateTime now = OffsetDateTime.now();
        List<Notification> batch = new ArrayList<>(recipients.size());
        for (UUID uid : recipients.keySet()) {
            batch.add(Notification.builder()
                    .userId(uid)
                    .type(type)
                    .title(title)
                    .message(message)
                    .read(false)
                    .entityType(entityType)
                    .entityId(entityId)
                    .createdAt(now)
                    .build());
        }
        notificationRepository.saveAll(batch);

        if (sendEmail) {
            emailService.sendToMany(
                    recipients.values(),
                    "[DeployIntel] " + title,
                    title,
                    message,
                    "View Details",
                    ctaPath
            );
        }

        log.info("[NotifyGroup] project={} event={} recipients={} email={}",
                projectId, type, recipients.size(), sendEmail);
    }

    public void sendInvitationEmail(String recipientEmail, String projectName, String role, String inviterEmail, UUID token) {
        String title = "You're invited to join " + projectName;
        String message = String.format(
                "%s invited you to join project \"%s\" as %s on DeployIntel.\nAccept this invitation within 7 days to collaborate on deployments, tests, and risk reviews.",
                inviterEmail, projectName, role
        );
        emailService.sendToMany(
                List.of(recipientEmail),
                "[DeployIntel] " + title,
                title,
                message,
                "Accept Invitation",
                "/invitations/" + token
        );
    }

    public List<Notification> getForUser(UUID userId) {
        return notificationRepository.findTop50ByUserIdOrderByCreatedAtDesc(userId);
    }

    public long unreadCount(UUID userId) {
        return notificationRepository.countByUserIdAndReadFalse(userId);
    }

    @Transactional
    public void markRead(UUID userId, UUID notificationId) {
        notificationRepository.findById(notificationId).ifPresent(n -> {
            if (n.getUserId().equals(userId)) {
                n.setRead(true);
                notificationRepository.save(n);
            }
        });
    }

    @Transactional
    public void markAllRead(UUID userId) {
        List<Notification> items = notificationRepository.findTop50ByUserIdOrderByCreatedAtDesc(userId);
        for (Notification n : items) {
            if (!Boolean.TRUE.equals(n.getRead())) {
                n.setRead(true);
            }
        }
        notificationRepository.saveAll(items);
    }
}
