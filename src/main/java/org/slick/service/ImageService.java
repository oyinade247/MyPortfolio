package org.slick.service;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import org.slick.config.AppProperties;
import org.slick.domain.Image;
import org.slick.dto.Dtos.*;
import org.slick.error.ApiErrors.*;
import org.slick.repo.ImageRepository;
import org.slick.repo.ProjectImageRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.UUID;

/**
 * Image library. In "cloudinary" mode the browser uploads straight to Cloudinary with a signature from here.
 * In "stub" mode (local development) no Cloudinary calls are made and the admin pastes an existing image URL.
 */
@Service
public class ImageService {

    private static final Set<String> FORMATS = Set.of("jpg", "jpeg", "png", "webp", "gif");

    private final ImageRepository images;
    private final ProjectImageRepository projectImages;
    private final AppProperties props;
    private final Cloudinary cloudinary;

    public ImageService(ImageRepository images, ProjectImageRepository projectImages, AppProperties props, Cloudinary cloudinary) {
        this.images = images;
        this.projectImages = projectImages;
        this.props = props;
        this.cloudinary = cloudinary;
    }

    public SignatureResponse signature() {
        if (props.media().isStub()) {
            return new SignatureResponse("stub", null, null, null, null, 0, null);
        }
        AppProperties.Cloudinary c = props.cloudinary();
        long timestamp = Instant.now().getEpochSecond();
        Map<String, Object> toSign = new TreeMap<>();
        toSign.put("folder", c.folder());
        toSign.put("timestamp", timestamp);
        toSign.put("upload_preset", c.uploadPreset());
        String signature = cloudinary.apiSignRequest(toSign, c.apiSecret(), 1);
        return new SignatureResponse("cloudinary", c.cloudName(), c.apiKey(), c.folder(), c.uploadPreset(), timestamp, signature);
    }

    @Transactional
    public ImageAdminDto register(ImageRegisterRequest req) {
        String format = req.format().trim().toLowerCase(Locale.ROOT);
        if (!FORMATS.contains(format)) {
            throw new BadRequestException("Only jpg, png, webp and gif images are allowed.");
        }
        if (!req.secureUrl().startsWith("https://")) {
            throw new BadRequestException("Image URLs must start with https://");
        }
        if (!props.media().isStub()) {
            String prefix = "https://res.cloudinary.com/" + props.cloudinary().cloudName() + "/image/upload/";
            if (!req.secureUrl().startsWith(prefix)) {
                throw new BadRequestException("Image URL does not belong to this Cloudinary account.");
            }
        }
        if (images.findAll().stream().anyMatch(i -> i.getCloudinaryId().equals(req.cloudinaryId()))) {
            throw new ConflictException("This image is already in the library.");
        }
        Image saved = images.save(new Image(req.cloudinaryId(), req.secureUrl(), req.width(), req.height(),
                req.bytes(), format, req.altText()));
        return toAdminDto(saved);
    }

    @Transactional(readOnly = true)
    public List<ImageAdminDto> list() {
        return images.findAllByOrderByCreatedAtDesc().stream().map(this::toAdminDto).toList();
    }

    @Transactional
    public ImageAdminDto updateAltText(UUID id, String altText) {
        Image image = find(id);
        image.setAltText(altText);
        return toAdminDto(image);
    }

    @Transactional
    public void delete(UUID id) {
        Image image = find(id);
        long usage = projectImages.countByImage_Id(id);
        if (usage > 0) {
            throw new ConflictException("This image is used by " + usage + " project(s). Remove it from them first.");
        }
        if (!props.media().isStub()) {
            try {
                cloudinary.uploader().destroy(image.getCloudinaryId(), ObjectUtils.emptyMap());
            } catch (IOException e) {
                throw new UpstreamException("Cloudinary delete failed", e);
            }
        }
        images.delete(image);
    }

    private Image find(UUID id) {
        return images.findById(id).orElseThrow(() -> new NotFoundException("Image not found."));
    }

    private ImageAdminDto toAdminDto(Image i) {
        return new ImageAdminDto(i.getId(), i.getSecureUrl(), i.getWidth(), i.getHeight(), i.getFormat(),
                i.getAltText(), i.getBytes(), i.getCreatedAt(), projectImages.countByImage_Id(i.getId()));
    }
}
