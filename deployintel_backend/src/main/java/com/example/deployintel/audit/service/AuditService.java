package com.example.deployintel.audit.service;

import com.example.deployintel.audit.entity.AuditLog;
import com.example.deployintel.audit.repository.AuditLogRepository;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuditService {

    private final AuditLogRepository auditLogRepository;
    private final ObjectMapper objectMapper;

    @Transactional
    public AuditLog record(
            UUID userId,
            String userEmail,
            String entityType,
            UUID entityId,
            String action,
            Object oldValue,
            Object newValue
    ) {
        return record(userId, userEmail, entityType, entityId, action, oldValue, newValue, null, null);
    }

    @Transactional
    public AuditLog record(
            UUID userId,
            String userEmail,
            String entityType,
            UUID entityId,
            String action,
            Object oldValue,
            Object newValue,
            String ipAddress,
            String userAgent
    ) {
        AuditLog entry = AuditLog.builder()
                .userId(userId)
                .userEmail(userEmail)
                .entityType(entityType)
                .entityId(entityId)
                .action(action)
                .oldValue(toJson(oldValue))
                .newValue(toJson(newValue))
                .ipAddress(ipAddress)
                .userAgent(userAgent)
                .createdAt(OffsetDateTime.now())
                .build();
        AuditLog saved = auditLogRepository.save(entry);
        log.info("[Audit] action={} entityType={} entityId={} user={}", action, entityType, entityId, userEmail);
        return saved;
    }

    public List<AuditLog> findRecent(String action) {
        if (action != null && !action.isBlank()) {
            return auditLogRepository.findByActionOrderByCreatedAtDesc(action.trim().toUpperCase());
        }
        return auditLogRepository.findTop200ByOrderByCreatedAtDesc();
    }

    public List<AuditLog> findForEntity(String entityType, UUID entityId) {
        return auditLogRepository.findByEntityTypeAndEntityIdOrderByCreatedAtDesc(entityType, entityId);
    }

    private String toJson(Object value) {
        if (value == null) return null;
        if (value instanceof String s) return s;
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException e) {
            return String.valueOf(value);
        }
    }
}
