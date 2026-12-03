package com.example.eduhub.common.web;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.autoconfigure.web.servlet.WebMvcAutoConfiguration;
import org.springframework.boot.test.context.runner.WebApplicationContextRunner;

/** eduhub.web-root가 비어 있으면 화면 서비스를 끈다 (D-58). API만 응답하는 운영 구성용. */
class FrontendResourceDisabledTest {

  private final WebApplicationContextRunner runner =
      new WebApplicationContextRunner()
          .withConfiguration(AutoConfigurations.of(WebMvcAutoConfiguration.class))
          .withUserConfiguration(FrontendResourceConfig.class, SpaForwardController.class);

  @Test
  @DisplayName("web-root가 빈 값이면 화면 설정과 forward 컨트롤러가 등록되지 않는다")
  void blankWebRootDisablesFrontend() {
    runner
        .withPropertyValues("eduhub.web-root=")
        .run(
            context -> {
              assertThat(context).doesNotHaveBean(FrontendResourceConfig.class);
              assertThat(context).doesNotHaveBean(SpaForwardController.class);
            });
  }

  @Test
  @DisplayName("web-root가 있으면 둘 다 등록된다")
  void webRootEnablesFrontend() {
    runner
        .withPropertyValues("eduhub.web-root=../run/web")
        .run(
            context -> {
              assertThat(context).hasSingleBean(FrontendResourceConfig.class);
              assertThat(context).hasSingleBean(SpaForwardController.class);
            });
  }
}
