package org.slick.domain;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "experiences")
public class Experience {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 12)
    private ExperienceKind kind = ExperienceKind.EMPLOYMENT;

    @Column(nullable = false, length = 120)
    private String organization;

    @Column(nullable = false, length = 120)
    private String role;

    @Column(length = 120)
    private String location;

    @Column(name = "starts_on", nullable = false)
    private LocalDate startsOn;

    @Column(name = "ends_on")
    private LocalDate endsOn;

    @Column(length = 1000)
    private String summary;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "stack", nullable = false, columnDefinition = "jsonb")
    private List<String> stack = new ArrayList<>();

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    protected Experience() {
    }

    public UUID getId() { return id; }
    public ExperienceKind getKind() { return kind; }
    public String getOrganization() { return organization; }
    public String getRole() { return role; }
    public String getLocation() { return location; }
    public LocalDate getStartsOn() { return startsOn; }
    public LocalDate getEndsOn() { return endsOn; }
    public String getSummary() { return summary; }
    public List<String> getStack() { return stack; }
    public int getSortOrder() { return sortOrder; }
    public void setSortOrder(int sortOrder) { this.sortOrder = sortOrder; }

    public void update(ExperienceKind kind, String organization, String role, String location, LocalDate startsOn,
                       LocalDate endsOn, String summary, List<String> stack, int sortOrder) {
        this.kind = kind;
        this.organization = organization;
        this.role = role;
        this.location = location;
        this.startsOn = startsOn;
        this.endsOn = endsOn;
        this.summary = summary;
        this.stack = new ArrayList<>(stack);
        this.sortOrder = sortOrder;
        this.updatedAt = Instant.now();
    }

    @JsonIgnore
    public Instant getUpdatedAt() { return updatedAt; }

    public static Experience create(ExperienceKind kind, String organization, String role, String location, LocalDate startsOn,
                                    LocalDate endsOn, String summary, List<String> stack, int sortOrder) {
        Experience e = new Experience();
        e.update(kind, organization, role, location, startsOn, endsOn, summary, stack, sortOrder);
        return e;
    }
}
