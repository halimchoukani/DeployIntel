package com.example.deployintel.notification.service;

import com.example.deployintel.notification.entity.Notification;
import com.example.deployintel.notification.entity.NotificationType;
import com.example.deployintel.notification.repository.NotificationRepository;
import com.example.deployintel.project.entity.Project;
import com.example.deployintel.project.member.entity.ProjectMember;
import com.example.deployintel.project.member.entity.ProjectRole;
import com.example.deployintel.project.member.repository.ProjectMemberRepository;
import com.example.deployintel.project.repository.ProjectRepository;
import com.example.deployintel.user.entity.User;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class NotificationServiceTest {

    @Mock private NotificationRepository notificationRepository;
    @Mock private ProjectRepository projectRepository;
    @Mock private ProjectMemberRepository projectMemberRepository;
    @Mock private EmailService emailService;

    @InjectMocks
    private NotificationService service;

    @Test
    void notifyProjectGroup_deduplicatesOwnerAndMembersAndSendsEmail() {
        UUID projectId = UUID.randomUUID();
        User owner = new User();
        owner.setId(UUID.randomUUID());
        owner.setEmail("owner@deployintel.io");

        User member = new User();
        member.setId(UUID.randomUUID());
        member.setEmail("dev@deployintel.io");

        Project project = Project.builder().id(projectId).name("Demo").owner(owner).build();
        ProjectMember ownerMember = ProjectMember.create(project, owner, ProjectRole.OWNER);
        ProjectMember devMember = ProjectMember.create(project, member, ProjectRole.DEVELOPER);

        when(projectRepository.findById(projectId)).thenReturn(Optional.of(project));
        when(projectMemberRepository.findByProjectIdWithUser(projectId)).thenReturn(List.of(ownerMember, devMember));

        service.notifyProjectGroup(
                projectId,
                NotificationType.RELEASE_CREATED,
                "New release v1.2.0",
                "Release v1.2.0 created.",
                "PROJECT",
                projectId,
                "/projects/" + projectId + "?tab=releases",
                true
        );

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<Notification>> batchCaptor = ArgumentCaptor.forClass(List.class);
        verify(notificationRepository).saveAll(batchCaptor.capture());
        assertEquals(2, batchCaptor.getValue().size());

        @SuppressWarnings("unchecked")
        ArgumentCaptor<Collection<String>> emailCaptor = ArgumentCaptor.forClass(Collection.class);
        verify(emailService).sendToMany(emailCaptor.capture(), contains("v1.2.0"), anyString(), anyString(), anyString(), anyString());
        assertTrue(emailCaptor.getValue().contains("owner@deployintel.io"));
        assertTrue(emailCaptor.getValue().contains("dev@deployintel.io"));
        assertEquals(2, emailCaptor.getValue().size());
    }

    @Test
    void sendInvitationEmail_usesInvitationTokenLink() {
        UUID token = UUID.randomUUID();
        service.sendInvitationEmail("new@deployintel.io", "Payments", "DEVELOPER", "owner@deployintel.io", token);
        verify(emailService).sendToMany(
                eq(List.of("new@deployintel.io")),
                contains("Payments"),
                anyString(),
                contains("DEVELOPER"),
                eq("Accept Invitation"),
                eq("/invitations/" + token)
        );
    }
}
