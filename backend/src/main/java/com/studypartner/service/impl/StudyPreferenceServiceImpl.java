
package com.studypartner.service.impl;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.studypartner.entity.StudyPreference;
import com.studypartner.entity.User;
import com.studypartner.repository.StudyPreferenceRepository;
import com.studypartner.repository.UserRepository;
import com.studypartner.service.StudyPreferenceService;

@Service
@Transactional
public class StudyPreferenceServiceImpl implements StudyPreferenceService {

    private static final int DEFAULT_DAILY_GOAL_MINUTES = 120;
    private static final int MIN_DAILY_GOAL_MINUTES = 15;
    private static final int MAX_DAILY_GOAL_MINUTES = 1440;

    private final StudyPreferenceRepository preferenceRepository;
    private final UserRepository userRepository;

    public StudyPreferenceServiceImpl(
            StudyPreferenceRepository preferenceRepository,
            UserRepository userRepository) {
        this.preferenceRepository = preferenceRepository;
        this.userRepository = userRepository;
    }

    @Override
    public StudyPreference getPreferences(String email) {

        User user = findUser(email);

        return preferenceRepository.findByUser_Id(user.getId())
                .orElseGet(() -> createDefaultPreference(user));
    }

    @Override
    public StudyPreference updateDailyGoal(
            String email,
            Integer dailyGoalMinutes) {

        if (dailyGoalMinutes == null
                || dailyGoalMinutes < MIN_DAILY_GOAL_MINUTES
                || dailyGoalMinutes > MAX_DAILY_GOAL_MINUTES) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Daily goal must be between 15 and 1440 minutes"
            );
        }

        User user = findUser(email);

        StudyPreference preference = preferenceRepository
                .findByUser_Id(user.getId())
                .orElseGet(() -> createDefaultPreference(user));

        preference.setDailyGoalMinutes(dailyGoalMinutes);

        return preferenceRepository.save(preference);
    }

    private User findUser(String email) {

        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found"
                ));
    }

    private StudyPreference createDefaultPreference(User user) {

        StudyPreference preference = new StudyPreference();
        preference.setUser(user);
        preference.setDailyGoalMinutes(DEFAULT_DAILY_GOAL_MINUTES);

        return preferenceRepository.save(preference);
    }
}

