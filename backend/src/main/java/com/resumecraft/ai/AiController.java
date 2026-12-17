package com.resumecraft.ai;

import com.resumecraft.ai.dto.AiStatusResponse;
import com.resumecraft.ai.dto.ResumeAssistRequest;
import com.resumecraft.ai.dto.RewriteBulletRequest;
import com.resumecraft.ai.dto.SkillSuggestionResponse;
import com.resumecraft.ai.dto.SuggestionResponse;
import com.resumecraft.ai.dto.TailorRequest;
import com.resumecraft.ai.dto.TailorResponse;
import com.resumecraft.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * AI assistance endpoints. All routes require an authenticated user and are
 * rate-limited per user. The LLM is only ever called from the backend.
 */
@RestController
@RequestMapping("/api/ai")
public class AiController {

    private final AiService aiService;
    private final AiRateLimiter rateLimiter;

    public AiController(AiService aiService, AiRateLimiter rateLimiter) {
        this.aiService = aiService;
        this.rateLimiter = rateLimiter;
    }

    /** Tells the client whether AI features are enabled and which model is used. */
    @GetMapping("/status")
    public AiStatusResponse status() {
        return aiService.status();
    }

    @PostMapping("/rewrite-bullet")
    public SuggestionResponse rewriteBullet(@AuthenticationPrincipal UserPrincipal principal,
                                            @Valid @RequestBody RewriteBulletRequest request) {
        rateLimiter.checkAndRecord(principal.id());
        return aiService.rewriteBullet(request);
    }

    @PostMapping("/summary")
    public SuggestionResponse summary(@AuthenticationPrincipal UserPrincipal principal,
                                      @Valid @RequestBody ResumeAssistRequest request) {
        rateLimiter.checkAndRecord(principal.id());
        return aiService.generateSummary(request.data(), request.jobDescription());
    }

    @PostMapping("/skills")
    public SkillSuggestionResponse skills(@AuthenticationPrincipal UserPrincipal principal,
                                          @Valid @RequestBody ResumeAssistRequest request) {
        rateLimiter.checkAndRecord(principal.id());
        return aiService.suggestSkills(request.data(), request.jobDescription());
    }

    @PostMapping("/tailor")
    public TailorResponse tailor(@AuthenticationPrincipal UserPrincipal principal,
                                 @Valid @RequestBody TailorRequest request) {
        rateLimiter.checkAndRecord(principal.id());
        return aiService.tailor(request);
    }
}
