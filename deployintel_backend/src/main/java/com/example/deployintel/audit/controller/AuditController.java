package com.example.deployintel.audit.controller;

import com.example.deployintel.audit.entity.AuditLog;
import com.example.deployintel.audit.service.AuditService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class AuditController {

    private final AuditService auditService;

    @GetMapping("/audit-logs")
    public ResponseEntity<List<AuditLog>> listAuditLogs(
            @RequestParam(required = false) String action
    ) {
        return ResponseEntity.ok(auditService.findRecent(action));
    }

    @GetMapping("/deployments/{id}/audit")
    public ResponseEntity<List<AuditLog>> getDeploymentAudit(@PathVariable UUID id) {
        return ResponseEntity.ok(auditService.findForEntity("DEPLOYMENT", id));
    }
}
