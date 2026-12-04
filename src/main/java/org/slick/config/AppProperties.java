package org.slick.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;
import java.util.List;

@ConfigurationProperties(prefix = "app")
public record AppProperties(Cors cors, Jwt jwt, Admin admin, Media media, Cloudinary cloudinary, Profile profile) {

    public record Cors(String allowedOrigins) {
        public List<String> origins() {
            if (allowedOrigins == null || allowedOrigins.isBlank()) {
                return List.of();
            }
            return List.of(allowedOrigins.split(","));
        }
    }

    public record Jwt(String secret, Duration ttl) {
        public Duration ttlOrDefault() {
            return ttl == null ? Duration.ofHours(12) : ttl;
        }
    }

    public record Admin(String email, String passwordHash, String password) {
    }

    public record Media(String provider) {
        public boolean isStub() {
            return "stub".equalsIgnoreCase(provider);
        }
    }

    public record Cloudinary(String cloudName, String apiKey, String apiSecret, String uploadPreset, String folder, String cvUploadPreset, String soundUploadPreset) {
    }

    public record Profile(String name, String headline, String github, String linkedin) {
    }
}
