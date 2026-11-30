package com.beratcan.app.service;

import com.beratcan.app.exception.FileStorageException;
import com.google.cloud.storage.Blob;
import com.google.cloud.storage.BlobId;
import com.google.cloud.storage.BlobInfo;
import com.google.cloud.storage.Storage;
import com.google.cloud.storage.StorageException;
import com.google.cloud.storage.StorageOptions;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.Set;

/**
 * Google Cloud Storage backend (app.storage.provider=gcs).
 *
 * <p>Authenticates with Application Default Credentials: on GKE this is the
 * pod's Workload Identity, so no access keys are stored anywhere. The bucket
 * stays private; files are always served through the backend
 * ({@code FileServingHelper}), never directly from the bucket.
 */
@Slf4j
@Service
@Profile("prod")
@ConditionalOnProperty(name = "app.storage.provider", havingValue = "gcs")
public class GcsStorageService implements StorageService {

    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
            "image/jpeg", "image/jpg", "image/png", "image/gif", "image/webp",
            "application/pdf",
            "audio/mpeg", "audio/mp3"
    );

    @Value("${app.storage.gcs.bucket:}")
    private String bucket;

    private Storage storage;

    @PostConstruct
    public void init() {
        if (bucket == null || bucket.isBlank()) {
            throw new IllegalStateException("GCS_BUCKET is required when STORAGE_PROVIDER=gcs");
        }
        storage = StorageOptions.getDefaultInstance().getService();
        log.info("Google Cloud Storage configured: bucket={}", bucket);
    }

    @Override
    @Deprecated
    public String saveFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new FileStorageException("Dosya boş olamaz");
        }
        String key = System.currentTimeMillis() + "_" + file.getOriginalFilename();
        return upload(key, contentTypeOf(file), bytesOf(file));
    }

    @Override
    public String saveFile(MultipartFile file, String logicalPath) {
        if (file == null || file.isEmpty()) {
            throw new FileStorageException("Dosya boş olamaz");
        }
        if (logicalPath == null || logicalPath.isBlank()) {
            throw new FileStorageException("Yol boş olamaz");
        }
        String contentType = contentTypeOf(file);
        if (!ALLOWED_CONTENT_TYPES.contains(contentType.toLowerCase())) {
            throw new FileStorageException("İzin verilmeyen dosya tipi: " + contentType);
        }
        return upload(logicalPath, contentType, bytesOf(file));
    }

    @Override
    public String saveFile(String path, byte[] content, String contentType) {
        if (content == null || content.length == 0) {
            throw new FileStorageException("Dosya içeriği boş olamaz");
        }
        return upload(path, contentType == null ? "application/octet-stream" : contentType, content);
    }

    @Override
    public Resource getFile(String filename) {
        String key = toKey(filename);
        try {
            Blob blob = storage.get(BlobId.of(bucket, key));
            if (blob == null) {
                throw new FileStorageException("Dosya bulunamadı: " + key);
            }
            return new ByteArrayResource(blob.getContent()) {
                @Override
                public String getFilename() {
                    return key.substring(key.lastIndexOf('/') + 1);
                }
            };
        } catch (StorageException e) {
            log.error("Dosya okuma hatası (gcs): key={}", key, e);
            throw new FileStorageException("Dosya okunamadı: " + key, e);
        }
    }

    @Override
    public void deleteFile(String filename) {
        String key = toKey(filename);
        try {
            if (storage.delete(BlobId.of(bucket, key))) {
                log.info("Dosya silindi (gcs): {}", key);
            }
        } catch (StorageException e) {
            log.error("Dosya silme hatası (gcs): key={}", key, e);
            throw new FileStorageException("Dosya silinemedi: " + key, e);
        }
    }

    @Override
    public void deleteOldFiles(String prefix, long hours) {
        OffsetDateTime cutoff = OffsetDateTime.now().minus(Duration.ofHours(hours));
        try {
            for (Blob blob : storage.list(bucket, Storage.BlobListOption.prefix(prefix)).iterateAll()) {
                OffsetDateTime updated = blob.getUpdateTimeOffsetDateTime();
                if (updated != null && updated.isBefore(cutoff)) {
                    blob.delete();
                    log.info("Eski dosya silindi (gcs): {}", blob.getName());
                }
            }
        } catch (StorageException e) {
            log.error("Eski dosyaları temizleme hatası (gcs): prefix={}", prefix, e);
        }
    }

    @Override
    public String getFileUrl(String filename) {
        // The bucket is private: the URL identifies the object; clients load
        // files through the backend's download endpoints.
        return "gs://" + bucket + "/" + toKey(filename);
    }

    // ---------------------------------------------------------------- helpers

    private String upload(String key, String contentType, byte[] content) {
        String safeKey = toKey(key);
        try {
            BlobInfo info = BlobInfo.newBuilder(BlobId.of(bucket, safeKey)).setContentType(contentType).build();
            storage.create(info, content);
            log.info("Dosya yüklendi (gcs): {}", safeKey);
            return safeKey;
        } catch (StorageException e) {
            log.error("Dosya yükleme hatası (gcs): key={}", safeKey, e);
            throw new FileStorageException("Dosya yüklenemedi: " + e.getMessage(), e);
        }
    }

    /** Accepts a plain key or a gs://bucket/key URL; rejects path traversal. */
    private String toKey(String filename) {
        if (filename == null || filename.isBlank()) {
            throw new FileStorageException("Dosya adı boş olamaz");
        }
        String key = filename;
        String prefix = "gs://" + bucket + "/";
        if (key.startsWith(prefix)) {
            key = key.substring(prefix.length());
        }
        while (key.startsWith("/")) {
            key = key.substring(1);
        }
        if (key.isEmpty() || key.contains("..")) {
            throw new FileStorageException("Geçersiz dosya yolu: " + filename);
        }
        return key;
    }

    private static String contentTypeOf(MultipartFile file) {
        return file.getContentType() == null ? "application/octet-stream" : file.getContentType();
    }

    private static byte[] bytesOf(MultipartFile file) {
        try {
            return file.getBytes();
        } catch (IOException e) {
            throw new FileStorageException("Dosya okunamadı: " + e.getMessage(), e);
        }
    }
}
