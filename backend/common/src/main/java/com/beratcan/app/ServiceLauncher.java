package com.beratcan.app;

import com.beratcan.app.config.DotEnvConfig;
import org.springframework.boot.SpringApplication;

import java.util.HashMap;
import java.util.Map;

/**
 * Shared startup logic for all Kitapp microservices.
 *
 * Every service is a separate Spring Boot application that reuses the common module
 * (entities, repositories, security, configuration). This launcher resolves the active
 * profile from .env (local development), sets the service name and applies
 * service-specific default properties.
 */
public final class ServiceLauncher {

    private ServiceLauncher() {
    }

    /**
     * @param mainClass    the service's @SpringBootApplication class
     * @param serviceName  value for spring.application.name
     * @param ownsDatabase true only for the service that runs the Flyway migrations
     */
    public static void run(Class<?> mainClass, String serviceName, boolean ownsDatabase, String[] args) {
        // 1. Önce .env dosyasını kontrol et ve profili belirle (Spring Boot başlamadan önce)
        try {
            io.github.cdimascio.dotenv.Dotenv dotenv = io.github.cdimascio.dotenv.Dotenv.configure()
                    .ignoreIfMissing().load();
            String envProfile = dotenv.get("SPRING_PROFILES_ACTIVE");

            if (envProfile != null && !envProfile.trim().isEmpty()) {
                System.setProperty("spring.profiles.active", envProfile);
            } else if (System.getenv("SPRING_PROFILES_ACTIVE") == null
                    && System.getProperty("spring.profiles.active") == null) {
                // Varsayılan olarak dev profili
                System.setProperty("spring.profiles.active", "dev");
            }
        } catch (Exception e) {
            System.err.println(serviceName + ": Error loading .env: " + e.getMessage());
        }

        Map<String, Object> defaults = new HashMap<>();
        defaults.put("spring.application.name", serviceName);
        // Shared database: only one service applies the schema migrations.
        // The others start with Flyway disabled (can be overridden with FLYWAY_ENABLED).
        defaults.put("FLYWAY_ENABLED", Boolean.toString(ownsDatabase));

        SpringApplication app = new SpringApplication(mainClass);
        app.setDefaultProperties(defaults);
        // .env dosyasını Spring Boot başlamadan önce yükle
        app.addInitializers(new DotEnvConfig());
        app.run(args);
    }
}
