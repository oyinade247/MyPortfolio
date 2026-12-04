package org.slick.service;

import org.slick.domain.Experience;
import org.slick.domain.ExperienceKind;
import org.slick.dto.Dtos.ExperienceDto;
import org.slick.dto.Dtos.ExperienceRequest;
import org.slick.error.ApiErrors.BadRequestException;
import org.slick.error.ApiErrors.NotFoundException;
import org.slick.repo.ExperienceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
public class ExperienceService {

    private final ExperienceRepository repo;

    public ExperienceService(ExperienceRepository repo) {
        this.repo = repo;
    }

    @Transactional(readOnly = true)
    public List<ExperienceDto> list() {
        return repo.findAllByOrderBySortOrderAscStartsOnDesc().stream().map(ExperienceService::toDto).toList();
    }

    @Transactional
    public ExperienceDto create(ExperienceRequest req) {
        Experience e = Experience.create(kind(req.kind()), req.organization().trim(), req.role().trim(), blank(req.location()),
                req.startsOn(), req.endsOn(), blank(req.summary()), cleanStack(req.stack()), req.sortOrder());
        checkDates(e.getStartsOn(), e.getEndsOn());
        return toDto(repo.save(e));
    }

    @Transactional
    public ExperienceDto update(UUID id, ExperienceRequest req) {
        Experience e = find(id);
        checkDates(req.startsOn(), req.endsOn());
        e.update(kind(req.kind()), req.organization().trim(), req.role().trim(), blank(req.location()), req.startsOn(),
                req.endsOn(), blank(req.summary()), cleanStack(req.stack()), req.sortOrder());
        return toDto(e);
    }

    @Transactional
    public void delete(UUID id) {
        repo.delete(find(id));
    }

    private Experience find(UUID id) {
        return repo.findById(id).orElseThrow(() -> new NotFoundException("Entry not found."));
    }

    static ExperienceDto toDto(Experience e) {
        return new ExperienceDto(e.getId(), e.getKind().name(), e.getOrganization(), e.getRole(), e.getLocation(),
                e.getStartsOn(), e.getEndsOn(), e.getSummary(), e.getStack(), e.getSortOrder());
    }

    private static ExperienceKind kind(String raw) {
        try {
            return ExperienceKind.valueOf(raw.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Kind must be EMPLOYMENT or CONTRACT.");
        }
    }

    private static void checkDates(java.time.LocalDate starts, java.time.LocalDate ends) {
        if (ends != null && ends.isBefore(starts)) {
            throw new BadRequestException("The end date cannot be before the start date.");
        }
    }

    private static List<String> cleanStack(List<String> stack) {
        if (stack == null) return List.of();
        return stack.stream().filter(s -> s != null && !s.isBlank()).map(String::trim).distinct().limit(30).toList();
    }

    private static String blank(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
