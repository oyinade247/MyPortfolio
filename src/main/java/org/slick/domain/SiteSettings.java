package org.slick.domain;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "site_settings")
public class SiteSettings {

    @Id
    private Integer id = 1;

    @Column(name = "heading_line1", nullable = false, length = 120)
    private String headingLine1;

    @Column(name = "heading_line2", nullable = false, length = 120)
    private String headingLine2;

    @Column(nullable = false, length = 120)
    private String availability;

    @Column(name = "profile_name", nullable = false, length = 120)
    private String profileName;

    @Column(nullable = false, length = 240)
    private String headline;

    @Column(name = "github_url", length = 300)
    private String githubUrl;

    @Column(name = "linkedin_url", length = 300)
    private String linkedinUrl;

    @Column(name = "headline_scale", nullable = false, precision = 3, scale = 2)
    private BigDecimal headlineScale = BigDecimal.ONE;

    @Column(name = "body_px", nullable = false)
    private int bodyPx = 16;

    @Column(name = "color_canvas", length = 7)
    private String colorCanvas;

    @Column(name = "color_text", length = 7)
    private String colorText;

    @Column(name = "color_meta", length = 7)
    private String colorMeta;

    @Column(name = "color_accent", length = 7)
    private String colorAccent;

    @Column(name = "photo_cloudinary_id", length = 200)
    private String photoCloudinaryId;

    @Column(name = "photo_url", length = 500)
    private String photoUrl;

    @Column(name = "photo_alt", nullable = false, length = 200)
    private String photoAlt = "";

    @Column(name = "sound_enabled", nullable = false)
    private boolean soundEnabled;

    @Column(name = "show_stack", nullable = false)
    private boolean showStack = true;

    @Column(name = "show_works", nullable = false)
    private boolean showWorks = true;

    @Column(name = "show_experience", nullable = false)
    private boolean showExperience = true;

    @Column(name = "show_contracts", nullable = false)
    private boolean showContracts = true;

    @Column(name = "show_links", nullable = false)
    private boolean showLinks = true;

    @Column(name = "show_photo", nullable = false)
    private boolean showPhoto = true;

    @Column(name = "sound_cloudinary_id", length = 200)
    private String soundCloudinaryId;

    @Column(name = "sound_url", length = 500)
    private String soundUrl;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    protected SiteSettings() {
    }

    public Integer getId() { return id; }
    public String getHeadingLine1() { return headingLine1; }
    public String getHeadingLine2() { return headingLine2; }
    public String getAvailability() { return availability; }
    public String getProfileName() { return profileName; }
    public String getHeadline() { return headline; }
    public String getGithubUrl() { return githubUrl; }
    public String getLinkedinUrl() { return linkedinUrl; }
    public BigDecimal getHeadlineScale() { return headlineScale; }
    public int getBodyPx() { return bodyPx; }
    public String getColorCanvas() { return colorCanvas; }
    public String getColorText() { return colorText; }
    public String getColorMeta() { return colorMeta; }
    public String getColorAccent() { return colorAccent; }
    public String getPhotoCloudinaryId() { return photoCloudinaryId; }
    public String getPhotoUrl() { return photoUrl; }
    public String getPhotoAlt() { return photoAlt; }
    public boolean isSoundEnabled() { return soundEnabled; }
    public boolean isShowStack() { return showStack; }
    public boolean isShowWorks() { return showWorks; }
    public boolean isShowExperience() { return showExperience; }
    public boolean isShowContracts() { return showContracts; }
    public boolean isShowLinks() { return showLinks; }
    public boolean isShowPhoto() { return showPhoto; }
    public String getSoundCloudinaryId() { return soundCloudinaryId; }
    public String getSoundUrl() { return soundUrl; }

    public void updateSections(boolean stack, boolean works, boolean experience, boolean contracts, boolean links, boolean photo) {
        this.showStack = stack;
        this.showWorks = works;
        this.showExperience = experience;
        this.showContracts = contracts;
        this.showLinks = links;
        this.showPhoto = photo;
        this.updatedAt = Instant.now();
    }

    public void setSoundTrack(String cloudinaryId, String url) {
        this.soundCloudinaryId = cloudinaryId;
        this.soundUrl = url;
        this.updatedAt = Instant.now();
    }

    public void updateText(String headingLine1, String headingLine2, String availability, String profileName,
                           String headline, String githubUrl, String linkedinUrl) {
        this.headingLine1 = headingLine1;
        this.headingLine2 = headingLine2;
        this.availability = availability;
        this.profileName = profileName;
        this.headline = headline;
        this.githubUrl = githubUrl;
        this.linkedinUrl = linkedinUrl;
        this.updatedAt = Instant.now();
    }

    public void updateTheme(BigDecimal headlineScale, int bodyPx, String canvas, String text, String meta, String accent) {
        this.headlineScale = headlineScale;
        this.bodyPx = bodyPx;
        this.colorCanvas = canvas;
        this.colorText = text;
        this.colorMeta = meta;
        this.colorAccent = accent;
        this.updatedAt = Instant.now();
    }

    public void setSoundEnabled(boolean soundEnabled) {
        this.soundEnabled = soundEnabled;
        this.updatedAt = Instant.now();
    }

    public void setPhoto(String cloudinaryId, String url, String alt) {
        this.photoCloudinaryId = cloudinaryId;
        this.photoUrl = url;
        this.photoAlt = alt == null ? "" : alt;
        this.updatedAt = Instant.now();
    }

    public void clearPhoto() {
        setPhoto(null, null, "");
    }
}
