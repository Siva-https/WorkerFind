
package com.d.workerfind.repository;

import com.d.workerfind.entity.Job;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.*;

@Repository
public interface JobRepository extends JpaRepository<Job, Long> {
    List<Job> findByStatusOrderByCreatedAtDesc(String status);

    Optional<Job> findByIdAndRecruiter_Email(Long id, String email);

    Optional<Job> findByIdAndStatus(Long id, String status);
}
