# 12조 · 성분 바탕 추천 프로그램

> 상명대 청년취업사관학교 X2 「프롬프트엔지니어링」 조별 프로젝트 저장소
> 첫 수업 날 이 README의 빈칸부터 채우세요.

## 한 줄 소개
스킨케어 입문자의 뭘 사고 뭘 빼야 할지 모르는 문제를 성분 기반 "빼기" 추천 웹으로 푼다

## 화면
화면 속 제품 선택과 결과는 예시입니다.

![서비스 소개 페이지 첫 화면. "쓰던 화장품과 비교해 필요한 것만 추천해요"라는 글과 휴대폰 모형](docs/4-ui/screens/landing-1-start.png)

| 1. 쓰던 것을 담고 | 2. 살지 말지 확인하고 | 3. 모르는 성분은 눌러 보기 |
|---|---|---|
| <img src="docs/4-ui/screens/app-1-pick.png" width="250" alt="제품 담기 화면. 메디힐과 토리든 세럼을 쓰던 것에 담음"> | <img src="docs/4-ui/screens/app-2-result.png" width="250" alt="비교 결과 화면. 지금 있는 것으로 충분해요, 아낄 돈 59,000원"> | <img src="docs/4-ui/screens/app-3-ingredient.png" width="250" alt="나이아신아마이드를 눌러 연 짧은 설명 창"> |

### 시안에서 지금 앱으로

| 시안 | 지금 앱 |
|---|---|
| <img src="docs/4-ui/screens/prototype-start.png" width="250" alt="시안의 첫 화면. 화장품 이름만 입력하면 성분 조합을 분석해요"> | <img src="docs/4-ui/screens/app-0-cover.png" width="250" alt="지금 앱의 첫 화면. 성분 바탕 추천 서비스, 시작하기 버튼"> |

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
- 배포 URL: (예정)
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
