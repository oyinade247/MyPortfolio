package org.slick.domain;

import jakarta.persistence.*;

@Entity
@Table(name = "project_images")
public class ProjectImage {

    @EmbeddedId
    private ProjectImageId id;

    @MapsId("projectId")
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "project_id")
    private Project project;

    @MapsId("imageId")
    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "image_id")
    private Image image;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private ImageRole role;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    protected ProjectImage() {
    }

    public ProjectImage(Project project, Image image, ImageRole role, int sortOrder) {
        this.project = project;
        this.image = image;
        this.role = role;
        this.sortOrder = sortOrder;
        this.id = new ProjectImageId(project.getId(), image.getId());
    }

    public Project getProject() { return project; }
    public Image getImage() { return image; }
    public ImageRole getRole() { return role; }
    public int getSortOrder() { return sortOrder; }
}
