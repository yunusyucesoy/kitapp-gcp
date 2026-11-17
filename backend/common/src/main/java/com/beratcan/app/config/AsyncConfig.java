package com.beratcan.app.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;

/**
 * @Async desteği (ör. e-posta gönderimi). Spring Boot'un varsayılan
 * applicationTaskExecutor thread pool'u kullanılır.
 */
@Configuration
@EnableAsync
public class AsyncConfig {
}
