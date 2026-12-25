package com.example.deployintel.deployment.service;

import com.example.deployintel.deployment.repository.VersionDiffRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@ExtendWith(MockitoExtension.class)
class VersionDiffServiceTest {

    @Mock
    private VersionDiffRepository versionDiffRepository;

    @Spy
    private ObjectMapper objectMapper = new ObjectMapper();

    @InjectMocks
    private VersionDiffService service;

    @Test
    void detectsDefaultSensitiveModules_BR06() {
        List<String> sensitive = service.detectSensitiveModules(
                List.of("controllers", "payment"),
                List.of("src/auth/JwtFilter.java", "src/db/migration/V18.sql")
        );

        assertTrue(sensitive.contains("payment"));
        assertTrue(sensitive.contains("authentication"));
        assertTrue(sensitive.contains("database"));
    }

    @Test
    void ignoresNonSensitiveModules() {
        List<String> sensitive = service.detectSensitiveModules(
                List.of("readme", "ui"),
                List.of("docs/guide.md", "frontend/components/Button.tsx")
        );

        assertTrue(sensitive.isEmpty());
    }
}
