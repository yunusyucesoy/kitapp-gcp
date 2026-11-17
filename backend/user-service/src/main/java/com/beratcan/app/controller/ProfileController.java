package com.beratcan.app.controller;

import com.beratcan.app.dto.request.ChangeEmailRequest;
import com.beratcan.app.dto.request.UpdateAcademicInfoRequest;
import com.beratcan.app.dto.request.UpdatePasswordRequest;
import com.beratcan.app.dto.request.UpdateProfileRequest;
import com.beratcan.app.dto.request.UpdateQuestionTargetRequest;
import com.beratcan.app.dto.response.ProfileAcademicResponse;
import com.beratcan.app.dto.response.ProfileDetailsResponse;
import com.beratcan.app.dto.response.QuestionTargetResponse;
import com.beratcan.app.dto.response.StudentStatsResponse;
import com.beratcan.app.dto.response.UserResponse;
import com.beratcan.app.entity.StudentProfile;
import com.beratcan.app.entity.User;
import com.beratcan.app.service.ProfileService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import jakarta.validation.Valid;

import java.util.Map;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/profile")
public class ProfileController {

    private final ProfileService profileService;

    @GetMapping("/me")
    public ResponseEntity<UserResponse> getMyProfile(Authentication authentication) {
        Long userId = Long.parseLong(authentication.getName());
        ProfileService.UserWithStreakUpdate result = profileService.getCurrentUserWithStreakUpdate(userId);
        return ResponseEntity.ok(new UserResponse(result.getUser(), result.isStreakUpdated()));
    }

    /**
     * Dashboard "Hızlı İstatistikler": toplam çözülen soru ve doğruluk oranı.
     * Aynı soruya birden çok cevap verildiyse SON cevap baz alınır.
     */
    @GetMapping("/stats")
    public ResponseEntity<StudentStatsResponse> getStats(Authentication authentication) {
        Long userId = Long.parseLong(authentication.getName());
        return ResponseEntity.ok(profileService.getStudentStats(userId));
    }

    @GetMapping("/academic")
    public ResponseEntity<ProfileAcademicResponse> getAcademicInfo(Authentication authentication) {
        Long userId = Long.parseLong(authentication.getName());
        User user = profileService.getCurrentUser(userId);
        return ResponseEntity.ok(ProfileAcademicResponse.fromStudentProfile(user.getStudentProfile()));
    }

    @PutMapping("/academic")
    public ResponseEntity<ProfileAcademicResponse> updateAcademicInfo(
            @Valid @RequestBody UpdateAcademicInfoRequest request,
            Authentication authentication) {
        Long userId = Long.parseLong(authentication.getName());
        StudentProfile updated = profileService.updateAcademicInfo(userId, request);
        return ResponseEntity.ok(ProfileAcademicResponse.fromStudentProfile(updated));
    }

    @GetMapping("/details")
    public ResponseEntity<ProfileDetailsResponse> getProfileDetails(Authentication authentication) {
        Long userId = Long.parseLong(authentication.getName());
        User user = profileService.getCurrentUser(userId);
        return ResponseEntity.ok(ProfileDetailsResponse.fromUser(user));
    }

    @PutMapping("/details")
    public ResponseEntity<ProfileDetailsResponse> updateProfileDetails(
            @Valid @RequestBody UpdateProfileRequest request,
            Authentication authentication) {
        Long userId = Long.parseLong(authentication.getName());
        User updated = profileService.updateProfileDetails(userId, request);
        return ResponseEntity.ok(ProfileDetailsResponse.fromUser(updated));
    }

    @PutMapping("/change-email")
    public ResponseEntity<Map<String, String>> changeEmail(
            @Valid @RequestBody ChangeEmailRequest request,
            Authentication authentication) {
        Long userId = Long.parseLong(authentication.getName());

        profileService.changeEmail(userId, request);

        return ResponseEntity.ok(Map.of(
                "message",
                "Email değiştirildi. Yeni email adresinize gönderilen doğrulama linkine tıklayarak email'inizi doğrulayın.",
                "emailChanged", "true"));
    }

    @PostMapping("/resend-verification")
    public ResponseEntity<Map<String, String>> resendVerificationEmail(Authentication authentication) {
        Long userId = Long.parseLong(authentication.getName());

        profileService.resendVerificationEmail(userId);

        return ResponseEntity.ok(Map.of(
                "message", "Doğrulama email'i gönderildi. Lütfen email kutunuzu kontrol edin.",
                "status", "success"));
    }

    @PutMapping("/password")
    public ResponseEntity<Map<String, String>> changePassword(
            @Valid @RequestBody UpdatePasswordRequest request,
            Authentication authentication) {
        Long userId = Long.parseLong(authentication.getName());
        profileService.changePassword(userId, request);
        return ResponseEntity.ok(Map.of("message", "Şifreniz başarıyla güncellendi"));
    }

    @GetMapping("/question-target")
    public ResponseEntity<QuestionTargetResponse> getQuestionTarget(Authentication authentication) {
        Long userId = Long.parseLong(authentication.getName());
        return ResponseEntity.ok(profileService.getQuestionTarget(userId));
    }

    @PutMapping("/question-target")
    public ResponseEntity<QuestionTargetResponse> updateQuestionTarget(
            @Valid @RequestBody UpdateQuestionTargetRequest request,
            Authentication authentication) {
        Long userId = Long.parseLong(authentication.getName());
        return ResponseEntity.ok(profileService.updateQuestionTarget(userId, request));
    }

}
