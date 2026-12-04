package org.slick.repo;

import org.slick.domain.CvDocument;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CvDocumentRepository extends JpaRepository<CvDocument, Integer> {
}
