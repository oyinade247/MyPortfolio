package org.slick.web.admin;

import jakarta.validation.Valid;
import org.slick.dto.Dtos.SiteLinkDto;
import org.slick.dto.Dtos.SiteLinkRequest;
import org.slick.service.SiteLinkService;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/links")
public class AdminLinkController {

    private final SiteLinkService links;

    public AdminLinkController(SiteLinkService links) {
        this.links = links;
    }

    @GetMapping
    ResponseEntity<List<SiteLinkDto>> list() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(links.list());
    }

    @PostMapping
    ResponseEntity<SiteLinkDto> create(@Valid @RequestBody SiteLinkRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(links.create(req));
    }

    @PutMapping("/{id}")
    ResponseEntity<SiteLinkDto> update(@PathVariable UUID id, @Valid @RequestBody SiteLinkRequest req) {
        return ResponseEntity.ok().body(links.update(id, req));
    }

    @DeleteMapping("/{id}")
    ResponseEntity<Void> delete(@PathVariable UUID id) {
        links.delete(id);
        return ResponseEntity.noContent().build();
    }
}
