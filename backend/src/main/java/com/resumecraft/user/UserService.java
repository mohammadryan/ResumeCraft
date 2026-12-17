package com.resumecraft.user;

import com.resumecraft.auth.RefreshTokenService;
import com.resumecraft.common.BadRequestException;
import com.resumecraft.common.NotFoundException;
import java.util.UUID;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * User profile and account-lifecycle operations.
 */
@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final RefreshTokenService refreshTokenService;

    public UserService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       RefreshTokenService refreshTokenService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.refreshTokenService = refreshTokenService;
    }

    @Transactional(readOnly = true)
    public User requireById(UUID id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Account not found."));
    }

    @Transactional
    public User updateDisplayName(UUID id, String displayName) {
        User user = requireById(id);
        user.setDisplayName(displayName.trim());
        return userRepository.save(user);
    }

    @Transactional
    public void changePassword(UUID id, String currentPassword, String newPassword) {
        User user = requireById(id);
        if (!passwordEncoder.matches(currentPassword, user.getPasswordHash())) {
            throw new BadRequestException("Current password is incorrect.");
        }
        if (passwordEncoder.matches(newPassword, user.getPasswordHash())) {
            throw new BadRequestException("New password must be different from the current password.");
        }
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        userRepository.save(user);
        // Any other session is invalidated once the password changes.
        refreshTokenService.revokeAllForUser(id);
    }

    /**
     * Deletes the account. Related resumes, versions, AI records and refresh tokens
     * are removed by database-level {@code ON DELETE CASCADE}.
     */
    @Transactional
    public void deleteAccount(UUID id) {
        if (!userRepository.existsById(id)) {
            throw new NotFoundException("Account not found.");
        }
        userRepository.deleteById(id);
    }
}
