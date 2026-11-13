
package com.d.workerfind.service;

import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

@Service
public class CvSkillExtractor {

    private final Map<String, String[]> skillKeywords = new LinkedHashMap<>();

    public CvSkillExtractor() {

        // Programming Languages
        skillKeywords.put("Java", new String[]{"java"});
        skillKeywords.put("Python", new String[]{"python"});
        skillKeywords.put("C", new String[]{"c language"});
        skillKeywords.put("C++", new String[]{"c++"});
        skillKeywords.put("C#", new String[]{"c#", "c sharp"});
        skillKeywords.put("JavaScript", new String[]{"javascript"});
        skillKeywords.put("TypeScript", new String[]{"typescript"});

        // Backend Technologies
        skillKeywords.put("Spring Boot", new String[]{"spring boot"});
        skillKeywords.put("Spring Framework", new String[]{"spring framework"});
        skillKeywords.put("Hibernate", new String[]{"hibernate"});
        skillKeywords.put("Django", new String[]{"django"});
        skillKeywords.put("Flask", new String[]{"flask"});
        skillKeywords.put("Node.js", new String[]{"node.js", "nodejs"});
        skillKeywords.put("Express.js", new String[]{"express.js", "expressjs"});
        skillKeywords.put("REST API", new String[]{"rest api", "restful api"});
        skillKeywords.put("Microservices", new String[]{"microservices", "microservice"});

        // Frontend Technologies
        skillKeywords.put("React", new String[]{"react", "react.js"});
        skillKeywords.put("Angular", new String[]{"angular"});
        skillKeywords.put("Vue.js", new String[]{"vue.js", "vuejs"});
        skillKeywords.put("HTML", new String[]{"html"});
        skillKeywords.put("CSS", new String[]{"css"});
        skillKeywords.put("Bootstrap", new String[]{"bootstrap"});
        skillKeywords.put("Tailwind CSS", new String[]{"tailwind css"});

        // Databases
        skillKeywords.put("SQL", new String[]{"sql"});
        skillKeywords.put("PostgreSQL", new String[]{"postgresql"});
        skillKeywords.put("MySQL", new String[]{"mysql"});
        skillKeywords.put("MongoDB", new String[]{"mongodb"});
        skillKeywords.put("Oracle", new String[]{"oracle"});
        skillKeywords.put("Redis", new String[]{"redis"});

        // Cloud and DevOps
        skillKeywords.put("AWS", new String[]{"aws", "amazon web services"});
        skillKeywords.put("Azure", new String[]{"azure"});
        skillKeywords.put("Docker", new String[]{"docker"});
        skillKeywords.put("Kubernetes", new String[]{"kubernetes"});
        skillKeywords.put("Jenkins", new String[]{"jenkins"});
        skillKeywords.put("Git", new String[]{"git"});
        skillKeywords.put("GitHub", new String[]{"github"});
        skillKeywords.put("Maven", new String[]{"maven"});

        // Data and Analytics
        skillKeywords.put("Excel", new String[]{"excel", "microsoft excel"});
        skillKeywords.put("Power BI", new String[]{"power bi"});
        skillKeywords.put("Tableau", new String[]{"tableau"});
        skillKeywords.put("Machine Learning", new String[]{"machine learning"});
        skillKeywords.put("Data Analysis", new String[]{"data analysis"});
        skillKeywords.put("Pandas", new String[]{"pandas"});
        skillKeywords.put("NumPy", new String[]{"numpy"});

        // Testing
        skillKeywords.put("JUnit", new String[]{"junit"});
        skillKeywords.put("Selenium", new String[]{"selenium"});
        skillKeywords.put("Postman", new String[]{"postman"});
        skillKeywords.put("Jest", new String[]{"jest"});
    }

    public Set<String> extractSkills(String cvText) {

        if (cvText == null || cvText.isBlank()) {
            return Set.of();
        }

        Set<String> detectedSkills = new LinkedHashSet<>();

        String text = cvText.toLowerCase();

        skillKeywords.forEach((skill, keywords) -> {

            for (String keyword : keywords) {

                String regex = "(?<![a-z0-9])"
                        + Pattern.quote(keyword)
                        + "(?![a-z0-9])";

                if (Pattern.compile(regex).matcher(text).find()) {
                    detectedSkills.add(skill);
                    break;
                }
            }
        });

        return detectedSkills;
    }
}
