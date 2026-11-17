package com.beratcan.app;

import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Content service: book store and library, book codes, reviews, publishers, topics, tests, questions, daily questions, files and content administration.
 */
@SpringBootApplication
@EnableScheduling
public class ContentServiceApplication {

    public static void main(String[] args) {
        ServiceLauncher.run(ContentServiceApplication.class, "content-service", false, args);
    }
}
