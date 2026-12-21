
package com.studypartner.security;

import java.io.IOException;
import java.util.List;

import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import com.studypartner.entity.ActivityDevice;
import com.studypartner.service.ActivityDeviceTokenService;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

public class ActivityDeviceAuthenticationFilter
        extends OncePerRequestFilter {

    private static final String DEVICE_HEADER = "Device ";

    private final ActivityDeviceTokenService tokenService;

    public ActivityDeviceAuthenticationFilter(
            ActivityDeviceTokenService tokenService) {
        this.tokenService = tokenService;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {

        boolean activityUpload =
                HttpMethod.POST.matches(request.getMethod())
                && "/api/activity-logs/device".equals(
                        request.getServletPath()
                );

        boolean subjectFetch =
                HttpMethod.GET.matches(request.getMethod())
                && "/api/activity-devices/subjects".equals(
                        request.getServletPath()
                );

        boolean liveHeartbeat =
                HttpMethod.POST.matches(request.getMethod())
                && "/api/live/heartbeat".equals(
                        request.getServletPath()
                );

        return !activityUpload && !subjectFetch && !liveHeartbeat;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain)
            throws ServletException, IOException {

        String authorization =
                request.getHeader("Authorization");

        if (authorization == null
                || !authorization.startsWith(DEVICE_HEADER)) {

            filterChain.doFilter(request, response);
            return;
        }

        String token = authorization
                .substring(DEVICE_HEADER.length())
                .trim();

        try {

            ActivityDevice device =
                    tokenService.validateDeviceToken(token);

            UsernamePasswordAuthenticationToken authentication =
                    new UsernamePasswordAuthenticationToken(
                            device,
                            null,
                            List.of(
                                    new SimpleGrantedAuthority(
                                            "ROLE_DEVICE"
                                    )
                            )
                    );

            SecurityContextHolder.getContext()
                    .setAuthentication(authentication);

            filterChain.doFilter(request, response);

        } catch (BadCredentialsException exception) {

            SecurityContextHolder.clearContext();

            response.sendError(
                    HttpServletResponse.SC_UNAUTHORIZED,
                    "Invalid or revoked device token"
            );
        }
    }
}
