package org.slick.dto;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public final class Dtos {

    private Dtos() {
    }

    // ---------- projects ----------

    public record TagDto(String slug, String name) {
    }

    public record TagCount(String slug, String name, long count) {
    }

    public record LinkDto(String kind, String label, String url) {
    }

    public record ImageDto(UUID id, String url, int width, int height, String alt) {
    }

    public record ProjectSummary(UUID id, String slug, String title, String summary, String status, int version,
                                 int sortOrder, boolean featured, String heroMode, String defaultLens,
                                 LocalDate startedOn, LocalDate completedOn, List<TagDto> tags, ImageDto cover,
                                 int topologyNodes) {
    }

    public record ProjectDetail(UUID id, String slug, String title, String summary, String status, int version,
                                int sortOrder, boolean featured, String heroMode, String defaultLens,
                                LocalDate startedOn, LocalDate completedOn, List<TagDto> tags, List<LinkDto> links,
                                ImageDto cover, List<ImageDto> gallery, JsonNode executive, JsonNode architect,
                                JsonNode topology, Instant updatedAt) {
    }

    public record ProjectRequest(
            @NotBlank @Size(max = 200) String title,
            @NotBlank @Size(max = 120) @Pattern(regexp = "^[a-z0-9]+(-[a-z0-9]+)*$") String slug,
            @NotBlank @Size(max = 400) String summary,
            boolean featured,
            String heroMode,
            String defaultLens,
            LocalDate startedOn,
            LocalDate completedOn,
            List<String> tags,
            List<@Valid LinkRequest> links,
            JsonNode executive,
            JsonNode architect,
            JsonNode topology,
            UUID coverImageId,
            List<UUID> galleryImageIds) {
    }

    public record LinkRequest(@NotBlank String kind, @Size(max = 80) String label, @NotBlank @Size(max = 500) String url) {
    }

    public record ReorderItem(@NotNull UUID id, int sortOrder) {
    }

    // ---------- auth ----------

    public record LoginRequest(@NotBlank String email, @NotBlank String password) {
    }

    public record LoginResponse(String token, Instant expiresAt) {
    }

    // ---------- images ----------

    public record SignatureResponse(String provider, String cloudName, String apiKey, String folder,
                                    String uploadPreset, long timestamp, String signature) {
    }

    public record ImageRegisterRequest(@NotBlank String cloudinaryId, @NotBlank String secureUrl, int width, int height,
                                       long bytes, @NotBlank String format, @Size(max = 300) String altText) {
    }

    public record ImageUpdateRequest(@Size(max = 300) String altText) {
    }

    public record ImageAdminDto(UUID id, String url, int width, int height, String format, String altText,
                                long bytes, Instant createdAt, long usageCount) {
    }

    // ---------- CV ----------

    public record CvDto(String url, Instant uploadedAt) {
    }

    public record CvRegisterRequest(@NotBlank String cloudinaryId, @NotBlank String secureUrl, long bytes) {
    }

    // ---------- site text, theme, photo, sound ----------

    public record ThemeDto(double headlineScale, int bodyPx, String canvas, String text, String meta, String accent) {
    }

    public record SectionsDto(boolean stack, boolean works, boolean experience, boolean contracts, boolean links, boolean photo) {
    }

    public record ProfileDto(String name, String headline, String github, String linkedin, String cvUrl,
                             String headingLine1, String headingLine2, String availability, ThemeDto theme,
                             String photoUrl, String photoAlt, boolean soundEnabled, String soundUrl,
                             SectionsDto sections) {
        public ProfileDto withCv(String url) {
            return new ProfileDto(name, headline, github, linkedin, url, headingLine1, headingLine2, availability,
                    theme, photoUrl, photoAlt, soundEnabled, soundUrl, sections);
        }
    }

    public record SoundRequest(@NotBlank String cloudinaryId, @NotBlank String secureUrl) {
    }

    public record SoundSignatureResponse(String provider, String cloudName, String apiKey, String folder,
                                         String uploadPreset, long timestamp, String signature) {
    }

    public record SiteUpdateRequest(
            @NotBlank @Size(max = 120) String headingLine1,
            @NotBlank @Size(max = 120) String headingLine2,
            @NotBlank @Size(max = 120) String availability,
            @NotBlank @Size(max = 120) String profileName,
            @NotBlank @Size(max = 240) String headline,
            @Size(max = 300) String githubUrl,
            @Size(max = 300) String linkedinUrl,
            @DecimalMin("0.60") @DecimalMax("1.40") double headlineScale,
            @Min(13) @Max(20) int bodyPx,
            @Pattern(regexp = "^#[0-9A-Fa-f]{6}$") String colorCanvas,
            @Pattern(regexp = "^#[0-9A-Fa-f]{6}$") String colorText,
            @Pattern(regexp = "^#[0-9A-Fa-f]{6}$") String colorMeta,
            @Pattern(regexp = "^#[0-9A-Fa-f]{6}$") String colorAccent,
            boolean soundEnabled) {
    }

    public record PhotoRequest(@NotBlank String cloudinaryId, @NotBlank String secureUrl, @Size(max = 200) String alt) {
    }

    // ---------- experience (employment and contracts) ----------

    public record ExperienceDto(UUID id, String kind, String organization, String role, String location,
                                LocalDate startsOn, LocalDate endsOn, String summary, List<String> stack, int sortOrder) {
    }

    public record ExperienceRequest(
            @NotBlank String kind,
            @NotBlank @Size(max = 120) String organization,
            @NotBlank @Size(max = 120) String role,
            @Size(max = 120) String location,
            @NotNull LocalDate startsOn,
            LocalDate endsOn,
            @Size(max = 1000) String summary,
            List<@Size(max = 40) String> stack,
            int sortOrder) {
    }

    // ---------- extra site links ----------

    public record SiteLinkDto(UUID id, String label, String url, int sortOrder) {
    }

    public record SiteLinkRequest(@NotBlank @Size(max = 60) String label, @NotBlank @Size(max = 300) String url, int sortOrder) {
    }

    // ---------- profile ----------

    public record ProfileMeta(String name) {
    }
}
