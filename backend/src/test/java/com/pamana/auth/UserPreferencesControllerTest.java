package com.pamana.auth;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.pamana.auth.dto.DifficultyPreferenceRequest;
import com.pamana.auth.dto.LoginRequest;
import com.pamana.auth.dto.RegisterRequest;
import com.pamana.common.DifficultyPreference;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class UserPreferencesControllerTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private UserRepository userRepository;
    @Autowired private ObjectMapper objectMapper;

    private String learnerToken;

    @BeforeEach
    void setup() throws Exception {
        userRepository.deleteAll();
        RegisterRequest reg = new RegisterRequest("Nene", "nene.pref@example.com", "pass1234", Role.LEARNER);
        mockMvc.perform(put("/api/preferences/difficulty")).andExpect(status().isForbidden());
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(reg)))
                .andExpect(status().isCreated());

        MvcResult login = mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(new LoginRequest("nene.pref@example.com", "pass1234"))))
                .andExpect(status().isOk())
                .andReturn();
        learnerToken = objectMapper.readTree(login.getResponse().getContentAsString()).get("token").asText();
    }

    @Test
    void learnerCanUpdatePreferredDifficulty() throws Exception {
        DifficultyPreferenceRequest req = new DifficultyPreferenceRequest(DifficultyPreference.CHALLENGE);
        mockMvc.perform(put("/api/preferences/difficulty")
                        .header("Authorization", "Bearer " + learnerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.preferredDifficulty", is("CHALLENGE")));
    }
}
