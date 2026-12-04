package org.slick.domain;

import jakarta.persistence.*;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "images")
public class Image {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "cloudinary_id", nullable = false, unique = true, length = 200)
    private String cloudinaryId;

    @Column(name = "secure_url", nullable = false, length = 500)
    private String secureUrl;

    @Column(nullable = false)
    private int width;

    @Column(nullable = false)
    private int height;

    @Column(nullable = false)
    private long bytes;

    @Column(nullable = false, length = 10)
    private String format;

    @Column(name = "alt_text", nullable = false, length = 300)
    private String altText = "";

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    protected Image() {
    }

    public Image(String cloudinaryId, String secureUrl, int width, int height, long bytes, String format, String altText) {
        this.cloudinaryId = cloudinaryId;
        this.secureUrl = secureUrl;
        this.width = width;
        this.height = height;
        this.bytes = bytes;
        this.format = format;
        this.altText = altText == null ? "" : altText;
    }

    public UUID getId() { return id; }
    public String getCloudinaryId() { return cloudinaryId; }
    public String getSecureUrl() { return secureUrl; }
    public int getWidth() { return width; }
    public int getHeight() { return height; }
    public long getBytes() { return bytes; }
    public String getFormat() { return format; }
    public String getAltText() { return altText; }
    public void setAltText(String altText) { this.altText = altText == null ? "" : altText; }
    public Instant getCreatedAt() { return createdAt; }
}
