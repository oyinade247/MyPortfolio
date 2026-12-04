package org.slick.web.admin;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.slick.dto.Dtos.LoginRequest;
import org.slick.dto.Dtos.LoginResponse;
import org.slick.security.AdminAuthService;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/auth")
public class AdminAuthController {

    private final AdminAuthService auth;

    public AdminAuthController(AdminAuthService auth) {
        this.auth = auth;
    }

    @PostMapping("/login")
    ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest req, HttpServletRequest http) {
        // Behind Render's proxy, server.forward-headers-strategy=native makes getRemoteAddr() the real client.
        LoginResponse response = auth.login(http.getRemoteAddr(), req.email(), req.password());
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(response);
    }
}
