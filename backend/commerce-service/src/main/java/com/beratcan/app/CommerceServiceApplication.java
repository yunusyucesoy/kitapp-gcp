package com.beratcan.app;

import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Commerce service: cart, checkout, purchases and discount codes.
 */
@SpringBootApplication
@EnableScheduling
public class CommerceServiceApplication {

    public static void main(String[] args) {
        ServiceLauncher.run(CommerceServiceApplication.class, "commerce-service", false, args);
    }
}
