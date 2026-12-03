package com.example.eduhub.common.config;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Properties;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.config.YamlPropertiesFactoryBean;
import org.springframework.core.io.ClassPathResource;

/** 스테이징·운영 프로필 설정을 DB 없이 YAML만 읽어 검사한다 (NFR-06, D-60). */
class ProfileConfigTest {

  private static Properties load(String profile) {
    ClassPathResource resource = new ClassPathResource("application-" + profile + ".yml");
    assertThat(resource.exists()).as("application-%s.yml이 있어야 한다", profile).isTrue();
    YamlPropertiesFactoryBean factory = new YamlPropertiesFactoryBean();
    factory.setResources(resource);
    return factory.getObject();
  }

  @ParameterizedTest
  @ValueSource(strings = {"staging", "prod"})
  @DisplayName("DB 접속 정보는 환경 변수로만 받고 기본값이 없다")
  void datasourceUsesEnvWithoutDefault(String profile) {
    Properties props = load(profile);

    assertThat(props.getProperty("spring.datasource.url")).isEqualTo("${DB_URL}");
    assertThat(props.getProperty("spring.datasource.username")).isEqualTo("${DB_USERNAME}");
    assertThat(props.getProperty("spring.datasource.password")).isEqualTo("${DB_PASSWORD}");
  }

  @ParameterizedTest
  @ValueSource(strings = {"staging", "prod"})
  @DisplayName(".env 파일을 읽지 않는다")
  void doesNotImportDotEnv(String profile) {
    assertThat(load(profile)).doesNotContainKey("spring.config.import");
  }

  @ParameterizedTest
  @ValueSource(strings = {"staging", "prod"})
  @DisplayName("API 문서(스펙·Swagger UI)를 끈다")
  void disablesApiDocs(String profile) {
    Properties props = load(profile);

    assertThat(props.getProperty("springdoc.api-docs.enabled")).isEqualTo("false");
    assertThat(props.getProperty("springdoc.swagger-ui.enabled")).isEqualTo("false");
  }

  @ParameterizedTest
  @ValueSource(strings = {"staging", "prod"})
  @DisplayName("로그 레벨은 INFO다")
  void logsAtInfo(String profile) {
    Properties props = load(profile);

    assertThat(props.getProperty("logging.level.root")).isEqualTo("INFO");
    assertThat(props.getProperty("logging.level.com.example.eduhub")).isEqualTo("INFO");
  }
}
