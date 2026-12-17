package com.resumecraft.resume.importer;

import com.resumecraft.resume.importer.dto.ParseTextRequest;
import com.resumecraft.resume.importer.dto.ParsedResumeResponse;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/**
 * Stateless resume import endpoints. Both routes require an authenticated user
 * (enforced by the security filter chain) and persist nothing.
 */
@RestController
@RequestMapping("/api/resumes/import")
public class ResumeImportController {

    private final ResumeImportService importService;

    public ResumeImportController(ResumeImportService importService) {
        this.importService = importService;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ParsedResumeResponse importFile(@RequestParam("file") MultipartFile file) {
        return importService.importFile(file);
    }

    @PostMapping(value = "/text", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ParsedResumeResponse importText(@Valid @RequestBody ParseTextRequest request) {
        return importService.parseText(request.text());
    }
}
