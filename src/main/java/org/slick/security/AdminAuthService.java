package org.slick.security;

import org.slick.config.AppProperties;
import org.slick.dto.Dtos;
import org.slick.error.ApiErrors.TooManyRequestsException;
import org.slick.error.ApiErrors.UnauthorizedException;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

@Service
public class AdminAuthService {

    private final AppProperties props;
    private final JwtService jwt;
    private final LoginRateLimiter limiter;
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

    public AdminAuthService(AppProperties props, JwtService jwt, LoginRateLimiter limiter, Environment env) {
        this.props = props;
        this.jwt = jwt;
        this.limiter = limiter;
        if (env.acceptsProfiles(Profiles.of("prod")) && notBlank(props.admin().password())) {
            throw new IllegalStateException("ADMIN_PASSWORD (plain text) must not be set in production. Use ADMIN_PASSWORD_HASH.");
        }
        if (!notBlank(props.admin().passwordHash()) && !notBlank(props.admin().password())) {
            throw new IllegalStateException("Set ADMIN_PASSWORD_HASH (or ADMIN_PASSWORD for local development).");
        }
    }

    public Dtos.LoginResponse login(String clientKey, String email, String password) {
        if (!limiter.tryConsume(clientKey)) {
            throw new TooManyRequestsException("Too many login attempts. Wait 15 minutes.", LoginRateLimiter.RETRY_AFTER_SECONDS);
        }
        boolean emailMatches = notBlank(props.admin().email()) && props.admin().email().equalsIgnoreCase(email.trim());
        boolean passwordMatches = checkPassword(password);
        if (!(emailMatches && passwordMatches)) {
            throw new UnauthorizedException("Email or password is incorrect.");
        }
        return jwt.issue();
    }

    private boolean checkPassword(String password) {
        if (notBlank(props.admin().passwordHash())) {
            return encoder.matches(password, props.admin().passwordHash());
        }
        byte[] expected = props.admin().password().getBytes(StandardCharsets.UTF_8);
        byte[] actual = password.getBytes(StandardCharsets.UTF_8);
        return MessageDigest.isEqual(expected, actual);
    }

    private static boolean notBlank(String s) {
        return s != null && !s.isBlank();
    }
}
