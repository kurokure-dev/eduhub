package com.example.eduhub.common.web;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.forwardedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.example.eduhub.auth.config.SecurityConfig;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

/** 화면 폴더 서비스(D-58): 경로별 폴더, 캐시 규칙, 화면 주소 forward, /api 보호 유지를 확인한다. */
@WebMvcTest(SpaForwardController.class)
@Import({SecurityConfig.class, FrontendResourceConfig.class})
class FrontendResourceConfigTest {

  private static final String NO_CACHE = "no-cache";
  private static final String LONG = "max-age=31536000, public, immutable";

  private static final Path WEB_ROOT = createWebRoot();

  @Autowired private MockMvc mockMvc;
  @MockitoBean private JwtDecoder jwtDecoder;

  @DynamicPropertySource
  static void webRoot(DynamicPropertyRegistry registry) {
    registry.add("eduhub.web-root", WEB_ROOT::toString);
  }

  private static Path createWebRoot() {
    try {
      Path root = Files.createTempDirectory("eduhub-web");
      write(root.resolve("shell/index.html"), "<html>shell</html>");
      write(root.resolve("shell/assets/index-abc123.js"), "shell-asset");
      write(root.resolve("mfe/course/remoteEntry.js"), "course-entry");
      write(root.resolve("mfe/course/assets/page-def456.js"), "course-asset");
      return root;
    } catch (IOException e) {
      throw new UncheckedIOException(e);
    }
  }

  private static void write(Path file, String text) throws IOException {
    Files.createDirectories(file.getParent());
    Files.writeString(file, text);
  }

  @Test
  @DisplayName("화면 주소는 로그인 없이 shell의 index.html로 forward한다")
  void screenPathsForwardToShell() throws Exception {
    for (String path : new String[] {"/", "/login", "/courses", "/courses/1", "/my/enrollments"}) {
      mockMvc.perform(get(path)).andExpect(status().isOk()).andExpect(forwardedUrl("/index.html"));
    }
    mockMvc
        .perform(get("/admin/sessions/3/roster"))
        .andExpect(status().isOk())
        .andExpect(forwardedUrl("/index.html"));
  }

  @Test
  @DisplayName("shell의 index.html은 no-cache, 해시 이름 assets는 1년 캐시로 준다")
  void shellFilesWithCacheRules() throws Exception {
    mockMvc
        .perform(get("/index.html"))
        .andExpect(status().isOk())
        .andExpect(content().string("<html>shell</html>"))
        .andExpect(header().string("Cache-Control", NO_CACHE));
    mockMvc
        .perform(get("/assets/index-abc123.js"))
        .andExpect(status().isOk())
        .andExpect(content().string("shell-asset"))
        .andExpect(header().string("Cache-Control", LONG));
  }

  @Test
  @DisplayName("remote는 /mfe/<앱>/ 아래에서 remoteEntry.js는 no-cache, assets는 1년 캐시로 준다")
  void remoteFilesWithCacheRules() throws Exception {
    mockMvc
        .perform(get("/mfe/course/remoteEntry.js"))
        .andExpect(status().isOk())
        .andExpect(content().string("course-entry"))
        .andExpect(header().string("Cache-Control", NO_CACHE));
    mockMvc
        .perform(get("/mfe/course/assets/page-def456.js"))
        .andExpect(status().isOk())
        .andExpect(content().string("course-asset"))
        .andExpect(header().string("Cache-Control", LONG));
  }

  @Test
  @DisplayName("배포되지 않은 remote 파일은 404다")
  void missingRemoteIsNotFound() throws Exception {
    mockMvc.perform(get("/mfe/enrollment/remoteEntry.js")).andExpect(status().isNotFound());
  }

  @Test
  @DisplayName("/api는 그대로 보호된다: 토큰 없이 401")
  void apiStillRequiresLogin() throws Exception {
    mockMvc.perform(get("/api/me/enrollments")).andExpect(status().isUnauthorized());
  }
}
