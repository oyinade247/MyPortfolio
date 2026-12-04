package org.slick.domain;

import jakarta.persistence.*;

import java.util.UUID;

@Entity
@Table(name = "project_links")
public class ProjectLink {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "project_id", nullable = false)
    private Project project;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private LinkKind kind;

    @Column(length = 80)
    private String label;

    @Column(nullable = false, length = 500)
    private String url;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    protected ProjectLink() {
    }

    public ProjectLink(Project project, LinkKind kind, String label, String url, int sortOrder) {
        this.project = project;
        this.kind = kind;
        this.label = label;
        this.url = url;
        this.sortOrder = sortOrder;
    }

    public UUID getId() { return id; }
    public Project getProject() { return project; }
    public LinkKind getKind() { return kind; }
    public String getLabel() { return label; }
    public String getUrl() { return url; }
    public int getSortOrder() { return sortOrder; }
}
