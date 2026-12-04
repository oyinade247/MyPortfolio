package org.slick.service;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import org.slick.config.AppProperties;
import org.slick.domain.SiteSettings;
import org.slick.dto.Dtos.PhotoRequest;
import org.slick.dto.Dtos.ProfileDto;
import org.slick.dto.Dtos.SectionsDto;
import org.slick.dto.Dtos.SoundRequest;
import org.slick.dto.Dtos.SoundSignatureResponse;
import org.slick.dto.Dtos.SiteUpdateRequest;
import org.slick.dto.Dtos.ThemeDto;
import org.slick.error.ApiErrors.BadRequestException;
import org.slick.repo.CvDocumentRepository;
import org.slick.repo.SiteSettingsRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.io.IOException;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.Map;
import java.util.TreeMap;

@Service
public class ProfileService {

    private final SiteSettingsRepository site;
    private final CvDocumentRepository cvRepo;
    private final AppProperties props;
    private final Cloudinary cloudinary;

    public ProfileService(SiteSettingsRepository site, CvDocumentRepository cvRepo, AppProperties props, Cloudinary cloudinary) {
        this.site = site;
        this.cvRepo = cvRepo;
        this.props = props;
        this.cloudinary = cloudinary;
    }

    /** Public read: site text, theme, photo, sound switch, and the CV link. */
    @Transactional(readOnly = true)
    public ProfileDto profile() {
        String cvUrl = cvRepo.findById(1).map(d -> d.getSecureUrl()).orElse(null);
        return toDto(load()).withCv(cvUrl);
    }

    /** Admin read: the same fields, without the CV. */
    @Transactional(readOnly = true)
    public ProfileDto siteText() {
        return toDto(load());
    }

    @Transactional
    public ProfileDto updateSiteText(SiteUpdateRequest req) {
        checkLink(req.githubUrl(), "GitHub");
        checkLink(req.linkedinUrl(), "LinkedIn");
        checkContrast(req.colorCanvas(), req.colorText(), req.colorMeta(), req.colorAccent());
        SiteSettings s = load();
        s.updateText(req.headingLine1().trim(), req.headingLine2().trim(), req.availability().trim(),
                req.profileName().trim(), req.headline().trim(), blankToNull(req.githubUrl()), blankToNull(req.linkedinUrl()));
        s.updateTheme(BigDecimal.valueOf(req.headlineScale()).setScale(2, RoundingMode.HALF_UP), req.bodyPx(),
                blankToNull(req.colorCanvas()), blankToNull(req.colorText()),
                blankToNull(req.colorMeta()), blankToNull(req.colorAccent()));
        s.setSoundEnabled(req.soundEnabled());
        return toDto(s);
    }

    /**
     * Stores the profile photo. The browser has already uploaded it with the image signature, so only the reference is saved.
     */
    @Transactional
    public ProfileDto setPhoto(PhotoRequest req) {
        if (!req.secureUrl().startsWith("https://")) {
            throw new BadRequestException("Photo URL must start with https://");
        }
        if (!props.media().isStub()) {
            String prefix = "https://res.cloudinary.com/" + props.cloudinary().cloudName() + "/image/upload/";
            if (!req.secureUrl().startsWith(prefix)) {
                throw new BadRequestException("Photo does not belong to this Cloudinary account.");
            }
        }
        SiteSettings s = load();
        s.setPhoto(req.cloudinaryId(), req.secureUrl(), req.alt() == null ? "" : req.alt().trim());
        return toDto(s);
    }

    /** Changes only the description of the current photo. The stored file reference is untouched. */
    @Transactional
    public ProfileDto setPhotoAlt(String alt) {
        SiteSettings s = load();
        if (s.getPhotoUrl() == null) {
            throw new BadRequestException("There is no photo to describe.");
        }
        s.setPhoto(s.getPhotoCloudinaryId(), s.getPhotoUrl(), alt == null ? "" : alt.trim());
        return toDto(s);
    }

    @Transactional
    public ProfileDto removePhoto() {
        SiteSettings s = load();
        s.clearPhoto();
        return toDto(s);
    }

    private SiteSettings load() {
        return site.findById(1).orElseThrow(() -> new IllegalStateException("site_settings row is missing"));
    }

    /** Turns individual home-page sections on or off. Their content stays in the database. */
    @Transactional
    public ProfileDto updateSections(SectionsDto req) {
        SiteSettings s = load();
        s.updateSections(req.stack(), req.works(), req.experience(), req.contracts(), req.links(), req.photo());
        return toDto(s);
    }

    /** Signed upload parameters for a background sound track. Audio goes through Cloudinary's video endpoint. */
    public SoundSignatureResponse soundSignature() {
        if (props.media().isStub()) {
            return new SoundSignatureResponse("stub", null, null, null, null, 0, null);
        }
        AppProperties.Cloudinary c = props.cloudinary();
        long timestamp = Instant.now().getEpochSecond();
        Map<String, Object> toSign = new TreeMap<>();
        toSign.put("folder", "portfolio/sound");
        toSign.put("timestamp", timestamp);
        toSign.put("upload_preset", c.soundUploadPreset());
        String signature = cloudinary.apiSignRequest(toSign, c.apiSecret(), 1);
        return new SoundSignatureResponse("cloudinary", c.cloudName(), c.apiKey(), "portfolio/sound", c.soundUploadPreset(), timestamp, signature);
    }

    @Transactional
    public ProfileDto setSoundTrack(SoundRequest req) {
        String lower = req.secureUrl().toLowerCase();
        if (!req.secureUrl().startsWith("https://") || !(lower.endsWith(".mp3") || lower.endsWith(".ogg") || lower.endsWith(".wav"))) {
            throw new BadRequestException("The sound track must be an mp3, ogg, or wav file.");
        }
        if (!props.media().isStub()) {
            String prefix = "https://res.cloudinary.com/" + props.cloudinary().cloudName() + "/video/upload/";
            if (!req.secureUrl().startsWith(prefix)) {
                throw new BadRequestException("Sound track does not belong to this Cloudinary account.");
            }
        }
        SiteSettings s = load();
        deleteRemote(s.getSoundCloudinaryId());
        s.setSoundTrack(req.cloudinaryId(), req.secureUrl());
        return toDto(s);
    }

    @Transactional
    public ProfileDto removeSoundTrack() {
        SiteSettings s = load();
        deleteRemote(s.getSoundCloudinaryId());
        s.setSoundTrack(null, null);
        return toDto(s);
    }

    private void deleteRemote(String publicId) {
        if (publicId == null || props.media().isStub()) return;
        try {
            cloudinary.uploader().destroy(publicId, ObjectUtils.asMap("resource_type", "video"));
        } catch (IOException e) {
            // Best effort: the row is still updated. The file can be removed in the Cloudinary dashboard.
        }
    }

    private static ProfileDto toDto(SiteSettings s) {
        ThemeDto theme = new ThemeDto(s.getHeadlineScale().doubleValue(), s.getBodyPx(), s.getColorCanvas(),
                s.getColorText(), s.getColorMeta(), s.getColorAccent());
        SectionsDto sections = new SectionsDto(s.isShowStack(), s.isShowWorks(), s.isShowExperience(),
                s.isShowContracts(), s.isShowLinks(), s.isShowPhoto());
        return new ProfileDto(s.getProfileName(), s.getHeadline(), s.getGithubUrl(), s.getLinkedinUrl(), null,
                s.getHeadingLine1(), s.getHeadingLine2(), s.getAvailability(), theme,
                s.getPhotoUrl(), s.getPhotoAlt(), s.isSoundEnabled(), s.getSoundUrl(), sections);
    }

    private static void checkLink(String url, String label) {
        if (url != null && !url.isBlank() && !url.trim().startsWith("https://")) {
            throw new BadRequestException(label + " link must start with https://");
        }
    }

    /**
     * Overridden text and accent colours must keep WCAG AA contrast (4.5:1) on the canvas they sit on.
     * If the canvas is not overridden, both design canvases (dark and light) are checked.
     */
    static void checkContrast(String canvas, String text, String meta, String accent) {
        String[] canvases = blankToNull(canvas) != null ? new String[] {canvas} : new String[] {"#0A0A0A", "#F4F4F0"};
        String[][] checks = {{"text", text}, {"secondary text", meta}, {"accent", accent}};
        for (String[] check : checks) {
            if (blankToNull(check[1]) == null) continue;
            for (String bg : canvases) {
                double ratio = contrast(check[1], bg);
                if (ratio < 4.5) {
                    throw new BadRequestException(String.format(
                            "The %s colour %s has contrast %.1f:1 on %s. It needs at least 4.5:1.",
                            check[0], check[1], ratio, bg));
                }
            }
        }
    }

    static double contrast(String a, String b) {
        double la = luminance(a), lb = luminance(b);
        return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
    }

    static double luminance(String hex) {
        int r = Integer.parseInt(hex.substring(1, 3), 16);
        int g = Integer.parseInt(hex.substring(3, 5), 16);
        int b = Integer.parseInt(hex.substring(5, 7), 16);
        return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
    }

    private static double linear(int channel) {
        double c = channel / 255.0;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
