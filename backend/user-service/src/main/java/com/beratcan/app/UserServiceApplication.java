package com.beratcan.app;

import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * User service: registration, authentication (JWT), profiles, parents, classrooms, user admin, feedback. Owns the database schema migrations.
 */
@SpringBootApplication
@EnableScheduling
public class UserServiceApplication {

    public static void main(String[] args) {
        ServiceLauncher.run(UserServiceApplication.class, "user-service", true, args);
    }
}
