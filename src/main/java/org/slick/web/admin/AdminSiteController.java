package org.slick.web.admin;

import jakarta.validation.Valid;
import org.slick.dto.Dtos.PhotoRequest;
import org.slick.dto.Dtos.ProfileDto;
import org.slick.dto.Dtos.SectionsDto;
import org.slick.dto.Dtos.SoundRequest;
import org.slick.dto.Dtos.SoundSignatureResponse;
import org.slick.dto.Dtos.SiteUpdateRequest;
import org.slick.service.ProfileService;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/site")
public class AdminSiteController {

    private final ProfileService profile;

    public AdminSiteController(ProfileService profile) {
        this.profile = profile;
    }

    @GetMapping
    ResponseEntity<ProfileDto> get() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(profile.siteText());
    }

    @PutMapping
    ResponseEntity<ProfileDto> update(@Valid @RequestBody SiteUpdateRequest req) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(profile.updateSiteText(req));
    }

    @PutMapping("/photo")
    ResponseEntity<ProfileDto> setPhoto(@Valid @RequestBody PhotoRequest req) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(profile.setPhoto(req));
    }

    @PatchMapping("/photo")
    ResponseEntity<ProfileDto> setPhotoAlt(@RequestBody java.util.Map<String, String> body) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(profile.setPhotoAlt(body.get("alt")));
    }

    @DeleteMapping("/photo")
    ResponseEntity<ProfileDto> removePhoto() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(profile.removePhoto());
    }

    @PutMapping("/sections")
    ResponseEntity<ProfileDto> sections(@RequestBody SectionsDto req) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(profile.updateSections(req));
    }

    @PostMapping("/sound/signature")
    ResponseEntity<SoundSignatureResponse> soundSignature() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(profile.soundSignature());
    }

    @PutMapping("/sound")
    ResponseEntity<ProfileDto> setSound(@Valid @RequestBody SoundRequest req) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(profile.setSoundTrack(req));
    }

    @DeleteMapping("/sound")
    ResponseEntity<ProfileDto> removeSound() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(profile.removeSoundTrack());
    }
}
