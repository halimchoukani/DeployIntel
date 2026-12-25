package com.example.deployintel.notification.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Getter
@Setter
@Component
@ConfigurationProperties(prefix = "mail")
public class MailProperties {
    private boolean enabled = false;
    private String host = "";
    private int port = 587;
    private String username = "";
    private String password = "";
    private String from = "noreply@deployintel.io";
    private boolean starttls = true;
    private boolean ssl = false;
    private String appBaseUrl = "http://localhost:3000";
}
