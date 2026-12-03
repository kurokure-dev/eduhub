plugins {
    java
    // NFR-05: 테스트 커버리지 측정
    jacoco
    id("org.springframework.boot") version "3.5.16"
    id("io.spring.dependency-management") version "1.1.7"
    id("com.diffplug.spotless") version "8.9.0"
}

group = "com.example"
version = "0.0.1-SNAPSHOT"

java {
    toolchain {
        languageVersion = JavaLanguageVersion.of(21)
    }
}

repositories {
    mavenCentral()
}

dependencies {
    implementation("org.springframework.boot:spring-boot-starter-web")
    implementation("org.springframework.boot:spring-boot-starter-validation")
    implementation("org.springframework.boot:spring-boot-starter-data-jpa")
    implementation("org.flywaydb:flyway-core")
    implementation("org.flywaydb:flyway-sqlserver")
    // NFR-04: 모든 API의 OpenAPI 문서 (Swagger UI: /swagger-ui.html)
    implementation("org.springdoc:springdoc-openapi-starter-webmvc-ui:2.8.17")
    // NFR-03: JWT 인증 (Spring Security + oauth2-resource-server의 기본 JWT 검증, 직접 만든 필터 없음)
    implementation("org.springframework.boot:spring-boot-starter-security")
    implementation("org.springframework.boot:spring-boot-starter-oauth2-resource-server")
    runtimeOnly("com.microsoft.sqlserver:mssql-jdbc")

    testImplementation("org.springframework.boot:spring-boot-starter-test")
    testImplementation("org.springframework.security:spring-security-test")
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

// NFR-01, D-40: 기본 test는 공유 개발 DB에 커밋하는 동시성 테스트(concurrency 태그)를 제외한다
tasks.test {
    useJUnitPlatform {
        excludeTags("concurrency")
    }
    // NFR-05: 테스트가 끝나면 커버리지 리포트를 만든다
    finalizedBy(tasks.jacocoTestReport)
}

// NFR-05: 커버리지 리포트 (HTML은 build/reports/jacoco/test/html)
tasks.jacocoTestReport {
    dependsOn(tasks.test)
    reports {
        xml.required = true
        html.required = true
    }
}

// NFR-05, D-59: 서비스 계층(*/service 패키지) 라인 커버리지가 70% 미만이면 실패한다
tasks.jacocoTestCoverageVerification {
    dependsOn(tasks.test)
    classDirectories.setFrom(
        sourceSets.main.get().output.asFileTree.matching {
            include("com/example/eduhub/*/service/**")
        },
    )
    violationRules {
        rule {
            limit {
                counter = "LINE"
                value = "COVEREDRATIO"
                minimum = "0.70".toBigDecimal()
            }
        }
    }
}

tasks.check {
    dependsOn(tasks.jacocoTestCoverageVerification)
}

// NFR-01, D-40: 동시성 테스트는 개발자가 직접 실행한다. check에는 연결하지 않는다
tasks.register<Test>("concurrencyTest") {
    group = "verification"
    description = "공유 개발 DB에 커밋하는 동시성 테스트 (수동 실행, D-40)"
    testClassesDirs = sourceSets.test.get().output.classesDirs
    classpath = sourceSets.test.get().runtimeClasspath
    useJUnitPlatform {
        includeTags("concurrency")
    }
}

// NFR-05: 포맷 검사. 확인은 ./gradlew spotlessCheck, 자동 정리는 ./gradlew spotlessApply
spotless {
    java {
        googleJavaFormat()
        removeUnusedImports()
    }
}

// D-58: 화면 파일은 jar 밖 화면 폴더(eduhub.web-root)에서 서비스한다. 실수로 jar에 들어가지 않게 막는다
tasks.processResources {
    exclude("static/**", "public/**")
}
