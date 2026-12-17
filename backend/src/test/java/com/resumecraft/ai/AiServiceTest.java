package com.resumecraft.ai;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.resumecraft.ai.dto.RewriteBulletRequest;
import com.resumecraft.ai.dto.SuggestionResponse;
import com.resumecraft.ai.dto.TailorRequest;
import com.resumecraft.ai.dto.TailorResponse;
import com.resumecraft.common.AiUnavailableException;
import com.resumecraft.config.AiProperties;
import com.resumecraft.resume.dto.ResumeData;
import java.util.List;
import org.junit.jupiter.api.Test;

class AiServiceTest {

    @Test
    void reportsUnavailableWhenNoApiKeyIsConfigured() {
        AiService service = new AiService(new StubLlmClient(false, "{}"), new ObjectMapper(), properties(false));

        assertThatThrownBy(() -> service.generateSummary(sampleData(), null))
                .isInstanceOf(AiUnavailableException.class);
    }

    @Test
    void parsesBulletSuggestionAndStripsCodeFences() {
        String modelReply = "```json\n"
                + "{\"suggestion\": \"Led the migration of the billing service.\", "
                + "\"notes\": [\"Add a measurable outcome if you have one.\"]}\n```";
        AiService service = new AiService(new StubLlmClient(true, modelReply), new ObjectMapper(), properties(true));

        SuggestionResponse response = service.rewriteBullet(
                new RewriteBulletRequest("Worked on billing", "Backend Engineer", "Acme", null));

        assertThat(response.original()).isEqualTo("Worked on billing");
        assertThat(response.suggestion()).isEqualTo("Led the migration of the billing service.");
        assertThat(response.notes()).containsExactly("Add a measurable outcome if you have one.");
    }

    @Test
    void fallsBackToTheOriginalTextWhenNoSuggestionIsReturned() {
        AiService service = new AiService(
                new StubLlmClient(true, "{\"suggestion\": \"\", \"notes\": [\"What did you build?\"]}"),
                new ObjectMapper(), properties(true));

        SuggestionResponse response = service.rewriteBullet(
                new RewriteBulletRequest("Did stuff", null, null, null));

        assertThat(response.suggestion()).isEqualTo("Did stuff");
        assertThat(response.notes()).containsExactly("What did you build?");
    }

    @Test
    void clampsTheTailorScoreAndReadsArrays() {
        String modelReply = "{\"score\": 140, \"missingKeywords\": [\"Kubernetes\"], "
                + "\"reasons\": [\"Strong backend fit\"], \"summarySuggestion\": \"Backend engineer with depth.\", "
                + "\"skillGroups\": [{\"category\": \"Cloud\", \"items\": [\"AWS\"]}], \"notes\": []}";
        AiService service = new AiService(new StubLlmClient(true, modelReply), new ObjectMapper(), properties(true));

        TailorResponse response = service.tailor(new TailorRequest(sampleData(), "We need Kubernetes and AWS."));

        assertThat(response.score()).isEqualTo(100);
        assertThat(response.missingKeywords()).containsExactly("Kubernetes");
        assertThat(response.reasons()).containsExactly("Strong backend fit");
        assertThat(response.summarySuggestion()).isEqualTo("Backend engineer with depth.");
        assertThat(response.skillGroups()).hasSize(1);
        assertThat(response.skillGroups().get(0).category()).isEqualTo("Cloud");
        assertThat(response.skillGroups().get(0).items()).containsExactly("AWS");
    }

    @Test
    void statusReflectsTheConfiguredModel() {
        AiService service = new AiService(new StubLlmClient(true, "{}"), new ObjectMapper(), properties(true));

        assertThat(service.status().configured()).isTrue();
        assertThat(service.status().model()).isEqualTo("test-model");
    }

    private static AiProperties properties(boolean withKey) {
        return new AiProperties("openai-compatible", "https://example.test/v1",
                withKey ? "test-key" : "", "test-model", 30, 30);
    }

    private static ResumeData sampleData() {
        return new ResumeData(
                new ResumeData.PersonalInfo("Jane Doe", "Backend Engineer", "jane@example.com", "", "Berlin",
                        "", "", ""),
                "",
                List.of(),
                List.of(new ResumeData.ExperienceItem("e1", "Acme", "Backend Engineer", "Remote",
                        "2020", "", true, List.of("Built a billing service"))),
                List.of(),
                List.of(new ResumeData.SkillGroup("s1", "Languages", List.of("Java"))),
                List.of(),
                List.of());
    }

    /** Deterministic {@link LlmClient} that never touches the network. */
    private static final class StubLlmClient implements LlmClient {

        private final boolean configured;
        private final String response;

        StubLlmClient(boolean configured, String response) {
            this.configured = configured;
            this.response = response;
        }

        @Override
        public boolean isConfigured() {
            return configured;
        }

        @Override
        public String complete(String systemPrompt, String userPrompt) {
            return response;
        }
    }
}
