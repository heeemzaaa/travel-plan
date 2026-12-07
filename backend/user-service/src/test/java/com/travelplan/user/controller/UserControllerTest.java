package com.travelplan.user.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.travelplan.user.dto.LoginRequest;
import com.travelplan.user.dto.UserRequest;
import com.travelplan.user.model.Role;
import com.travelplan.user.model.User;
import com.travelplan.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class UserControllerTest {

    private static final String PASSWORD = "correct-password";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private User admin;
    private User member;

    @BeforeEach
    void setUp() {
        userRepository.deleteAll();
        admin = userRepository.save(user("admin@example.com", Role.ROLE_ADMIN));
        member = userRepository.save(user("member@example.com", Role.ROLE_USER));
    }

    @Test
    void userEndpointsRequireAuthenticationAndAdminRole() throws Exception {
        mockMvc.perform(get("/api/users"))
                .andExpect(status().isUnauthorized());

        String memberToken = login("member@example.com");
        mockMvc.perform(get("/api/users").header("Authorization", "Bearer " + memberToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminCanListFindCreateUpdateAndDeleteUsers() throws Exception {
        String adminToken = login("admin@example.com");

        mockMvc.perform(get("/api/users").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2));
        mockMvc.perform(get("/api/users/{id}", member.getId()).header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("member@example.com"));

        MvcResult createResult = mockMvc.perform(post("/api/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsBytes(
                                new UserRequest("new@example.com", "password123", "New User", Role.ROLE_USER, true))))
                .andExpect(status().isCreated())
                .andExpect(header().exists("Location"))
                .andExpect(jsonPath("$.email").value("new@example.com"))
                .andReturn();
        JsonNode created = objectMapper.readTree(createResult.getResponse().getContentAsByteArray());
        String createdId = created.get("id").asText();

        mockMvc.perform(put("/api/users/{id}", createdId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsBytes(
                                new UserRequest("updated@example.com", null, "Updated User", Role.ROLE_USER, false))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("updated@example.com"))
                .andExpect(jsonPath("$.fullName").value("Updated User"))
                .andExpect(jsonPath("$.active").value(false));

        mockMvc.perform(delete("/api/users/{id}", createdId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/users/{id}", createdId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isNotFound());
    }

    @Test
    void invalidUserRequestReturnsBadRequest() throws Exception {
        String adminToken = login("admin@example.com");

        mockMvc.perform(post("/api/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"not-an-email\",\"password\":\"short\",\"fullName\":\"\",\"role\":null}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Validation failed"));
    }

    @Test
    void missingUsersReturnNotFoundForReadUpdateAndDelete() throws Exception {
        String adminToken = login("admin@example.com");
        UUID missingId = UUID.randomUUID();
        String authorization = "Bearer " + adminToken;

        mockMvc.perform(get("/api/users/{id}", missingId).header("Authorization", authorization))
                .andExpect(status().isNotFound());
        mockMvc.perform(put("/api/users/{id}", missingId)
                        .header("Authorization", authorization)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsBytes(
                                new UserRequest("other@example.com", null, "Other User", Role.ROLE_USER, true))))
                .andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/users/{id}", missingId).header("Authorization", authorization))
                .andExpect(status().isNotFound());
    }

    @Test
    void duplicateEmailsReturnConflictOnCreateAndUpdate() throws Exception {
        String adminToken = login("admin@example.com");
        String authorization = "Bearer " + adminToken;

        mockMvc.perform(post("/api/users")
                        .header("Authorization", authorization)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsBytes(
                                new UserRequest("member@example.com", "password123", "Duplicate", Role.ROLE_USER, true))))
                .andExpect(status().isConflict());
        mockMvc.perform(put("/api/users/{id}", admin.getId())
                        .header("Authorization", authorization)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsBytes(
                                new UserRequest("member@example.com", null, "Admin", Role.ROLE_ADMIN, true))))
                .andExpect(status().isConflict());
    }

    private String login(String email) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsBytes(new LoginRequest(email, PASSWORD))))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsByteArray()).get("token").asText();
    }

    private User user(String email, Role role) {
        User user = new User();
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(PASSWORD));
        user.setFullName(role == Role.ROLE_ADMIN ? "Test Admin" : "Test Member");
        user.setRole(role);
        user.setActive(true);
        return user;
    }
}