package org.slick.domain;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "project_topology")
public class ProjectTopology {

    @Id
    @Column(name = "project_id")
    private UUID projectId;

    @MapsId
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "project_id")
    private Project project;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "graph", nullable = false, columnDefinition = "jsonb")
    private JsonNode graph;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @PreUpdate
    @PrePersist
    void touch() {
        updatedAt = Instant.now();
    }

    public Project getProject() { return project; }
    public void setProject(Project project) { this.project = project; }
    public JsonNode getGraph() { return graph; }
    public void setGraph(JsonNode graph) { this.graph = graph; }
    public Instant getUpdatedAt() { return updatedAt; }
}
