package org.slick.service;

import org.slick.domain.SiteLink;
import org.slick.dto.Dtos.SiteLinkDto;
import org.slick.dto.Dtos.SiteLinkRequest;
import org.slick.error.ApiErrors.BadRequestException;
import org.slick.error.ApiErrors.NotFoundException;
import org.slick.repo.SiteLinkRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class SiteLinkService {

    private final SiteLinkRepository repo;

    public SiteLinkService(SiteLinkRepository repo) {
        this.repo = repo;
    }

    @Transactional(readOnly = true)
    public List<SiteLinkDto> list() {
        return repo.findAllByOrderBySortOrderAsc().stream().map(SiteLinkService::toDto).toList();
    }

    @Transactional
    public SiteLinkDto create(SiteLinkRequest req) {
        checkUrl(req.url());
        return toDto(repo.save(new SiteLink(req.label().trim(), req.url().trim(), req.sortOrder())));
    }

    @Transactional
    public SiteLinkDto update(UUID id, SiteLinkRequest req) {
        checkUrl(req.url());
        SiteLink link = find(id);
        link.update(req.label().trim(), req.url().trim(), req.sortOrder());
        return toDto(link);
    }

    @Transactional
    public void delete(UUID id) {
        repo.delete(find(id));
    }

    private SiteLink find(UUID id) {
        return repo.findById(id).orElseThrow(() -> new NotFoundException("Link not found."));
    }

    private static void checkUrl(String url) {
        if (!url.trim().startsWith("https://")) {
            throw new BadRequestException("Links must start with https://");
        }
    }

    static SiteLinkDto toDto(SiteLink l) {
        return new SiteLinkDto(l.getId(), l.getLabel(), l.getUrl(), l.getSortOrder());
    }
}
