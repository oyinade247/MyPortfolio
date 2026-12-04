package org.slick.domain;

import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "cv_document")
public class CvDocument {

    @Id
    private Integer id = 1;

    @Column(name = "cloudinary_id", nullable = false, length = 200)
    private String cloudinaryId;

    @Column(name = "secure_url", nullable = false, length = 500)
    private String secureUrl;

    @Column(nullable = false)
    private long bytes;

    @Column(name = "uploaded_at", nullable = false)
    private Instant uploadedAt = Instant.now();

    protected CvDocument() {
    }

    public CvDocument(String cloudinaryId, String secureUrl, long bytes) {
        this.cloudinaryId = cloudinaryId;
        this.secureUrl = secureUrl;
        this.bytes = bytes;
        this.uploadedAt = Instant.now();
    }

    public String getCloudinaryId() { return cloudinaryId; }
    public String getSecureUrl() { return secureUrl; }
    public long getBytes() { return bytes; }
    public Instant getUploadedAt() { return uploadedAt; }
}
