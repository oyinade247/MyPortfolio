package org.slick.security;

import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.slick.config.AppProperties;
import org.slick.dto.Dtos;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;

@Service
public class JwtService {

    public static final String ADMIN_SUBJECT = "admin";

    private final SecretKey key;
    private final Duration ttl;

    public JwtService(AppProperties props) {
        String secret = props.jwt() == null || props.jwt().secret() == null ? "" : props.jwt().secret();
        byte[] bytes = secret.getBytes(StandardCharsets.UTF_8);
        if (bytes.length < 32) {
            throw new IllegalStateException("JWT_SECRET must be set and at least 32 bytes long.");
        }
        this.key = Keys.hmacShaKeyFor(bytes);
        this.ttl = props.jwt().ttlOrDefault();
    }

    public Dtos.LoginResponse issue() {
        Instant now = Instant.now();
        Instant expires = now.plus(ttl);
        String token = Jwts.builder()
                .subject(ADMIN_SUBJECT)
                .issuedAt(Date.from(now))
                .expiration(Date.from(expires))
                .signWith(key)
                .compact();
        return new Dtos.LoginResponse(token, expires);
    }

    public boolean isValid(String token) {
        try {
            String subject = Jwts.parser().verifyWith(key).build()
                    .parseSignedClaims(token).getPayload().getSubject();
            return ADMIN_SUBJECT.equals(subject);
        } catch (JwtException | IllegalArgumentException e) {
            return false;
        }
    }
}
