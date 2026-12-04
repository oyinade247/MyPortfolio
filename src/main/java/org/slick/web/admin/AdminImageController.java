package org.slick.web.admin;

import jakarta.validation.Valid;
import org.slick.dto.Dtos.*;
import org.slick.service.ImageService;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/images")
public class AdminImageController {

    private final ImageService images;

    public AdminImageController(ImageService images) {
        this.images = images;
    }

    @GetMapping
    ResponseEntity<List<ImageAdminDto>> list() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(images.list());
    }

    @PostMapping("/signature")
    ResponseEntity<SignatureResponse> signature() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(images.signature());
    }

    @PostMapping
    ResponseEntity<ImageAdminDto> register(@Valid @RequestBody ImageRegisterRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(images.register(req));
    }

    @PatchMapping("/{id}")
    ResponseEntity<ImageAdminDto> update(@PathVariable UUID id, @Valid @RequestBody ImageUpdateRequest req) {
        return ResponseEntity.ok().body(images.updateAltText(id, req.altText() == null ? "" : req.altText()));
    }

    @DeleteMapping("/{id}")
    ResponseEntity<Void> delete(@PathVariable UUID id) {
        images.delete(id);
        return ResponseEntity.noContent().build();
    }
}
