package com.d.workerfind.dto;

import com.d.workerfind.entity.ApplicationStatusHistory;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.OffsetDateTime;

@Getter
@AllArgsConstructor
public class ApplicationStatusHistoryResponse {

    private Long id;
    private String oldStatus;
    private String newStatus;
    private String changedByEmail;
    private OffsetDateTime changedAt;
    private String remarks;

    public static ApplicationStatusHistoryResponse from(
            ApplicationStatusHistory history) {

        return new ApplicationStatusHistoryResponse(
                history.getId(),
                history.getOldStatus(),
                history.getNewStatus(),
                history.getChangedBy() == null
                        ? null
                        : history.getChangedBy().getEmail(),
                history.getChangedAt(),
                history.getRemarks()
        );
    }
}