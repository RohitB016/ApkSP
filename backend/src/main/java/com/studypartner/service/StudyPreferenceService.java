
package com.studypartner.service;

import com.studypartner.entity.StudyPreference;

public interface StudyPreferenceService {

    StudyPreference getPreferences(String email);

    StudyPreference updateDailyGoal(String email, Integer dailyGoalMinutes);
}

