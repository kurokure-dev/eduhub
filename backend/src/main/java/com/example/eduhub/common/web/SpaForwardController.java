package com.example.eduhub.common.web;

import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * 첫 화면과 화면 주소(/courses/1 등)는 shell의 index.html로 보낸다 (D-58). 새로고침·직접 접속해도 shell이 뜬다(운영 웹 서버의
 * try_files 역할). 주소 목록은 shell의 라우트(D-24, D-57)와 맞춘다. /api, /assets, /mfe는 해당하지 않는다.
 */
@Controller
@ConditionalOnExpression("!'${eduhub.web-root:}'.isBlank()")
public class SpaForwardController {

  @GetMapping({"/", "/login", "/courses", "/courses/**", "/my/**", "/admin/**"})
  public String shell() {
    return "forward:/index.html";
  }
}
