package org.slick.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.JsonNodeFactory;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.slick.config.CacheConfig;
import org.slick.domain.*;
import org.slick.dto.Dtos;
import org.slick.dto.Dtos.*;
import org.slick.error.ApiErrors.*;
import org.slick.repo.ImageRepository;
import org.slick.repo.ProjectRepository;
import org.slick.repo.TagRepository;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.function.Function;

@Service
public class ProjectService {

    static final int MAX_JSON_CHARS = 50_000;
    static final int MAX_NODES = 40;
    static final int MAX_EDGES = 80;
    static final int MIN_NODES_FOR_TOPOLOGY_HERO = 2;

    private final ProjectRepository projects;
    private final TagRepository tags;
    private final ImageRepository images;
    private final CacheInvalidator cache;

    public ProjectService(ProjectRepository projects, TagRepository tags, ImageRepository images, CacheInvalidator cache) {
        this.projects = projects;
        this.tags = tags;
        this.images = images;
        this.cache = cache;
    }

    // ---------- public reads (cached) ----------

    @Cacheable(cacheNames = CacheConfig.PROJECTS, key = "'list:' + #tag + ':' + #featured")
    @Transactional(readOnly = true)
    public List<ProjectSummary> listPublished(String tag, Boolean featured) {
        return projects.findByStatusOrderBySortOrderAsc(ProjectStatus.PUBLISHED).stream()
                .filter(p -> tag == null || p.getTags().stream().anyMatch(t -> t.getSlug().equals(tag)))
                .filter(p -> !Boolean.TRUE.equals(featured) || p.isFeatured())
                .map(this::toSummary)
                .toList();
    }

    @Cacheable(cacheNames = CacheConfig.PROJECTS, key = "'detail:' + #slug")
    @Transactional(readOnly = true)
    public ProjectDetail getPublished(String slug) {
        return projects.findBySlug(slug)
                .filter(p -> p.getStatus() == ProjectStatus.PUBLISHED)
                .map(this::toDetail)
                .orElseThrow(() -> new NotFoundException("Project not found."));
    }

    @Cacheable(cacheNames = CacheConfig.TAGS, key = "'all'")
    @Transactional(readOnly = true)
    public List<TagCount> tagCounts() {
        Map<String, TagCount> counts = new TreeMap<>();
        for (Project p : projects.findByStatusOrderBySortOrderAsc(ProjectStatus.PUBLISHED)) {
            for (Tag t : p.getTags()) {
                counts.merge(t.getSlug(), new TagCount(t.getSlug(), t.getName(), 1), (a, b) -> new TagCount(a.slug(), a.name(), a.count() + 1));
            }
        }
        return counts.values().stream().sorted(Comparator.comparing(TagCount::name)).toList();
    }

    // ---------- admin reads ----------

    @Transactional(readOnly = true)
    public List<ProjectSummary> listAll() {
        return projects.findAllByOrderBySortOrderAsc().stream().map(this::toSummary).toList();
    }

    @Transactional(readOnly = true)
    public ProjectDetail getAny(UUID id) {
        return toDetail(load(id));
    }

    // ---------- admin writes ----------

    @Transactional
    public ProjectDetail create(ProjectRequest req) {
        if (projects.existsBySlug(req.slug())) {
            throw new ConflictException("That slug is already used by another project.");
        }
        Project p = new Project();
        p.setStatus(ProjectStatus.DRAFT);
        p.setSortOrder(projects.findAllByOrderBySortOrderAsc().stream().mapToInt(Project::getSortOrder).max().orElse(0) + 1);
        ProjectContent content = new ProjectContent();
        content.setProject(p);
        p.setContent(content);
        ProjectTopology topology = new ProjectTopology();
        topology.setProject(p);
        p.setTopology(topology);
        applyFields(p, req);
        Project saved = projects.save(p);
        applyRelations(saved, req);
        cache.evictAfterCommit();
        return toDetail(saved);
    }

    @Transactional
    public ProjectDetail update(UUID id, int expectedVersion, ProjectRequest req) {
        Project p = load(id);
        if (p.getVersion() != expectedVersion) {
            throw new VersionConflictException();
        }
        if (projects.existsBySlugAndIdNot(req.slug(), id)) {
            throw new ConflictException("That slug is already used by another project.");
        }
        applyFields(p, req);
        applyRelations(p, req);
        cache.evictAfterCommit();
        return toDetail(p);
    }

    @Transactional
    public void delete(UUID id) {
        projects.delete(load(id));
        cache.evictAfterCommit();
    }

    @Transactional
    public ProjectDetail publish(UUID id) {
        Project p = load(id);
        boolean hasCover = p.getImages().stream().anyMatch(pi -> pi.getRole() == ImageRole.COVER);
        int nodes = topologyNodes(p);
        if (!hasCover && nodes < MIN_NODES_FOR_TOPOLOGY_HERO) {
            throw new UnprocessableException("Add a cover image, or at least 2 topology nodes, before publishing.");
        }
        if (p.getHeroMode() == HeroMode.SCREENSHOT && !hasCover) {
            throw new UnprocessableException("Hero is set to screenshot, but there is no cover image.");
        }
        if (p.getHeroMode() == HeroMode.TOPOLOGY && nodes < MIN_NODES_FOR_TOPOLOGY_HERO) {
            throw new UnprocessableException("Hero is set to topology, but the topology has fewer than 2 nodes.");
        }
        p.setStatus(ProjectStatus.PUBLISHED);
        cache.evictAfterCommit();
        return toDetail(p);
    }

    @Transactional
    public ProjectDetail unpublish(UUID id) {
        Project p = load(id);
        p.setStatus(ProjectStatus.DRAFT);
        cache.evictAfterCommit();
        return toDetail(p);
    }

    @Transactional
    public void reorder(List<ReorderItem> items) {
        for (ReorderItem item : items) {
            load(item.id()).setSortOrder(item.sortOrder());
        }
        cache.evictAfterCommit();
    }

    // ---------- helpers ----------

    private Project load(UUID id) {
        return projects.findWithDetailsById(id).orElseThrow(() -> new NotFoundException("Project not found."));
    }

    private void applyFields(Project p, ProjectRequest req) {
        p.setTitle(req.title().trim());
        p.setSlug(req.slug());
        p.setSummary(req.summary().trim());
        p.setFeatured(req.featured());
        p.setHeroMode(parseEnum(HeroMode.class, req.heroMode(), HeroMode.AUTO, "heroMode"));
        p.setDefaultLens(parseEnum(LensMode.class, req.defaultLens(), LensMode.EXECUTIVE, "defaultLens"));
        p.setStartedOn(req.startedOn());
        p.setCompletedOn(req.completedOn());

        ProjectContent content = p.getContent();
        content.setExecutive(checkJson(req.executive(), "executive"));
        content.setArchitect(checkJson(req.architect(), "architect"));

        JsonNode graph = checkJson(req.topology(), "topology");
        if (graph.path("nodes").size() > MAX_NODES) {
            throw new BadRequestException("A topology can have at most " + MAX_NODES + " nodes.");
        }
        if (graph.path("edges").size() > MAX_EDGES) {
            throw new BadRequestException("A topology can have at most " + MAX_EDGES + " edges.");
        }
        p.getTopology().setGraph(graph);
    }

    private void applyRelations(Project p, ProjectRequest req) {
        applyTags(p, req.tags());
        applyLinks(p, req.links());
        applyImages(p, req.coverImageId(), req.galleryImageIds());
    }

    private void applyTags(Project p, List<String> names) {
        p.getTags().clear();
        if (names == null) {
            return;
        }
        for (String raw : new LinkedHashSet<>(names)) {
            String name = raw == null ? "" : raw.trim();
            if (name.isEmpty()) {
                continue;
            }
            String slug = slugify(name);
            Tag tag = tags.findBySlug(slug).orElseGet(() -> tags.save(new Tag(name, slug)));
            p.getTags().add(tag);
        }
    }

    private void applyLinks(Project p, List<LinkRequest> links) {
        p.getLinks().clear();
        if (links == null) {
            return;
        }
        int order = 0;
        for (LinkRequest l : links) {
            if (!l.url().startsWith("https://")) {
                throw new BadRequestException("Links must start with https://");
            }
            LinkKind kind = parseEnum(LinkKind.class, l.kind(), null, "link kind");
            p.getLinks().add(new ProjectLink(p, kind, l.label(), l.url(), order++));
        }
    }

    private void applyImages(Project p, UUID coverId, List<UUID> galleryIds) {
        p.getImages().clear();
        // Flush the cleared collection before re-adding, so the unique "one cover" index is not violated mid-transaction.
        projects.flush();
        if (coverId != null) {
            p.getImages().add(new ProjectImage(p, findImage(coverId), ImageRole.COVER, 0));
        }
        if (galleryIds != null) {
            int order = 0;
            for (UUID id : new LinkedHashSet<>(galleryIds)) {
                if (id.equals(coverId)) {
                    continue;
                }
                p.getImages().add(new ProjectImage(p, findImage(id), ImageRole.GALLERY, order++));
            }
        }
    }

    private Image findImage(UUID id) {
        return images.findById(id).orElseThrow(() -> new BadRequestException("An image in the request does not exist."));
    }

    private ProjectSummary toSummary(Project p) {
        return new ProjectSummary(p.getId(), p.getSlug(), p.getTitle(), p.getSummary(), p.getStatus().name(),
                p.getVersion(), p.getSortOrder(), p.isFeatured(), p.getHeroMode().name(), p.getDefaultLens().name(),
                p.getStartedOn(), p.getCompletedOn(), tagDtos(p), cover(p), topologyNodes(p));
    }

    private ProjectDetail toDetail(Project p) {
        ProjectContent c = p.getContent();
        ProjectTopology t = p.getTopology();
        return new ProjectDetail(p.getId(), p.getSlug(), p.getTitle(), p.getSummary(), p.getStatus().name(),
                p.getVersion(), p.getSortOrder(), p.isFeatured(), p.getHeroMode().name(), p.getDefaultLens().name(),
                p.getStartedOn(), p.getCompletedOn(), tagDtos(p),
                p.getLinks().stream().map(l -> new LinkDto(l.getKind().name(), l.getLabel(), l.getUrl())).toList(),
                cover(p),
                p.getImages().stream().filter(pi -> pi.getRole() == ImageRole.GALLERY).map(pi -> imageDto(pi.getImage())).toList(),
                c == null ? emptyObject() : c.getExecutive(),
                c == null ? emptyObject() : c.getArchitect(),
                t == null ? emptyObject() : t.getGraph(),
                p.getUpdatedAt());
    }

    private static List<TagDto> tagDtos(Project p) {
        return p.getTags().stream()
                .sorted(Comparator.comparing(Tag::getName))
                .map(t -> new TagDto(t.getSlug(), t.getName()))
                .toList();
    }

    private static ImageDto cover(Project p) {
        return p.getImages().stream()
                .filter(pi -> pi.getRole() == ImageRole.COVER)
                .findFirst()
                .map(pi -> imageDto(pi.getImage()))
                .orElse(null);
    }

    static ImageDto imageDto(Image i) {
        return new ImageDto(i.getId(), i.getSecureUrl(), i.getWidth(), i.getHeight(), i.getAltText());
    }

    static int topologyNodes(Project p) {
        return p.getTopology() == null ? 0 : p.getTopology().getGraph().path("nodes").size();
    }

    private static JsonNode checkJson(JsonNode node, String field) {
        JsonNode value = node == null ? emptyObject() : node;
        if (value.toString().length() > MAX_JSON_CHARS) {
            throw new BadRequestException("The " + field + " content is larger than 50 KB.");
        }
        return value;
    }

    private static ObjectNode emptyObject() {
        return JsonNodeFactory.instance.objectNode();
    }

    static <E extends Enum<E>> E parseEnum(Class<E> type, String raw, E fallback, String field) {
        if (raw == null || raw.isBlank()) {
            if (fallback == null) {
                throw new BadRequestException("Missing " + field + ".");
            }
            return fallback;
        }
        try {
            return Enum.valueOf(type, raw.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Unknown " + field + ": " + raw);
        }
    }

    static String slugify(String name) {
        String s = name.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "-").replaceAll("^-|-$", "");
        if (s.isEmpty()) {
            throw new BadRequestException("Tag name must contain letters or numbers.");
        }
        return s;
    }
}
