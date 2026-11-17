package com.beratcan.app;

import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Exam service: test result submission, statistics and note synchronisation.
 */
@SpringBootApplication
@EnableScheduling
public class ExamServiceApplication {

    public static void main(String[] args) {
        ServiceLauncher.run(ExamServiceApplication.class, "exam-service", false, args);
    }
}
