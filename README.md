# portfolio-oop: 터미널 이스터에그를 객체로 다시 만들기

객체지향 프로그래밍 과제 제출물입니다. 1차 과제로 만든 포트폴리오 사이트(<https://munain0417.github.io/>)를 이 저장소로 복사한 뒤,
사이트 안의 **터미널 이스터에그**를 객체로 다시 설계하고, 그 위에 실제로 동작하는 **가상 파일 시스템**을 붙였습니다.

- 배포본: <https://munain0417.github.io/portfolio-oop/> (상단의 `>_` 버튼 또는 `` ` `` 키로 터미널 열기)
- 개선 전후 비교: <https://github.com/munain0417/portfolio-oop/compare/before-oop...main>

## 1. 무엇을 왜 개선했나

**개선 대상.** 사이트의 터미널 이스터에그입니다. 방문자가 `help`, `about`, `projects` 같은 명령을 치면 사이트의 프로필·프로젝트 데이터를 터미널 모양으로 보여 줍니다.

**이전 방식** (태그 `before-oop`의 [`assets/js/terminal.js`](https://github.com/munain0417/portfolio-oop/blob/before-oop/assets/js/terminal.js), 434줄)
- 즉시 실행 함수 하나 안에서 데이터, 명령 기록, 열림 상태, DOM 요소를 모두 변수로 나눠 씀
- 명령 16개(보이는 9개, 숨은 7개)가 `COMMANDS` 객체 하나에 있고, 각 명령이 출력할 DOM을 직접 만듦
- 숨은 `ls`·`cat`은 `FILES`라는 이름 목록(`"about.txt": "about"` 등)으로 다른 명령을 대신 실행할 뿐이고, 진짜 폴더는 없음.
  `cd`는 상태가 없어서 `cd projects`면 `projects` 출력을 보여 주고, 그 밖에는 `There is only ~ here. It's a small house.`라고만 답함
- 테스트가 없었고, 규칙(기록 50개, 빈 줄은 기록 안 함 등)이 입력 이벤트 처리 코드(제출·키 입력) 안에 섞여 있어 동작만 따로 확인하기 어려웠음

**왜 개선했나.** 상태와 규칙이 한곳에 모여 있지 않아서 고치거나 늘릴 때 어디를 건드려야 하는지가 코드에서 드러나지 않았습니다.
그리고 `cd`·`ls`·`cat`은 이름만 셸이고 폴더라는 상태가 없었습니다. 이 기능은 "현재 폴더", "경로 규칙", "잘못된 이동은 거부하고 상태 유지"처럼
객체가 지켜야 할 규칙이 분명해서, 책임과 규칙을 객체로 나누기에 알맞은 대상이라고 판단했습니다.

**변경한 방식.** 두 묶음으로 나눠 커밋했고, 비교 링크에서 묶음별로 볼 수 있습니다.

| 묶음 | 커밋 | 내용 |
|---|---|---|
| A. 리팩터링 (동작 유지) | [`before-oop...9f2598b`](https://github.com/munain0417/portfolio-oop/compare/before-oop...9f2598b) (A1~A4, A+) | 먼저 예전 코드의 동작을 시나리오 76개로 기록(`golden.json`)하고, 코드를 `assets/js/terminal/`의 ES 모듈로 나눔. 화면 출력이 기록과 같은지 테스트로 비교(A가 끝난 `9f2598b`에서 76개 모두 일치) |
| B. 가상 파일 시스템 (의도적 변경) | [`9f2598b...6b3ee38`](https://github.com/munain0417/portfolio-oop/compare/9f2598b...6b3ee38) (B1~B5, B+) | 사이트 데이터로 폴더·파일 트리를 만들고 `cd`·`ls`·`cat`·`pwd`가 실제로 동작. 경로 단위 Tab 자동완성, 프롬프트에 현재 폴더 표시. 바뀐 출력은 이유와 함께 목록으로 관리 |

결과로 명령은 17개(새 명령 `pwd`)가 되었고, 코드는 모듈 14개로 나뉘었습니다. 바뀐 동작과 유지된 동작은 [6장](#6-확인한-동작)에 있습니다.

## 2. 실행 방법

**배포본에서.** <https://munain0417.github.io/portfolio-oop/>를 열고 상단의 `>_` 버튼을 누르거나 `` ` `` 키를 누릅니다. 예를 들어 이렇게 쳐 볼 수 있습니다.

```text
help                  명령 목록
cd projects           현재 폴더 이동 (프롬프트가 guest@munain0417:~/projects$ 로 바뀜)
ls                    jepa-latent-dimensions.md   cardiovascular-disease-prediction.md   ml-lab.md
cat m  (Tab)          cat ml-lab.md 로 완성 → Enter로 프로젝트 내용
cd nope               cd: nope: No such file or directory (폴더는 그대로)
cat ~/skills.txt      절대 경로
```

**테스트.** 의존성이 없어서 설치할 것은 Node뿐입니다(Node 22에서 확인).

```bash
git clone https://github.com/munain0417/portfolio-oop.git
cd portfolio-oop
npm test
```

**코드 위치**

| 경로 | 내용 |
|---|---|
| `assets/js/terminal/` | 터미널 모듈 14개. 페이지 진입점은 `main.js`, DOM과 상관없는 객체 조립은 `create-shell.js` |
| `_layouts/default.html` 58줄 | `<script type="module" src=".../terminal/main.js">` |
| `assets/terminal-data.json` | Jekyll이 사이트 데이터(`_data/`, `_showcase/` 등)로 만드는 터미널용 데이터 |
| `test/` | 테스트. `fixtures/before-oop/golden.json`이 리팩터링 전 기록, `fixtures/intended-changes.js`가 의도적 변경 목록 |

**사이트를 로컬에서 미리 보기** (원래 사이트 README의 방법. 이번 작업에서는 로컬에 Jekyll을 설치하지 않고 배포본으로 확인했습니다)

```bash
bundle config set --local path vendor/bundle
bundle install
bundle exec jekyll serve
```

그다음 <http://127.0.0.1:4000/portfolio-oop/>를 엽니다(`_config.yml`의 `baseurl`이 `/portfolio-oop`).

## 3. 객체의 담당과 협력

(C2에서 작성)

## 4. 적용한 객체지향 개념

(C2에서 작성)

## 5. 중요한 설계 결정

(C3에서 작성)

## 6. 확인한 동작

(C4에서 작성)

## 7. 이점·비용·한계

(C3에서 작성)

## 8. 출처

- 사이트 템플릿: [luost26/academic-homepage](https://github.com/luost26/academic-homepage) (MIT License, Copyright (c) 2024 Shitong Luo. 저장소의 `LICENSE`)
- Vista 모드(`vista` 명령) 스타일: [luost26/academic-homepage-frutiger-aero](https://github.com/luost26/academic-homepage-frutiger-aero) (MIT License)
- Vista 모드 배경 사진: Karen Arnold, [CC0](https://www.publicdomainpictures.net/en/view-image.php?image=242003&picture=grass-background)
- 이 저장소의 출발점: 1차 과제 사이트 <https://munain0417.github.io/>
- 테스트는 Node 내장 `node:test`만 씁니다. 외부 라이브러리는 없습니다
