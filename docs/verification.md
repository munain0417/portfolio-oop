# 확인한 동작 (자세히)

[README](../README.md) 6장의 자세한 판입니다. 자동 테스트 결과는 2026-12-16 기준이고, 브라우저 테스트는 2026-12-15에 배포 페이지에서 했습니다.

## 1. 확인 방법

자동 테스트와 브라우저 테스트를 모두 진행했습니다.

- **자동 테스트**: `npm test` 344개 통과(테스트 파일 11개).
  - 객체 단위 테스트: `Shell`, `CommandRegistry`, `CommandHistory`, `FileSystem` 등을 DOM 없이 Node에서 직접 실행합니다.
  - 페이지 테스트: 작은 가짜 DOM(`test/helpers/fake-dom.js`) 위에서 페이지의 `Terminal`을 실행해 화면 줄(글자·스타일·링크), 입력값, 열림 상태, 포커스를 확인합니다.
  - 테스트 이름은 한국어이고, 아래 표의 "근거"에 적은 이름 그대로 `npm test` 출력에 나옵니다.
- **브라우저 테스트**: 배포 페이지에서 정해 둔 절차를 직접 실행했습니다. 리팩터링 뒤 18단계(A5), 파일 시스템 뒤 15단계(B5) 모두 정상.
  근거의 `B5-8`은 [`manual-check.md`](manual-check.md) B5 표의 8번 단계라는 뜻입니다.

## 2. 확인 사례

"실제 확인 결과"가 "예상대로"인 것은 근거의 테스트가 통과했고, 브라우저 단계가 있으면 그 단계도 정상이었다는 뜻입니다.

### 정상 동작

| 입력·요청 조건 | 예상 결과 | 실제 확인 결과 | 근거 |
|---|---|---|---|
| 홈에서 `cd projects` 뒤 `pwd`, `ls` | `~/projects`, 프로젝트 파일 3개 | 예상대로 | "정상: cd projects 뒤 pwd는 ~/projects, ls는 파일 3개", B5-4·5 |
| `cd projects` 뒤 다음 명령 | 명령 줄과 입력 줄의 프롬프트가 `guest@munain0417:~/projects$`, 창 제목이 `guest@munain0417: ~/projects` | 예상대로 | "정상: 이동하면 다음 명령 줄의 프롬프트와 창 제목이 현재 폴더를 보여 준다", "화면: cd 뒤 입력 줄 프롬프트와 창 제목이 현재 폴더를 보여 준다", B5-4 |
| `~/projects`에서 `cat ml-lab.md` | `projects` 명령 출력 중 그 프로젝트 부분과 같은 내용(스타일·링크까지) | 예상대로 | "정상: 프로젝트 파일을 cat하면 projects 출력의 그 프로젝트 부분과 같다 (golden: projects)", B5-6 |
| `~/projects`에서 `cat ~/about.txt`, `cat ../skills.txt`, `cat /contact.txt` | 같은 이름 명령(`about`, `skills`)과 같은 출력 | 예상대로 | "정상: 상대·절대 경로 (golden: about, skills, contact)", B5-9 |
| `cat skills.txt nope.txt courses.txt` | 순서대로 출력하고, 없는 파일만 오류 한 줄 | 예상대로 | "정상: cat은 여러 파일을 순서대로, 문제 있는 것만 오류 줄 (golden: cat-multi)" |
| `ls projects about.txt` | `about.txt`, 빈 줄, `projects:`, 목록 (파일 이름이 폴더 목록 밑에 붙지 않음) | 예상대로 | "정상: ls는 오류, 파일, 폴더 순서로 찍어서 파일 이름이 폴더 목록 밑에 붙지 않는다" |
| Tab: `cat projects/m`, `cat ~/pro`, (`~/projects`에서) `cd ../p`, `cat about.txt projects/m` | `cat projects/ml-lab.md`, `cat ~/projects/`, `cd ../projects/`, `cat about.txt projects/ml-lab.md` | 예상대로 | "경로 Tab: 폴더 안까지 완성한다", "경로 Tab: 상대·절대 경로 (cd ../p, cat ~/pro)", "경로 Tab: 마지막 단어만 완성한다". 브라우저에서는 B5-6(`~/projects`에서 `cat m`), B5-12(`cd p`, `cat about.txt s`) |

### 경계 상황

| 입력·요청 조건 | 예상 결과 | 실제 확인 결과 | 근거 |
|---|---|---|---|
| 홈에서 `cd ..`, 인자 없는 `cd` | 둘 다 홈(`~`). 루트의 부모는 루트 | 예상대로 | "경계: 홈(루트)에서 cd .. → 홈, 인자 없는 cd → 홈", B5-11 |
| 빈 폴더를 `ls` | 아무것도 출력하지 않음 | 예상대로 | "경계: 빈 폴더를 ls하면 아무것도 출력하지 않는다" |
| 경로에 겹친 `/`, 끝의 `/`, 빈 경로 | 빈 조각은 무시, 빈 경로는 현재 폴더 | 예상대로 | "경로: 빈 조각(겹친 /, 끝의 /)은 무시하고, 빈 경로는 현재 폴더" |
| 프로젝트에 `slug`가 하나도 없는 데이터 | 터미널은 동작하고, 프로젝트 파일만 없이 경고 | 예상대로 | "경계: slug가 없는 데이터여도 터미널은 동작하고, 빠진 프로젝트는 경고로 알린다" |
| 명령 기록 60개 입력, 기록 맨 앞에서 ↑ 더 누르기 | 최근 50개만 남음, 맨 앞에 머묾 | 예상대로 | "기록: 50개를 넘으면 가장 오래된 것부터 버린다 (golden: hist-max)", "기록: 맨 앞에서 ↑를 더 눌러도 맨 앞에 머문다 (golden: hist-top)" |

### 예외 상황 (잘못된 요청)

| 입력·요청 조건 | 예상 결과 | 실제 확인 결과 | 근거 |
|---|---|---|---|
| `~/projects`에서 `cd nope`, `cd ../about.txt` | `No such file or directory` / `Not a directory` 한 줄, 현재 폴더와 프롬프트 그대로 | 예상대로 | "거부 + 상태 유지: 없는 경로로 cd → 오류, 현재 폴더 그대로", "거부 + 상태 유지: 파일로 cd → Not a directory, 현재 폴더 그대로", B5-8 |
| `cd projects ~` (인자 2개) | `cd: too many arguments`, 이동하지 않음 | 예상대로 | "거부 + 상태 유지: cd에 인자가 둘 이상이면 이동하지 않는다" |
| `cat projects`(폴더), `cat nope.txt` | `Is a directory`, `No such file or directory` | 예상대로 | "거부: 폴더를 cat → Is a directory, 없는 파일 → No such file or directory", B5-11 |
| `ls nope` | `ls: cannot access 'nope': No such file or directory` | 예상대로 | "거부: 없는 경로를 ls → cannot access" |
| 없는 명령, `constructor`·`toString` 같은 이름 | `command not found` | 예상대로 | "명령 목록: 없는 이름과 객체 기본 속성 이름은 찾지 못한다 (golden: unknown, proto, proto2)" |
| 규칙에 안 맞거나 겹치는 `slug`의 프로젝트 | 그 프로젝트만 빠지고 경고, 나머지 트리는 정상 | 예상대로 | "잘못된 slug: 그 프로젝트만 빠지고 경고, 나머지는 정상", "중복 slug: 먼저 나온 프로젝트가 이름을 갖고, 뒤의 것만 빠지며 경고" |
| 잘못된 이름의 항목 만들기, 같은 이름 추가, 폴더를 자기 안에 넣기 | 모두 거부, 트리 그대로 | 예상대로 | "파일 트리: 잘못된 이름의 항목은 만들 수 없다", "파일 트리: add는 같은 이름을 거부하고 원래 항목을 유지한다", "파일 트리: 폴더를 자기 자신이나 자기 안에 넣을 수 없다 (트리가 고리가 되지 않음)" |
| 모양이 틀린 명령, 이미 있는 이름의 명령 등록 | 거부, 명령 목록 그대로 | 예상대로 | "명령 목록: 모양이 틀린 명령은 거부하고 목록은 그대로", "명령 목록: 같은 이름을 다시 등록하면 거부하고 원래 명령을 유지한다" |
| 명령이 실행 중 예외를 던짐 | 한 줄로 알리고 터미널은 계속 동작 | 예상대로 | "명령이 예외를 던져도 터미널은 계속 동작하고, 오류는 log로 알린다" |

### 상태 유지

| 입력·요청 조건 | 예상 결과 | 실제 확인 결과 | 근거 |
|---|---|---|---|
| 모든 명령을 여러 인자로 실행, 파일 명령 실행 | 원본 사이트 데이터와 파일 트리가 바뀌지 않음 | 예상대로 | "상태 유지: 모든 명령을 실행해도 원본 데이터는 바뀌지 않는다", "상태 유지: 파일 명령을 실행해도 트리와 원본 데이터는 그대로" |
| `list()`, `lines()`로 받은 배열을 바꿈 | 폴더와 기록은 그대로 | 예상대로 | "파일 트리: list()로 받은 배열을 바꿔도 폴더는 그대로", "기록: lines()로 받은 배열을 바꿔도 기록은 그대로" |
| 밖에서 현재 폴더에 직접 대입 | 바뀌지 않음 (`changeDirectory`로만 바뀜) | 예상대로 | "거부 + 상태 유지: 현재 폴더는 밖에서 바꿀 수 없다" |
| 명령이 실행 중 새 명령을 등록하려 함 | 거부, `help` 목록 그대로 | 예상대로 | "상태 유지: 명령 목록은 잠겨 있어 명령이 실행 중에 새 명령을 등록할 수 없다" |
| Tab 누르기 | 현재 폴더와 트리 그대로 | 예상대로 | "상태 유지: Tab은 현재 폴더도 트리도 바꾸지 않는다" |
| 빈 줄·공백 줄 입력 | 기록에 저장하지 않고 기존 기록 그대로 | 예상대로 | "기록: 빈 줄·공백 줄은 거부하고 기존 기록은 그대로, 연속 중복은 저장 (golden: hist-blank-dup)" |
| `cd projects` 뒤 터미널을 닫았다 다시 열기 | 현재 폴더·프롬프트·출력이 그대로, 데이터는 다시 받지 않음 | 예상대로 | "화면: 닫았다 열어도 현재 폴더와 프롬프트가 그대로, 데이터는 다시 받지 않는다", B5-10 |

### 확장

| 입력·요청 조건 | 예상 결과 | 실제 확인 결과 | 근거 |
|---|---|---|---|
| 사이트 데이터에 프로젝트 하나 추가 | 코드 수정 없이 `projects/`에 파일이 생기고 `ls`·`cat`·Tab에 나타남 | 예상대로 | "확장: 데이터에 프로젝트를 하나 넣으면 코드 수정 없이 파일이 생기고 읽힌다", "확장: 데이터에 프로젝트를 하나 넣으면 코드 수정 없이 ls·cat에 나타난다", "확장: 데이터에 프로젝트를 하나 넣으면 Tab 후보에도 나타난다" |
| 사이트 데이터의 내용이 바뀜 | 트리를 다시 만들지 않아도 파일 내용이 따라 바뀜 | 예상대로 | "파일 내용: 데이터를 바꾸면 다시 만들지 않아도 내용이 따라 바뀐다" |
| 저장소 `_showcase`의 프로젝트 파일 이름 | 모두 `slug` 규칙에 맞음 (새 프로젝트가 조용히 빠지지 않게) | 예상대로 | "slug 규칙: 저장소의 _showcase 파일 이름은 모두 규칙에 맞는다 (새 프로젝트가 빠지지 않게)" |
| `commands.js`에 명령 객체 하나 추가 | 다른 곳을 고치지 않아도 실행, `help` 목록, Tab에 나타남 | 예상대로 | "확장: 명령 객체 하나를 추가하면 실행, help 목록, Tab에 모두 나타난다", "확장: pwd는 commands.js의 객체 하나로 추가되었다 (help에 나오고, 다른 곳은 고치지 않음)" |

## 3. 변경 전후에 유지된 동작

**어떻게 비교했나**
- 리팩터링 전 코드(태그 `before-oop`의 `assets/js/terminal.js`)를 고치지 않고 가짜 DOM 위에서 실행해 시나리오 76개의 결과를 `test/fixtures/before-oop/golden.json`에 기록했습니다.
  시나리오마다 새 페이지에서 시작해 버튼으로 열고, 화면 줄(글자·스타일·링크 주소)과 관찰값(입력값, 열림 상태, 포커스, 데이터 요청 횟수 등)을 남겼습니다.
  데이터는 2026-12-15에 받은 배포본 사본(`test/fixtures/before-oop/terminal-data.json`)입니다.
- 기록 도구를 믿을 수 있는지: 옛 코드를 다시 돌려 기록과 같은지 매번 확인합니다("before-oop 코드가 golden.json을 그대로 재현한다").
- 새 코드도 같은 76개를 돌려 비교합니다("리팩터링한 코드: 의도적 변경을 뺀 모든 시나리오가 golden.json과 같다").
  의도적 변경 목록에 있는 시나리오만 기록 대신 손으로 쓴 새 기대값과 비교하고, 목록의 항목은 기록과 실제로 달라야 합니다
  ("의도적 변경 목록: 기록된 시나리오만, 한 번씩, 이유와 함께, golden과 실제로 다른 결과"). 이미 기록과 같아진 항목이 목록에 남아 있으면 테스트가 실패합니다.

**결과**: 리팩터링(A)이 끝난 커밋 `9f2598b`에서는 76개 모두 기록과 같았습니다. 지금은 59개가 기록과 그대로 같고, 17개는 의도적 변경입니다.

**기록과 그대로 같은 59개**

| 분류 | 개수 | 시나리오 |
|---|---|---|
| 열기·데이터 받기 | 3 | `open-welcome`, `open-loading`, `open-fail` |
| 보이는 명령 | 8 | `whoami`, `about`, `projects`, `skills`, `courses`, `contact`, `clear`, `exit` |
| 숨은 명령과 파일 | 16 | `ls`, `cat-none`, `cat-about`, `cat-skills`, `cat-dir`, `cat-missing`, `cat-multi`, `cat-case`, `tokens`, `echo`, `echo-empty`, `sudo-hire`, `sudo-hire-space`, `sudo-other`, `vista`, `vista-missing` |
| 입력 해석 | 7 | `spaces`, `unknown`, `unknown-case`, `empty`, `blank`, `proto`, `proto2` |
| 명령 기록 (↑/↓) | 6 | `hist-nav`, `hist-top`, `hist-blank-dup`, `hist-max`, `hist-typed-lost`, `hist-unknown` |
| Tab 자동완성 | 10 | `tab-unique`, `tab-none`, `tab-full`, `tab-hidden2`, `tab-case`, `tab-cat`, `tab-cat-all`, `tab-cat-multi`, `tab-cd`, `tab-loading` |
| 단축키·포커스 | 9 | `ctrl-l`, `esc`, `backtick-input`, `backtick-page`, `backtick-field`, `backtick-ctrl`, `shift-tab`, `close-focus`, `opener-toggle` |

**의도적으로 바꾼 17개** (`test/fixtures/intended-changes.js`)

| 시나리오 | 입력 | 예전 | 지금 | 이유 |
|---|---|---|---|---|
| `help` | `help` | 명령 9개 | 명령 13개(`contact` 다음에 `ls`·`cd`·`pwd`·`cat`) | 파일 명령을 `help`에 보이기로 함 |
| `case` | `HELP` | 명령 9개 | 명령 13개 | 위와 같음 (`HELP`도 `help`와 같은 출력) |
| `reopen` | `help` → 닫기 → 다시 열기 | 남은 화면 13줄 | 남은 화면 17줄 | 위의 `help` 출력이 늘어남. 화면·기록 유지와 데이터 한 번만 받기는 같음 |
| `tab-multi` | `c`에서 Tab | 후보 `courses contact clear` | 후보 `courses contact cd cat clear` | 보이는 명령이 된 `cd`·`cat`도 후보 |
| `tab-empty` | 빈 칸에서 Tab | 후보 9개 | 후보 13개 | 보이는 명령이 13개 |
| `tab-hidden` | `l`에서 Tab | 그대로 `l` | `ls ` | `ls`가 더는 숨은 명령이 아님 |
| `ls-arg` | `ls projects` | 인자를 무시하고 홈 목록 | `projects/` 안의 파일 3개 | `ls`가 경로를 읽음 |
| `tab-ls` | `ls a`에서 Tab | 그대로 `ls a` | `ls about.txt` | `ls`도 경로를 받는다고 밝혀서 Tab으로 완성 |
| `cat-dir-noslash` | `cat projects` | `No such file or directory` | `Is a directory` | 끝에 `/`가 없어도 폴더 (예전엔 이름을 글자 그대로 비교) |
| `cd-none` | `cd` | `There is only ~ here. It's a small house.` | 출력 없이 홈으로 | `cd`가 실제로 폴더를 옮김 |
| `cd-projects` | `cd projects` | `projects` 명령 출력 | 출력 없이 `~/projects`로 이동 | 위와 같음 |
| `cd-projects-slash` | `cd projects/` | `projects` 명령 출력 | 출력 없이 `~/projects`로 이동 | 끝의 `/`는 무시 |
| `cd-dotdot` | `cd ..` | 농담 문구 | 출력 없이 홈에 그대로 | 루트의 부모는 루트 |
| `cd-home` | `cd ~` | 농담 문구 | 출력 없이 홈으로 | `~`는 홈 |
| `cd-file` | `cd about.txt` | 농담 문구 | `cd: about.txt: Not a directory`, 폴더 그대로 | 파일로는 이동할 수 없음 |
| `tab-cat-dir` | `cat projects/`에서 Tab | 아무 일 없음 | 후보로 `projects/`의 파일 3개 | Tab이 폴더 안까지 들어감 |
| `tab-third` | `cat about.txt s`에서 Tab | 아무 일 없음 | `cat about.txt skills.txt` | 두 번째 단어만이 아니라 마지막 단어를 완성 |

17개 중 15개는 B3(파일 명령), `tab-cat-dir`·`tab-third` 2개는 B4(경로 단위 Tab)에서 바뀌었습니다.

## 4. 기록과 다르지만 의도적 변경 목록 밖에 있는 것

아래는 기록한 76개 시나리오에 들어 있지 않은 상황이라 비교 테스트에는 나오지 않습니다. 대신 따로 적어 둡니다.

**예전 코드의 버그를 고친 것**

| 상황 | 예전 | 지금 | 근거 |
|---|---|---|---|
| `cat constructor`, `cat toString` | `TypeError`로 명령이 멈춤 (파일 목록이 일반 객체라 기본 속성을 파일로 찾음. 옛 코드를 다시 실행해 확인) | `cat: constructor: No such file or directory` | "고친 버그: cat constructor 같은 이름은 '없는 파일'로 처리 (예전 코드는 여기서 예외가 났음)" |
| 데이터를 받는 중에 닫았다 다시 열어 요청이 2개 나가고, 먼저 성공한 뒤 나중 요청이 실패 | 정상 화면을 `Could not load terminal data...`로 덮음 | 화면을 그대로 두고 명령도 계속 동작 | "고친 문제: 데이터가 도착한 뒤 늦게 실패한 요청은 화면을 덮지 않는다" |

**작은 동작 차이**

| 상황 | 예전 | 지금 | 근거 |
|---|---|---|---|
| 위와 같이 요청이 2개 나가고 둘 다 성공 | 화면을 지우고 환영 문구를 다시 찍음 | 처음 도착한 데이터로 만든 화면을 그대로 둠 | `terminal.js`의 데이터 받기 코드. **이 경우만 따로 확인하는 테스트는 없습니다** |
| 입력창의 `name` 속성 | 없음 (브라우저 개발자 도구에 "form field should have an id or name" 경고) | `name="command"`, 경고 없음 | "화면: 입력창에 name이 있어 브라우저 경고(form field should have an id or name)가 나지 않는다", B5-13 |
