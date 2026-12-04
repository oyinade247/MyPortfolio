package org.slick.repo;

import org.slick.domain.SiteLink;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface SiteLinkRepository extends JpaRepository<SiteLink, UUID> {

    List<SiteLink> findAllByOrderBySortOrderAsc();
}
