package org.slick.web;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("local")
@Testcontainers
class ProjectApiTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16");

    @DynamicPropertySource
    static void props(DynamicPropertyRegistry r) {
        r.add("JWT_SECRET", () -> "test-secret-that-is-at-least-thirty-two-bytes-long");
        r.add("app.jwt.secret", () -> "test-secret-that-is-at-least-thirty-two-bytes-long");
        r.add("app.admin.email", () -> "admin@example.com");
        r.add("app.admin.password", () -> "local-admin-pass");
    }

    @Autowired
    MockMvc mvc;

    @Test
    void publicListShowsOnlySeededPublishedProjects() throws Exception {
        mvc.perform(get("/api/v1/projects"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].slug").value("order-ledger"))
                .andExpect(jsonPath("$[?(@.slug == 'draft-experiment')]").isEmpty());
    }



    @Test
    void draftIsNotVisibleToVisitors() throws Exception {
        mvc.perform(get("/api/v1/projects/draft-experiment")).andExpect(status().isNotFound());
    }

    @Test
    void adminRoutesRequireLogin() throws Exception {
        mvc.perform(get("/api/admin/projects")).andExpect(status().isUnauthorized());
    }

    @Test
    void wrongPasswordIsRejected() throws Exception {
        mvc.perform(post("/api/admin/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@example.com\",\"password\":\"nope\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void createUpdateAndPublishFlowWithOptimisticLocking() throws Exception {
        String token = login();

        MvcResult created = mvc.perform(withAuth(post("/api/admin/projects"), token, """
                        {"title":"Integration Project","slug":"integration-project","summary":"Created in a test",
                         "tags":["Java"],"links":[],"executive":{},"architect":{},
                         "topology":{"schemaVersion":1,"nodes":[{"id":"a","type":"service","label":"A","position":{"x":0,"y":0}},
                                     {"id":"b","type":"db","label":"B","position":{"x":1,"y":0}}],"edges":[]}}"""))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("DRAFT"))
                .andReturn();

        String id = extract(created.getResponse().getContentAsString(), "\"id\":\"([^\"]+)\"");
        String version = extract(created.getResponse().getContentAsString(), "\"version\":(\\d+)");

        mvc.perform(withAuth(put("/api/admin/projects/" + id), token, """
                        {"title":"Integration Project","slug":"integration-project","summary":"Created in a test",
                         "tags":["Java"],"links":[],"executive":{},"architect":{},
                         "topology":{"schemaVersion":1,"nodes":[{"id":"a","type":"service","label":"A","position":{"x":0,"y":0}},
                                     {"id":"b","type":"db","label":"B","position":{"x":1,"y":0}}],"edges":[]}}""")
                        .header("If-Match", "\"" + (Integer.parseInt(version) - 1) + "\""))
                .andExpect(status().isConflict());

        mvc.perform(withAuth(put("/api/admin/projects/" + id), token, """
                        {"title":"Integration Project","slug":"integration-project","summary":"Created in a test",
                         "tags":["Java"],"links":[],"executive":{},"architect":{},
                         "topology":{"schemaVersion":1,"nodes":[{"id":"a","type":"service","label":"A","position":{"x":0,"y":0}},
                                     {"id":"b","type":"db","label":"B","position":{"x":1,"y":0}}],"edges":[]}}""")
                        .header("If-Match", "\"" + version + "\""))
                .andExpect(status().isOk());

        mvc.perform(withAuth(post("/api/admin/projects/" + id + "/publish"), token, ""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PUBLISHED"));

        mvc.perform(get("/api/v1/projects/integration-project"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Integration Project"));
    }

    @Test
    void publishIsBlockedWithoutCoverOrTopology() throws Exception {
        String token = login();
        MvcResult created = mvc.perform(withAuth(post("/api/admin/projects"), token, """
                        {"title":"Empty","slug":"empty-project","summary":"No visuals","tags":[],"links":[],
                         "executive":{},"architect":{},"topology":{"schemaVersion":1,"nodes":[],"edges":[]}}"""))
                .andExpect(status().isCreated()).andReturn();
        String id = extract(created.getResponse().getContentAsString(), "\"id\":\"([^\"]+)\"");
        mvc.perform(withAuth(post("/api/admin/projects/" + id + "/publish"), token, ""))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void stubModeSignatureReturnsStubProvider() throws Exception {
        String token = login();
        mvc.perform(withAuth(post("/api/admin/images/signature"), token, ""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.provider").value("stub"));
    }

    private String login() throws Exception {
        MvcResult res = mvc.perform(post("/api/admin/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@example.com\",\"password\":\"local-admin-pass\"}"))
                .andExpect(status().isOk()).andReturn();
        return extract(res.getResponse().getContentAsString(), "\"token\":\"([^\"]+)\"");
    }

    private static MockHttpServletRequestBuilder withAuth(MockHttpServletRequestBuilder b, String token, String body) {
        return b.header("Authorization", "Bearer " + token).contentType(MediaType.APPLICATION_JSON).content(body);
    }

    private static String extract(String json, String regex) {
        Matcher m = Pattern.compile(regex).matcher(json);
        if (!m.find()) throw new IllegalStateException("Not found in: " + json);
        return m.group(1);
    }
}
