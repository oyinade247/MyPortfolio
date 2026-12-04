package org.slick.web.admin;

import jakarta.validation.Valid;
import org.slick.dto.Dtos.*;
import org.slick.error.ApiErrors.BadRequestException;
import org.slick.service.ProjectService;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/projects")
public class AdminProjectController {

    private final ProjectService projects;

    public AdminProjectController(ProjectService projects) {
        this.projects = projects;
    }

    @GetMapping
    ResponseEntity<List<ProjectSummary>> list() {
        return noStore(projects.listAll());
    }

    @PostMapping
    ResponseEntity<ProjectDetail> create(@Valid @RequestBody ProjectRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).cacheControl(CacheControl.noStore()).body(projects.create(req));
    }

    @GetMapping("/{id}")
    ResponseEntity<ProjectDetail> get(@PathVariable UUID id) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(projects.getAny(id));
    }

    @PutMapping("/order")
    ResponseEntity<Void> reorder(@RequestBody List<@Valid ReorderItem> items) {
        projects.reorder(items);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{id}")
    ResponseEntity<ProjectDetail> update(@PathVariable UUID id,
                                         @RequestHeader("If-Match") String ifMatch,
                                         @Valid @RequestBody ProjectRequest req) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(projects.update(id, parseVersion(ifMatch), req));
    }

    @DeleteMapping("/{id}")
    ResponseEntity<Void> delete(@PathVariable UUID id) {
        projects.delete(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/publish")
    ResponseEntity<ProjectDetail> publish(@PathVariable UUID id) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(projects.publish(id));
    }

    @PostMapping("/{id}/unpublish")
    ResponseEntity<ProjectDetail> unpublish(@PathVariable UUID id) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(projects.unpublish(id));
    }

    private static ResponseEntity<List<ProjectSummary>> noStore(List<ProjectSummary> body) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(body);
    }

    /** Accepts W/"3", "3" or 3. */
    static int parseVersion(String ifMatch) {
        String cleaned = ifMatch.trim().replace("W/", "").replace("\"", "");
        try {
            return Integer.parseInt(cleaned);
        } catch (NumberFormatException e) {
            throw new BadRequestException("If-Match must contain the project version number.");
        }
    }
}
