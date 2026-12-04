package org.slick.web.publicapi;

import org.slick.dto.Dtos.*;
import org.slick.service.ExperienceService;
import org.slick.service.ProfileService;
import org.slick.service.SiteLinkService;
import org.slick.service.ProjectService;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.util.List;

@RestController
@RequestMapping("/api/v1")
public class PublicApiController {

    private static final CacheControl PROJECT_CACHE = CacheControl.maxAge(Duration.ofSeconds(60))
            .cachePublic().staleWhileRevalidate(Duration.ofSeconds(300));
    private static final CacheControl SLOW_CACHE = CacheControl.maxAge(Duration.ofMinutes(5))
            .cachePublic().staleWhileRevalidate(Duration.ofHours(1));

    private final ProjectService projects;
    private final ProfileService profile;
    private final ExperienceService experience;
    private final SiteLinkService links;

    public PublicApiController(ProjectService projects, ProfileService profile, ExperienceService experience, SiteLinkService links) {
        this.projects = projects;
        this.profile = profile;
        this.experience = experience;
        this.links = links;
    }

    @GetMapping("/experience")
    ResponseEntity<java.util.List<org.slick.dto.Dtos.ExperienceDto>> experience() {
        return ResponseEntity.ok().cacheControl(PROJECT_CACHE).body(experience.list());
    }

    @GetMapping("/links")
    ResponseEntity<java.util.List<org.slick.dto.Dtos.SiteLinkDto>> links() {
        return ResponseEntity.ok().cacheControl(PROJECT_CACHE).body(links.list());
    }

    @GetMapping("/projects")
    ResponseEntity<List<ProjectSummary>> list(@RequestParam(required = false) String tag,
                                              @RequestParam(required = false) Boolean featured) {
        return ResponseEntity.ok().cacheControl(PROJECT_CACHE).body(projects.listPublished(tag, featured));
    }

    @GetMapping("/projects/{slug}")
    ResponseEntity<ProjectDetail> detail(@PathVariable String slug) {
        return ResponseEntity.ok().cacheControl(PROJECT_CACHE).body(projects.getPublished(slug));
    }

    @GetMapping("/tags")
    ResponseEntity<List<TagCount>> tags() {
        return ResponseEntity.ok().cacheControl(SLOW_CACHE).body(projects.tagCounts());
    }

    @GetMapping("/profile")
    ResponseEntity<ProfileDto> profile() {
        return ResponseEntity.ok().cacheControl(PROJECT_CACHE).body(profile.profile());
    }
}
