package org.slick.domain;

import jakarta.persistence.*;

import java.util.UUID;

@Entity
@Table(name = "site_links")
public class SiteLink {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = 60)
    private String label;

    @Column(nullable = false, length = 300)
    private String url;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    protected SiteLink() {
    }

    public SiteLink(String label, String url, int sortOrder) {
        this.label = label;
        this.url = url;
        this.sortOrder = sortOrder;
    }

    public UUID getId() { return id; }
    public String getLabel() { return label; }
    public String getUrl() { return url; }
    public int getSortOrder() { return sortOrder; }

    public void update(String label, String url, int sortOrder) {
        this.label = label;
        this.url = url;
        this.sortOrder = sortOrder;
    }
}
