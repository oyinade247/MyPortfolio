package org.slick.service;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import org.slick.config.AppProperties;
import org.slick.domain.CvDocument;
import org.slick.dto.Dtos.CvDto;
import org.slick.dto.Dtos.CvRegisterRequest;
import org.slick.dto.Dtos.SignatureResponse;
import org.slick.error.ApiErrors.BadRequestException;
import org.slick.repo.CvDocumentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.TreeMap;

/** The single CV that visitors can download. Stored as a PDF on Cloudinary. */
@Service
public class CvService {

    private static final String CV_FOLDER = "portfolio/cv";
    private static final long MAX_BYTES = 5L * 1024 * 1024;

    private final CvDocumentRepository repo;
    private final AppProperties props;
    private final Cloudinary cloudinary;

    public CvService(CvDocumentRepository repo, AppProperties props, Cloudinary cloudinary) {
        this.repo = repo;
        this.props = props;
        this.cloudinary = cloudinary;
    }

    @Transactional(readOnly = true)
    public Optional<CvDto> current() {
        return repo.findById(1).map(d -> new CvDto(d.getSecureUrl(), d.getUploadedAt()));
    }

    public SignatureResponse signature() {
        if (props.media().isStub()) {
            return new SignatureResponse("stub", null, null, null, null, 0, null);
        }
        AppProperties.Cloudinary c = props.cloudinary();
        long timestamp = Instant.now().getEpochSecond();
        Map<String, Object> toSign = new TreeMap<>();
        toSign.put("folder", CV_FOLDER);
        toSign.put("timestamp", timestamp);
        toSign.put("upload_preset", c.cvUploadPreset());
        String signature = cloudinary.apiSignRequest(toSign, c.apiSecret(), 1);
        return new SignatureResponse("cloudinary", c.cloudName(), c.apiKey(), CV_FOLDER, c.cvUploadPreset(), timestamp, signature);
    }

    @Transactional
    public CvDto register(CvRegisterRequest req) {
        if (!req.secureUrl().startsWith("https://") || !req.secureUrl().toLowerCase().endsWith(".pdf")) {
            throw new BadRequestException("The CV must be a PDF file.");
        }
        if (req.bytes() > MAX_BYTES) {
            throw new BadRequestException("The CV must be 5 MB or smaller.");
        }
        if (!props.media().isStub()) {
            String prefix = "https://res.cloudinary.com/" + props.cloudinary().cloudName() + "/";
            if (!req.secureUrl().startsWith(prefix)) {
                throw new BadRequestException("CV URL does not belong to this Cloudinary account.");
            }
        }
        repo.findById(1).ifPresent(old -> {
            deleteRemote(old.getCloudinaryId());
            repo.delete(old);
            repo.flush();
        });
        CvDocument saved = repo.save(new CvDocument(req.cloudinaryId(), req.secureUrl(), req.bytes()));
        return new CvDto(saved.getSecureUrl(), saved.getUploadedAt());
    }

    @Transactional
    public void delete() {
        repo.findById(1).ifPresent(old -> {
            deleteRemote(old.getCloudinaryId());
            repo.delete(old);
        });
    }

    private void deleteRemote(String cloudinaryId) {
        if (props.media().isStub()) {
            return;
        }
        try {
            cloudinary.uploader().destroy(cloudinaryId, ObjectUtils.asMap("resource_type", "image"));
        } catch (IOException e) {
            // The database row is still replaced. The old PDF stays in Cloudinary and can be removed in its dashboard.
        }
    }
}
