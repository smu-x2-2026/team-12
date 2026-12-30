# 12조 · 성분 바탕 추천 프로그램

> 상명대 청년취업사관학교 X2 「프롬프트엔지니어링」 조별 프로젝트 저장소

## 한 줄 소개
쓰던 화장품과 성분이 겹치면 빼고, 필요한 것만 추천하는 웹 서비스

## 바로 보기
설치 없이 주소를 누르면 열립니다.

| 볼 것 | 주소 |
|---|---|
| 앱 | https://team-12-six.vercel.app |
| 예시 결과 | https://team-12-six.vercel.app/pick#sample |
| 시연 영상(1분) | https://team-12-six.vercel.app/demo.html |
| 홍보 영상(26초) | https://team-12-six.vercel.app/promo.html |

영상은 재생 버튼을 누르면 배경 음악과 함께 시작합니다.

## 화면
화면 속 제품 선택과 결과는 예시입니다. 아래 그림을 누르면 시연 영상이 열립니다.

[![서비스 소개 페이지 첫 화면. "쓰던 화장품과 비교해 필요한 것만 추천해요"라는 글과 휴대폰 모형. 누르면 시연 영상이 열림](docs/4-ui/screens/landing-1-start-v2.png)](https://team-12-six.vercel.app/demo.html)

| 1. 내 조건을 고르고 | 2. 쓰던 것과 사려는 것을 담으면 | 3. 필요한 것만 추천하고 | 4. 안 사도 되는 것을 알려 줘요 |
|---|---|---|---|
| <img src="docs/4-ui/screens/app-1-condition-v2.png" width="200" alt="내 조건 화면. 관리 목적에서 진정·붉은기를 고름"> | <img src="docs/4-ui/screens/app-2-pick-v2.png" width="200" alt="제품 담기 화면. 메디힐과 토리든 세럼을 쓰던 것에 담음"> | <img src="docs/4-ui/screens/app-3-result-v2.png" width="200" alt="비교 결과 화면. 선크림과 토너를 종류별로 하나씩 추천"> | <img src="docs/4-ui/screens/app-4-skip-v2.png" width="200" alt="사려던 2개는 안 사도 돼요 창. 아낄 수 있는 돈 59,000원, 정가 기준"> |

## 숫자로 보기 (2026-12-30 기준)
| 항목 | 값 |
|---|---|
| 조사한 제품 | 100개, 브랜드 20개 |
| 앱에서 고를 수 있는 제품 | 73개. 나머지 27개는 전성분만으로 비교할 단서가 없어 뺐습니다 |
| 자동 테스트 | 148개 통과 |

## 알아 둘 점
- AI가 아니라 정해 둔 규칙으로 계산합니다.
- 전성분은 웹에서 확인했습니다. 97개는 전체를, 3개는 일부를 확인했고, 제품 포장과는 아직 대조하지 않았습니다.
- 공개된 전성분을 비교한 참고 정보이고, 제품의 효과를 뜻하지 않습니다.
- 수업에서 만든 비공식 서비스입니다.

### 시안에서 지금 앱으로

| 시안 | 지금 앱 |
|---|---|
| <img src="docs/4-ui/screens/prototype-start.png" width="250" alt="시안의 첫 화면. 화장품 이름만 입력하면 성분 조합을 분석해요"> | <img src="docs/4-ui/screens/app-0-cover-v2.png" width="250" alt="지금 앱의 첫 화면. 성분 바탕 추천 서비스, 시작하기 버튼"> |

시안은 [`prototype/ingredient_service_prototype-v2.html`](prototype/ingredient_service_prototype-v2.html)을 내려받아 열면 직접 눌러 볼 수 있습니다.

## 조원과 역할
| GitHub 아이디 | 역할 | 맡은 기능 |
|---|---|---|
|hiuk21| 팀장·기획 | 일정 관리, 경쟁사 출처 확인, 발표 |
|hiuk21| 기획 | 샘플 제품 10개 전성분 수집, 주의 조합 정리, 표현 검수 |
|ch-yulab| UI | 제품 선택 화면, 결과 카드, 서비스 소개 페이지 |
|ch-yulab| 로직 | 중복 제품 빼기, 갈아탈 제품 찾기 |
|ch-yulab| 로직 | 전성분 1% 구간 나누기, 성분 조합 규칙 |

> 실명·연락처는 적지 않습니다(GitHub 아이디만).

## 링크
- 첫 화면(Day1, AI 앱 빌더): (예정)
- 배포 URL: https://team-12-six.vercel.app
- 공유 시트 조 탭: (예정)

## 문서 (날마다 여기에 올립니다)
| 단계 | 폴더 | 올릴 것 | 올리는 날 |
|---|---|---|---|
| 기획 | `docs/1-plan/` | 프로젝트 카드, 시장조사 비교표, 문제 정의서 | Day1 |
| 요구사항 | `docs/2-prd/` | PRD, 제품 컨텍스트 문서 | Day2 |
| UX (UI 담당) | `docs/3-ux/` | 사용자 흐름, 화면 목록, 와이어프레임 | Day2 |
| UI (UI 담당) | `docs/4-ui/` | 레퍼런스 보드, 디자인 원칙, 시안 이미지 | Day2 |
| 설계 | `docs/5-spec/` | 기술 선택 기록, spec, plan, tasks(기능별 담당) | Day3 |
| 발표 | `docs/6-present/` | 중간점검·최종점검 슬라이드 PDF | Day2 · Day5 |
| 실행 기록 | `logs/` | 에이전트 실행 기록, 실패→수정 사례 | Day4~ |

### 올리는 방법
- **웹에서(코딩 몰라도 됨):** 폴더 열기 → `Add file` → `Upload files` 또는 `Create new file` → 아래 `Commit changes`
- **터미널에서:** `git add docs/ && git commit -m "docs: 문제 정의서" && git push`
- Google Docs·Slides로 만든 문서는 PDF나 Markdown으로 내려받아 올립니다.

## 규칙
- API 키, 비밀번호는 절대 올리지 않습니다. `.env`에만 쓰고, `.env`는 `.gitignore`에 들어 있습니다.
- 기능 하나 = 브랜치 하나 = PR 하나. `main`에 바로 올리지 않고 PR로 합칩니다(Day4부터).
