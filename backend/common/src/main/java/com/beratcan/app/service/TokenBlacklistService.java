package com.beratcan.app.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.util.Date;
import java.util.HexFormat;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Token blacklist servisi - Logout ve güvenlik için
 * Kullanıcı logout olduğunda token'ı blacklist'e ekler.
 *
 * - app.redis.enabled=true  : token (SHA-256 hash'i) Redis'e, token'ın kalan ömrü kadar TTL ile yazılır.
 *                              Logout tüm pod'larda anında geçerli olur, temizlik Redis TTL ile yapılır.
 * - app.redis.enabled=false : pod belleğinde tutulur (lokal geliştirme).
 */
@Service
@Slf4j
public class TokenBlacklistService {

    private static final String KEY_PREFIX = "token_blacklist:";

    private final ConcurrentHashMap<String, Date> blacklistedTokens = new ConcurrentHashMap<>();
    private final StringRedisTemplate redis;

    public TokenBlacklistService(ObjectProvider<StringRedisTemplate> redisProvider,
            @Value("${app.redis.enabled:false}") boolean redisEnabled) {
        this.redis = redisEnabled ? redisProvider.getIfAvailable() : null;
    }

    /**
     * Token'ı blacklist'e ekle
     *
     * @param token      JWT token
     * @param expiration Token'ın expire tarihi
     */
    public void blacklistToken(String token, Date expiration) {
        if (redis != null) {
            long ttlMillis = expiration.getTime() - System.currentTimeMillis();
            if (ttlMillis > 0) {
                redis.opsForValue().set(KEY_PREFIX + hash(token), "1", Duration.ofMillis(ttlMillis));
            }
            log.info("Token blacklisted (redis)");
            return;
        }
        blacklistedTokens.put(token, expiration);
        log.info("Token blacklisted. Current blacklist size: {}", blacklistedTokens.size());
    }

    /**
     * Token blacklist'te mi kontrol et
     */
    public boolean isTokenBlacklisted(String token) {
        if (redis != null) {
            return Boolean.TRUE.equals(redis.hasKey(KEY_PREFIX + hash(token)));
        }

        Date expiration = blacklistedTokens.get(token);
        if (expiration == null) {
            return false;
        }

        // Token expire olmuşsa blacklist'ten çıkar
        if (expiration.before(new Date())) {
            blacklistedTokens.remove(token);
            log.debug("Expired token removed from blacklist");
            return false;
        }

        return true;
    }

    /**
     * Expire olmuş token'ları temizle (sadece in-memory mod; Redis'te TTL ile silinir)
     * Her 5 dakikada bir otomatik çalışır
     */
    @Scheduled(cron = "0 */5 * * * *")
    public void cleanupExpiredTokens() {
        Date now = new Date();
        int beforeSize = blacklistedTokens.size();

        blacklistedTokens.entrySet().removeIf(entry -> entry.getValue().before(now));

        int afterSize = blacklistedTokens.size();
        if (beforeSize != afterSize) {
            log.info("Cleaned up {} expired tokens from blacklist. Remaining: {}",
                    beforeSize - afterSize, afterSize);
        }
    }

    /**
     * Tüm blacklist'i temizle (test için, sadece in-memory mod)
     */
    public void clearAllTokens() {
        blacklistedTokens.clear();
        log.warn("All blacklisted tokens cleared");
    }

    /**
     * Blacklist'teki token sayısı (sadece in-memory mod)
     */
    public int getBlacklistedTokenCount() {
        cleanupExpiredTokens();
        return blacklistedTokens.size();
    }

    private static String hash(String token) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
