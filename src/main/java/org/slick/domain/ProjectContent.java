package org.slick.domain;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "project_content")
public class ProjectContent {

    @Id
    @Column(name = "project_id")
    private UUID projectId;

    @MapsId
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "project_id")
    private Project project;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "executive", nullable = false, columnDefinition = "jsonb")
    private JsonNode executive;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "architect", nullable = false, columnDefinition = "jsonb")
    private JsonNode architect;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @PreUpdate
    @PrePersist
    void touch() {
        updatedAt = Instant.now();
    }

    public Project getProject() { return project; }
    public void setProject(Project project) { this.project = project; }
    public JsonNode getExecutive() { return executive; }
    public void setExecutive(JsonNode executive) { this.executive = executive; }
    public JsonNode getArchitect() { return architect; }
    public void setArchitect(JsonNode architect) { this.architect = architect; }
    public Instant getUpdatedAt() { return updatedAt; }
}
