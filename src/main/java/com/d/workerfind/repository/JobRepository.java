
package com.d.workerfind.repository;

import com.d.workerfind.entity.Job;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.*;

@Repository
public interface JobRepository extends JpaRepository<Job, Long> {
    List<Job> findByStatusOrderByCreatedAtDesc(String status);

    Optional<Job> findByIdAndRecruiter_Email(Long id, String email);

    List<Job> findByRecruiter_EmailOrderByCreatedAtDesc(String email);

    Optional<Job> findByIdAndStatus(Long id, String status);


    List<Job> findByStatusAndTitleContainingIgnoreCaseOrderByCreatedAtDesc(
            String status,
            String title
    );

    @Query("""
    SELECT j FROM Job j
    WHERE j.status = 'PUBLISHED'
      AND (:location IS NULL OR
           LOWER(j.location) LIKE LOWER(CONCAT('%', :location, '%')))
      AND (:employmentType IS NULL OR
           j.employmentType = :employmentType)
      AND (:workplaceType IS NULL OR
           j.workplaceType = :workplaceType)
      AND (:minSalary IS NULL OR
           j.salaryMax >= :minSalary)
      AND (:maxSalary IS NULL OR
           j.salaryMin <= :maxSalary)
    ORDER BY j.createdAt DESC
    """)
    List<Job> filterPublishedJobs(
            @Param("location") String location,
            @Param("employmentType") String employmentType,
            @Param("workplaceType") String workplaceType,
            @Param("minSalary") BigDecimal minSalary,
            @Param("maxSalary") BigDecimal maxSalary
    );

}
