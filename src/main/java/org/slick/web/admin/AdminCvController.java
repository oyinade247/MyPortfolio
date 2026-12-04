package org.slick.web.admin;

import jakarta.validation.Valid;
import org.slick.dto.Dtos.CvDto;
import org.slick.dto.Dtos.CvRegisterRequest;
import org.slick.dto.Dtos.SignatureResponse;
import org.slick.service.CvService;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/cv")
public class AdminCvController {

    private final CvService cv;

    public AdminCvController(CvService cv) {
        this.cv = cv;
    }

    @GetMapping
    ResponseEntity<CvDto> current() {
        return cv.current().map(d -> ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(d))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PostMapping("/signature")
    ResponseEntity<SignatureResponse> signature() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(cv.signature());
    }

    @PostMapping
    ResponseEntity<CvDto> register(@Valid @RequestBody CvRegisterRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(cv.register(req));
    }

    @DeleteMapping
    ResponseEntity<Void> delete() {
        cv.delete();
        return ResponseEntity.noContent().build();
    }
}
