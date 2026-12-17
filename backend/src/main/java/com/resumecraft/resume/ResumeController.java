package com.resumecraft.resume;

import com.resumecraft.resume.dto.CreateResumeRequest;
import com.resumecraft.resume.dto.RenameResumeRequest;
import com.resumecraft.resume.dto.ResumeResponse;
import com.resumecraft.resume.dto.ResumeSummaryResponse;
import com.resumecraft.resume.dto.UpdateResumeRequest;
import com.resumecraft.security.UserPrincipal;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/resumes")
public class ResumeController {

    private final ResumeService resumeService;

    public ResumeController(ResumeService resumeService) {
        this.resumeService = resumeService;
    }

    @GetMapping
    public List<ResumeSummaryResponse> list(@AuthenticationPrincipal UserPrincipal principal) {
        return resumeService.list(principal.id());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ResumeResponse create(@AuthenticationPrincipal UserPrincipal principal,
                                 @Valid @RequestBody CreateResumeRequest request) {
        return resumeService.create(principal.id(), request.title(), request.templateKey(), request.data());
    }

    @GetMapping("/{resumeId}")
    public ResumeResponse get(@AuthenticationPrincipal UserPrincipal principal,
                              @PathVariable UUID resumeId) {
        return resumeService.get(principal.id(), resumeId);
    }

    @PutMapping("/{resumeId}")
    public ResumeResponse update(@AuthenticationPrincipal UserPrincipal principal,
                                 @PathVariable UUID resumeId,
                                 @Valid @RequestBody UpdateResumeRequest request) {
        return resumeService.update(principal.id(), resumeId, request.title(), request.templateKey(), request.data());
    }

    @PatchMapping("/{resumeId}")
    public ResumeResponse rename(@AuthenticationPrincipal UserPrincipal principal,
                                 @PathVariable UUID resumeId,
                                 @Valid @RequestBody RenameResumeRequest request) {
        return resumeService.rename(principal.id(), resumeId, request.title());
    }

    @PostMapping("/{resumeId}/duplicate")
    @ResponseStatus(HttpStatus.CREATED)
    public ResumeResponse duplicate(@AuthenticationPrincipal UserPrincipal principal,
                                    @PathVariable UUID resumeId) {
        return resumeService.duplicate(principal.id(), resumeId);
    }

    @DeleteMapping("/{resumeId}")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal UserPrincipal principal,
                                       @PathVariable UUID resumeId) {
        resumeService.delete(principal.id(), resumeId);
        return ResponseEntity.noContent().build();
    }
}
