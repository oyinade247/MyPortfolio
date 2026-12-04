package org.slick.repo;

import org.slick.domain.Project;
import org.slick.domain.ProjectStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ProjectRepository extends JpaRepository<Project, UUID> {

    @EntityGraph(attributePaths = {"content", "topology", "links", "tags", "images", "images.image"})
    List<Project> findAllByOrderBySortOrderAsc();

    @EntityGraph(attributePaths = {"content", "topology", "links", "tags", "images", "images.image"})
    List<Project> findByStatusOrderBySortOrderAsc(ProjectStatus status);

    @EntityGraph(attributePaths = {"content", "topology", "links", "tags", "images", "images.image"})
    Optional<Project> findWithDetailsById(UUID id);

    @EntityGraph(attributePaths = {"content", "topology", "links", "tags", "images", "images.image"})
    Optional<Project> findBySlug(String slug);

    boolean existsBySlug(String slug);

    boolean existsBySlugAndIdNot(String slug, UUID id);

    long countByStatus(ProjectStatus status);
}
