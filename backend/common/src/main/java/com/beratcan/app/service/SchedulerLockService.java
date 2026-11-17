package com.beratcan.app.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.time.Duration;

/**
 * Zamanlanmış görevlerin birden fazla pod'da aynı anda çalışmasını engeller.
 *
 * Kubernetes'te backend birden fazla replica ile çalıştığında her pod'daki
 * {@code @Scheduled} görev ayrı ayrı tetiklenir. Redis açıkken görev başlamadan önce
 * SET NX ile kısa ömürlü bir kilit alınır; kilidi alan tek pod görevi çalıştırır.
 * Redis kapalıyken (tek instance) her zaman çalıştırılır.
 */
@Slf4j
@Service
public class SchedulerLockService {

    private static final String KEY_PREFIX = "scheduler_lock:";

    private final StringRedisTemplate redis;

    public SchedulerLockService(ObjectProvider<StringRedisTemplate> redisProvider,
            @Value("${app.redis.enabled:false}") boolean redisEnabled) {
        this.redis = redisEnabled ? redisProvider.getIfAvailable() : null;
    }

    /**
     * @param taskName görev adı
     * @param holdFor  kilidin tutulacağı süre (görev periyodundan kısa olmalı)
     * @return bu pod görevi çalıştırmalıysa true
     */
    public boolean tryAcquire(String taskName, Duration holdFor) {
        if (redis == null) {
            return true;
        }
        try {
            boolean acquired = Boolean.TRUE.equals(
                    redis.opsForValue().setIfAbsent(KEY_PREFIX + taskName, "locked", holdFor));
            if (!acquired) {
                log.debug("Scheduled task {} is running on another replica, skipping", taskName);
            }
            return acquired;
        } catch (Exception e) {
            log.warn("Could not acquire scheduler lock for {}: {}", taskName, e.getMessage());
            return false;
        }
    }
}
