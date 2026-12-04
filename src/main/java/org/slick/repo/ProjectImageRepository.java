package org.slick.repo;

import org.slick.domain.ProjectImage;
import org.slick.domain.ProjectImageId;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface ProjectImageRepository extends JpaRepository<ProjectImage, ProjectImageId> {

    long countByImage_Id(UUID imageId);
}
