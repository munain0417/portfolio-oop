# 브라우저 테스트 절차

자동 테스트(가짜 DOM)와 함께 진행한 브라우저 테스트의 절차와 결과입니다. 배포 페이지에서 실제 모듈 로딩, CSS·애니메이션, 포커스 표시, 스크롤, 콘솔 오류까지 봅니다.
[README](../README.md) 6장과 [`verification.md`](verification.md)의 `B5-8` 같은 표기는 아래 B5 표의 8번 단계를 가리킵니다.

## A5 (리팩터링 배포 확인, 커밋 `359cfb7`)
- 주소: https://munain0417.github.io/portfolio-oop/
- 준비: 강력 새로고침(Ctrl+Shift+R). 개발자 도구(F12) → Console 탭을 열어 둠
- 자동으로 이미 확인한 것(2026-12-15): Pages 빌드 성공, 페이지에 `<script type="module" src=".../terminal/main.js?v=...">`,
  모듈 12개 HTTP 200·`application/javascript`·로컬 파일과 바이트 동일, 예전 `terminal.js`와 `package.json`·`test/`는 404,
  배포 데이터가 테스트에 쓴 데이터와 동일

| # | 입력·조작 | 예상 결과 | 실제 결과 (2026-12-15, Edge) |
|---|---|---|---|
| 1 | 페이지를 연 직후 Console | 빨간 오류 없음 | 정상 |
| 2 | 상단의 `>_` 버튼 클릭 | 터미널이 미끄러지듯 열림, 잠깐 `Loading...` 뒤 `Welcome, guest. You found the terminal.`, 입력창에 커서 | 정상 |
| 3 | `help` Enter | `Available commands`(굵게)와 명령 9개, 이름은 명령 색, 설명은 흐린 색 | 정상 |
| 4 | `projects` Enter | 그룹 제목 2개, 프로젝트 3개, `ml-lab` 저장소 링크가 밑줄 링크이고 클릭하면 새 탭 | 정상 |
| 5 | `contact` Enter, email 링크에 마우스 | `mailto:` 링크(새 탭 아님), github·instagram은 새 탭 | 정상 |
| 6 | `c` 입력 후 Tab | 입력 그대로, 아래에 `courses   contact   clear` | 정상 |
| 7 | `he` 입력 후 Tab → Enter | `help `로 완성 → help 출력 | 정상 |
| 8 | ↑ 두 번, ↓ 한 번 | 방금 입력한 명령들이 순서대로 | 정상 |
| 9 | `sudo hire-me` Enter | `Permission granted.`가 초록색, 이어서 연락처 | 정상 |
| 10 | `vista` Enter 두 번 | 페이지가 Aero 유리 모양으로 바뀌었다 돌아옴, 문구 enabled/disabled | 정상 |
| 11 | Ctrl+L | 화면만 지워지고 입력창 글자는 그대로 | 정상 |
| 12 | Shift+Tab → Tab | 닫기 버튼(×)에 포커스 테두리 → 다시 입력창. 포커스가 터미널 밖으로 나가지 않음 | 정상 |
| 13 | Esc | 닫힘, 포커스가 `>_` 버튼으로 돌아감(키보드로 열었을 때 테두리 보임) | 정상 |
| 14 | 페이지에서 `` ` `` 키 | 다시 열림, 이전 출력과 기록이 남아 있음 | 정상 |
| 15 | 입력창에서 `` ` `` 키 | 닫힘 | 정상 |
| 16 | `exit` Enter, 배경(어두운 부분) 클릭 | 각각 닫힘 | 정상 |
| 17 | 휴대폰 또는 창을 좁게(개발자 도구 기기 모드) | 기존처럼 화면에 맞게 표시, 입력 가능 | 정상 |
| 18 | 다 끝난 뒤 Console | 오류 없음 | 정상 |

기존 사이트(<https://munain0417.github.io/>)와 나란히 열어 같은 명령을 쳐 보면 차이를 바로 볼 수 있음.

### 확인 중 나온 것
- Edge 개발자 도구에 "A form field element should have an id or name attribute" 경고 1건. 원인은 터미널 입력창에 `id`·`name`이 없던 것으로,
  리팩터링 전 코드에도 있던 경고이고 동작에는 영향 없음. A에서는 동작을 바꾸지 않으려고 그대로 두었고, B5에서 입력창에 `name="command"`를 붙여 없앰(B5-13에서 확인)

## B5 (파일 시스템 배포 확인, 커밋 `c39e28e`)
- 주소: https://munain0417.github.io/portfolio-oop/
- 준비: push 후 Pages 빌드가 끝나고 몇 분 기다린 뒤 **강력 새로고침(Ctrl+Shift+R)**. 하위 모듈(`shell.js` 등)에는 `?v=`가 없어서 예전 캐시가 섞이면
  명령이 없다거나 import 오류가 날 수 있음. Console 탭을 열어 둠
- 자동으로 이미 확인한 것(2026-12-15, 커밋 `c39e28e`): Pages 빌드 성공, 모듈 14개(새 `file-system.js`, `file-tree.js` 포함) HTTP 200·로컬과 바이트 동일,
  `package.json`·`test/` 404, 배포된 `terminal-data.json`에 slug 3개가 있고 `test/fixtures/site-data.json`과 완전히 같음

| # | 입력·조작 | 예상 결과 | 실제 결과 (2026-12-15, Edge) |
|---|---|---|---|
| 1 | 페이지를 연 직후 Console | 빨간 오류 없음, `terminal: left out project ...` 경고 없음(있으면 slug가 배포 데이터에 없다는 뜻) | 정상 |
| 2 | `>_` 버튼으로 열고 `help` | 명령 13개, `contact` 다음에 `ls`·`cd`·`pwd`·`cat` | 정상 |
| 3 | `ls` | `about.txt   projects/   skills.txt   courses.txt   contact.txt`, `projects/`는 폴더 색 | 정상 |
| 4 | `cd projects` | 출력 없음. 입력창 옆 프롬프트가 `guest@munain0417:~/projects$`, 창 제목이 `guest@munain0417: ~/projects` | 정상 |
| 5 | `ls` → `pwd` | 파일 3개(`jepa-latent-dimensions.md` …), `~/projects` | 정상 |
| 6 | `cat m` 입력 후 Tab → Enter | `cat ml-lab.md`로 완성 → `ml-lab` 프로젝트 한 덩어리(저장소 링크는 새 탭) | 정상 |
| 7 | `cat ` 입력 후 Tab | 입력 그대로, 아래에 파일 3개 후보(이름만, 흐린 색) | 정상 |
| 8 | `cd ../about.txt`, `cd nope` | `cd: ../about.txt: Not a directory`, `cd: nope: No such file or directory`, 프롬프트는 그대로 `~/projects$` | 정상 |
| 9 | `cat ~/about.txt` | `about` 명령과 같은 소개 | 정상 |
| 10 | Esc 후 `` ` ``로 다시 열기 | 프롬프트가 여전히 `~/projects$`, 이전 출력과 기록 그대로 | 정상 |
| 11 | `cd` → `cat projects` | 프롬프트가 `~$`로, `cat: projects: Is a directory` | 정상 |
| 12 | `cd p` 입력 후 Tab, `cat about.txt s` 입력 후 Tab | `cd projects/`, `cat about.txt skills.txt` | 정상 |
| 13 | 개발자 도구 Issues(또는 Console) | 예전의 "A form field element should have an id or name attribute" 경고가 없음 | 정상 |
| 14 | 새로고침 후 다시 열기 | 홈(`~$`)에서 시작 | 정상 |
| 15 | 다 끝난 뒤 Console | 오류 없음 | 정상 |

- **결과: 15단계 모두 정상.** 프롬프트 변화, 닫았다 열어도 폴더 유지, 경로 Tab, 입력창 id/name 경고 사라짐 포함
- B5 뒤의 수정(커밋 `6b3ee38`: 여러 경로를 준 `ls`의 출력 순서, 명령 목록 잠금)은 위 단계의 결과를 바꾸지 않아 이 절차는 다시 하지 않았고, 자동 테스트로 확인함
