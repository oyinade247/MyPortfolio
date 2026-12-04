package org.slick.web.admin;

import jakarta.validation.Valid;
import org.slick.dto.Dtos.ExperienceDto;
import org.slick.dto.Dtos.ExperienceRequest;
import org.slick.service.ExperienceService;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/experience")
public class AdminExperienceController {

    private final ExperienceService experience;

    public AdminExperienceController(ExperienceService experience) {
        this.experience = experience;
    }

    @GetMapping
    ResponseEntity<List<ExperienceDto>> list() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(experience.list());
    }

    @PostMapping
    ResponseEntity<ExperienceDto> create(@Valid @RequestBody ExperienceRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(experience.create(req));
    }

    @PutMapping("/{id}")
    ResponseEntity<ExperienceDto> update(@PathVariable UUID id, @Valid @RequestBody ExperienceRequest req) {
        return ResponseEntity.ok().body(experience.update(id, req));
    }

    @DeleteMapping("/{id}")
    ResponseEntity<Void> delete(@PathVariable UUID id) {
        experience.delete(id);
        return ResponseEntity.noContent().build();
    }
}
