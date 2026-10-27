
package com.d.workerfind.repository;

import com.d.workerfind.entity.Application;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ApplicationRepository
        extends JpaRepository<Application, Long> {

    boolean existsByJob_IdAndCandidate_Id(
            Long jobId,
            Long candidateId
    );

    @EntityGraph(attributePaths = {"job", "candidate"})
    List<Application> findByCandidate_IdOrderByAppliedAtDesc(
            Long candidateId
    );

    List<Application> findByJob_IdOrderByAppliedAtDesc(
            Long jobId
    );
    @EntityGraph(attributePaths = {"job", "candidate"})
    List<Application> findByJob_IdAndJob_Recruiter_EmailOrderByAppliedAtDesc(
            Long jobId,
            String recruiterEmail
    );
    @Query("""
    SELECT a FROM Application a
    JOIN FETCH a.job
    JOIN FETCH a.candidate
    WHERE a.id = :applicationId
    """)
    Optional<Application> findByIdWithJobAndCandidate(
            @Param("applicationId") Long applicationId);
}
