package org.slick.domain;

import jakarta.persistence.Embeddable;

import java.io.Serializable;
import java.util.Objects;
import java.util.UUID;

@Embeddable
public class ProjectImageId implements Serializable {

    private UUID projectId;
    private UUID imageId;

    protected ProjectImageId() {
    }

    public ProjectImageId(UUID projectId, UUID imageId) {
        this.projectId = projectId;
        this.imageId = imageId;
    }

    public UUID getProjectId() { return projectId; }
    public UUID getImageId() { return imageId; }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof ProjectImageId that)) return false;
        return Objects.equals(projectId, that.projectId) && Objects.equals(imageId, that.imageId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(projectId, imageId);
    }
}
