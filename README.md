# portfolio-oop: 터미널 이스터에그를 객체로 다시 만들기

객체지향 프로그래밍 과제 제출물입니다. 1차 과제로 만든 포트폴리오 사이트(<https://munain0417.github.io/>)를 이 저장소로 복사한 뒤,
사이트 안의 **터미널 이스터에그**를 객체로 다시 설계하고, 그 위에 실제로 동작하는 **가상 파일 시스템**을 붙였습니다.
- 배포본: <https://munain0417.github.io/portfolio-oop/> (상단의 `>_` 버튼 또는 `` ` `` 키로 터미널 열기)
- 개선 전후 비교: <https://github.com/munain0417/portfolio-oop/compare/before-oop...main>

## 1. 개선한 내용

**개선 대상.** 사이트의 터미널 이스터에그입니다. 방문자가 `help`, `about`, `projects` 같은 명령을 치면 사이트의 프로필·프로젝트 데이터를 터미널 모양으로 보여 줍니다.

**이전 방식** (태그 `before-oop`의 [`assets/js/terminal.js`](https://github.com/munain0417/portfolio-oop/blob/before-oop/assets/js/terminal.js), 434줄)
- 즉시 실행 함수 하나 안에서 데이터, 명령 기록, 열림 상태, DOM 요소를 모두 변수로 나눠 씀
- 명령 16개(보이는 9개, 숨은 7개)가 `COMMANDS` 객체 하나에 있고, 각 명령이 출력할 DOM을 직접 만듦
- 숨은 `ls`·`cat`은 `FILES`라는 이름 목록(`"about.txt": "about"` 등)으로 다른 명령을 대신 실행할 뿐이고, 진짜 폴더는 없음.
  `cd`는 상태가 없어서 `cd projects`면 `projects` 출력을 보여 주고, 그 밖에는 `There is only ~ here. It's a small house.`라고만 답함
- 테스트가 없었고, 규칙(기록 50개, 빈 줄은 기록 안 함 등)이 입력 이벤트 처리 코드(제출·키 입력) 안에 섞여 있어 동작만 따로 확인하기 어려웠음

**개선한 이유.** 상태와 규칙이 한곳에 모여 있지 않아서 고치거나 늘릴 때 어디를 건드려야 하는지가 코드에서 드러나지 않았습니다.
그리고 `cd`·`ls`·`cat`은 이름만 셸이고 폴더라는 상태가 없었습니다. 이 기능은 "현재 폴더", "경로 규칙", "잘못된 이동은 거부하고 상태 유지"처럼
객체가 지켜야 할 규칙이 분명해서, 책임과 규칙을 객체로 나누기에 알맞은 대상이라고 판단했습니다.

**변경한 방식.** 두 묶음으로 나눠 커밋했고, 비교 링크에서 묶음별로 볼 수 있습니다.

| 묶음 | 커밋 | 내용 |
|---|---|---|
| A. 리팩터링 (동작 유지) | [`before-oop...9f2598b`](https://github.com/munain0417/portfolio-oop/compare/before-oop...9f2598b) (A1~A4, A+) | 먼저 예전 코드의 동작을 시나리오 76개로 기록(`golden.json`)하고, 코드를 `assets/js/terminal/`의 ES 모듈로 나눔. 화면 출력이 기록과 같은지 테스트로 비교(A가 끝난 `9f2598b`에서 76개 모두 일치) |
| B. 가상 파일 시스템 (의도적 변경) | [`9f2598b...6b3ee38`](https://github.com/munain0417/portfolio-oop/compare/9f2598b...6b3ee38) (B1~B5, B+) | 사이트 데이터로 폴더·파일 트리를 만들고 `cd`·`ls`·`cat`·`pwd`가 실제로 동작. 경로 단위 Tab 자동완성, 프롬프트에 현재 폴더 표시. 바뀐 출력은 이유와 함께 목록으로 관리 |

결과로 명령은 17개(새 명령 `pwd`)가 되었고, 코드는 모듈 14개로 나뉘었습니다.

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

## 3. 객체의 담당과 협력

주요 객체는 아래 여섯입니다. 화면(DOM)을 다루는 것은 `Terminal`과 표 밑의 `DomOutput`뿐이고, 나머지는 DOM 없이 동작해서 Node에서 그대로 테스트합니다.

| 객체 (파일) | 가진 상태 | 하는 일 | 지키는 규칙 |
|---|---|---|---|
| `Terminal` (`terminal.js`, 페이지 전용) | 열림 여부, 화면 요소 | 키 입력을 받아 `Shell`에 넘기고, 실행 뒤 프롬프트·창 제목 갱신 | 열린 동안 포커스가 터미널 밖으로 나가지 않음, 닫으면 원래 자리로 |
| `Shell` (`shell.js`) | **현재 폴더** | `execute(줄)`: 줄을 나눠 명령을 찾아 실행. `changeDirectory`, `complete`(Tab) | 현재 폴더는 항상 트리 안의 폴더. 거부된 이동은 상태를 바꾸지 않음 |
| `CommandRegistry` (`command-registry.js`) | 이름 → 명령 (`Map`) | `register`, `find`(대소문자 무시) | 모양이 틀리거나 이름이 겹치는 명령 거부. 잠근 뒤에는 등록 거부 |
| 명령 17개 (`commands.js`) | 없음 | `execute(args, context)` | 출력은 받은 `output`으로만 (DOM을 모름) |
| `FileSystem` (`file-system.js`) | 루트(= 홈 `~`) | `resolve(경로, 시작 폴더)` → 항목 또는 오류 | `~`·`/`·`.`·`..`·상대 경로 규칙. 트리를 바꾸지 않음 |
| `Directory`·`File` ← `Entry` (`file-system.js`) | 이름, 부모 / 자식들 / 내용 함수 | `path()`, `isDirectory()` / `get`·`list`·`add` / `write` | 잘못된 이름은 만들 때 거부. `add`는 겹치는 이름과 고리를 거부. `list()`는 복사본 |

그 밖에 `CommandHistory`(↑/↓ 기록. 빈 줄은 저장 안 함, 최대 50개), `Completer`(Tab에서 무엇을 완성할지 결정), `buildFileTree`(사이트 데이터로 잠긴 트리를 만드는 함수),
`DomOutput`·테스트용 `MemoryOutput`(출력 조각을 화면 또는 배열에 씀)이 있습니다.

**`cd ../projects` 한 번의 협력** (홈 `~`에서 입력. 루트의 부모는 루트라서 `..`은 홈에 머뭅니다)

```mermaid
sequenceDiagram
    actor U as 사용자
    participant T as Terminal
    participant H as CommandHistory
    participant S as Shell
    participant R as CommandRegistry
    participant C as cd 명령
    participant F as FileSystem
    participant O as Output
    U->>T: cd ../projects (Enter)
    T->>H: add(줄)
    T->>S: execute(줄, output)
    S->>O: command(프롬프트 ~, 줄)
    S->>R: find("cd")
    R-->>S: cd 명령
    S->>C: execute(["../projects"], context)
    C->>S: changeDirectory("../projects")
    S->>F: resolve("../projects", 현재 폴더)
    alt 폴더를 찾음
        F-->>S: projects 폴더
        Note over S: 현재 폴더 = ~/projects (상태를 바꾸는 곳은 여기뿐)
        S-->>C: 성공 (출력 없음)
    else 없는 경로이거나 파일
        F-->>S: 오류, 또는 파일
        S-->>C: 오류 (현재 폴더 그대로)
        C->>O: line("cd: ../projects: ...")
    end
    T->>S: prompt(), title()
    Note over T: 입력 줄 옆 프롬프트와 창 제목을 ~/projects로
```

`Terminal`은 줄을 받아 넘기고 화면만 갱신합니다. `cd` 명령은 경로를 직접 해석하지 않고 `Shell`에 이동을 요청하고, `Shell`은 상태가 없는 `FileSystem.resolve`에 경로를 읽게 합니다.
`resolve`가 결과를 다 만든 뒤 그것이 폴더일 때만 현재 폴더에 대입하므로, 실패한 요청이 상태를 바꿀 틈이 없습니다.

## 4. 적용한 객체지향 개념

- **캡슐화**: 상태는 `#` 비공개 필드에 두고 정해진 메서드로만 바꿉니다(현재 폴더는 `Shell.changeDirectory`만, 항목의 부모는 `Directory.add`만).
  다 만든 파일 트리와 명령 목록은 잠가서(`lock()`) 명령은 읽기만 합니다.
- **상속** (`Entry` ← `Directory`, `File`): 폴더와 파일은 이름 규칙, 부모, `path()` 계산을 같은 코드로 쓰므로 그 코드를 `Entry`에 한 번만 둡니다.
- **다형성** (`isDirectory()`): 항목은 자기가 폴더인지만 답하고, 그에 따른 처리는 명령이 정합니다. 같은 폴더라도 `cat`은 `Is a directory`, `ls`는 목록으로 반응이 다르기 때문입니다.
- **명령에는 기반 클래스를 두지 않음**: 명령 17개는 모양(`name`, `execute` 등)만 같고 나눠 쓸 구현이 없습니다. 모양은 `CommandRegistry`가 등록할 때 검사하고, 새 명령은 객체 하나로 추가합니다(`pwd`).
- **의존성 주입**: `Terminal`은 `document`·`fetch`를, 명령은 `context`로 `output`을 받습니다. 그래서 같은 코드를 테스트에서는 가짜 DOM과 `MemoryOutput`으로 실행합니다([5장](#5-중요한-설계-결정)).

## 5. 중요한 설계 결정

**결정 1. 현재 폴더는 `Shell`만 바꾸고, 경로는 상태가 없는 `FileSystem.resolve`가 읽는다.**
- 다른 방법: `cd`·`ls`·`cat`이 각자 폴더를 따라가며 경로를 해석하고, `cd`는 따라가는 도중에 현재 폴더를 바꾸는 방식
- 고른 이유: "잘못된 이동은 거부하고 상태를 유지한다"는 규칙을 한 곳에서 지킬 수 있습니다. `resolve`가 경로를 끝까지 읽은 뒤 결과가 폴더일 때만 `changeDirectory`가 대입하므로,
  실패한 요청이 상태를 반쯤 바꿀 수 없습니다. `ls`·`cat`·`cd`·Tab이 같은 규칙을 씁니다.
- 대가: `resolve`는 항목만 돌려주므로 "폴더여야 하는가"는 쓰는 쪽(`changeDirectory`, `ls`, `cat`)이 `isDirectory()`로 다시 확인합니다([4장](#4-적용한-객체지향-개념)).
  경로 해석을 따로 객체로 떼지 않아 `FileSystem`이 트리 보관과 경로 규칙을 함께 맡습니다

**결정 2. 명령은 같은 모양의 객체이고, 출력은 `Output`으로 받는다.**
- 다른 방법: 예전처럼 명령이 DOM 요소를 직접 만드는 방식, 또는 `Command` 기반 클래스 아래에 명령 클래스 17개를 두는 방식
- 고른 이유: 리팩터링이 동작을 바꾸지 않았다는 근거를 만들려면, 같은 명령을 브라우저 밖에서 돌려 예전 기록과 **줄·스타일·링크까지** 비교해야 합니다.
  명령이 출력 조각만 만들고 `Output`에 넘기므로, 페이지에서는 `DomOutput`이, 테스트에서는 `MemoryOutput`이 같은 명령을 받습니다. 또 `about` 명령과 `cat about.txt`가 같은 화면 함수(`views.js`)를 써서 두 출력이 어긋날 수 없고,
  새 명령은 `commands.js`에 객체 하나로 끝납니다(`pwd`)
- 대가: 출력 조각 형식(글자 / 스타일 글자 / 링크)이라는 약속을 지켜야 하고, 새로운 표현이 필요하면 형식과 `DomOutput`을 같이 고쳐야 합니다.

## 6. 확인한 동작

자동 테스트와 브라우저 테스트를 모두 진행했습니다.
- **자동 테스트**: `npm test` 344개 통과(2026-12-16). 객체 단위 테스트와 함께, 가짜 DOM 위에서 페이지의 `Terminal`까지 실행해 화면 줄·입력값·포커스를 확인합니다
- **브라우저 테스트**: 배포 페이지에서 정해 둔 절차를 직접 실행했습니다(2026-12-15). 리팩터링 뒤 18단계(A5), 파일 시스템 뒤 15단계(B5) 모두 정상([`docs/manual-check.md`](docs/manual-check.md)).

**대표 확인 사례** (전체 사례는 [`docs/verification.md`](docs/verification.md))

| 분류 | 입력·요청 조건 | 예상 결과 | 실제 확인 결과 (근거) |
|---|---|---|---|
| 정상 | `cd projects` 뒤 `pwd`, `ls` | 프롬프트가 `~/projects$`, `pwd`는 `~/projects`, `ls`는 프로젝트 파일 3개 | 예상대로. 테스트 "정상: cd projects 뒤 pwd는 ~/projects, ls는 파일 3개", 브라우저 B5-4·5 |
| 경계 | 홈에서 `cd ..`, 인자 없는 `cd` | 둘 다 홈(`~`). 루트의 부모는 루트 | 예상대로. 테스트 "경계: 홈(루트)에서 cd .. → 홈, 인자 없는 cd → 홈" |
| 예외 | `~/projects`에서 `cd nope`, `cd ../about.txt` | 오류 한 줄(`No such file or directory` / `Not a directory`), 현재 폴더와 프롬프트는 그대로 | 예상대로. 테스트 "거부 + 상태 유지: 없는 경로로 cd → 오류, 현재 폴더 그대로", "거부 + 상태 유지: 파일로 cd → Not a directory, 현재 폴더 그대로", 브라우저 B5-8 |
| 상태 유지 | 모든 명령을 여러 인자로 실행 | 원본 사이트 데이터와 파일 트리가 바뀌지 않음 | 예상대로. 테스트 "상태 유지: 모든 명령을 실행해도 원본 데이터는 바뀌지 않는다", "상태 유지: 파일 명령을 실행해도 트리와 원본 데이터는 그대로" |
| 확장 | 사이트 데이터에 프로젝트 하나 추가 | 코드 수정 없이 `ls`·`cat`·Tab에 새 파일이 나타남 | 예상대로. 테스트 "확장: 데이터에 프로젝트를 하나 넣으면 코드 수정 없이 ls·cat에 나타난다", "확장: 데이터에 프로젝트를 하나 넣으면 Tab 후보에도 나타난다" |

**변경 전후에 유지된 동작**
- 리팩터링 전 코드(`before-oop`)를 가짜 DOM 위에서 실행해 시나리오 76개의 결과를 `golden.json`에 기록했습니다. 같은 시나리오를 새 코드로 돌려 비교합니다(테스트 "리팩터링한 코드: 의도적 변경을 뺀 모든 시나리오가 golden.json과 같다")
- 리팩터링(A)이 끝났을 때는 76개 모두 기록과 같았습니다. 지금은 **59개가 기록과 그대로 같고**, 파일 시스템(B) 때문에 일부러 바꾼 **17개는 손으로 쓴 새 기대값과 같습니다**.

## 7. 이점·비용·한계

**다른 방법과 비교**

| 방법 | 이점 | 비용·문제 |
|---|---|---|
| 예전 파일 하나에 현재 폴더 변수만 추가 | 코드가 가장 적고 파일 하나만 불러옴 | 경로·폴더 규칙이 다시 이벤트 처리 코드와 섞이고, 브라우저 없이 확인할 방법이 없음 |
| 프레임워크(React 등)로 다시 작성 | 화면 상태 갱신이 편함 | 빌드 도구가 필요하고, 정적 Jekyll 사이트의 작은 기능 하나에 비해 큼 |
| **이번 방식** (객체 + ES 모듈, 빌드 없음) | 규칙이 객체 안에 있어 따로 테스트할 수 있음. 새 명령은 객체 하나, 새 프로젝트는 `_showcase`에 파일 하나만 더하면 터미널에도 나타남(파일 이름이 slug 규칙에 맞아야 하고, 테스트가 이를 검사) | 아래 비용 |

**비용**
- 코드가 늘었습니다(434줄 → 1217줄).
- 브라우저가 파일 하나 대신 모듈 14개를 따로 받습니다
- 테스트와 기록(테스트 코드(`test/` 아래 JS) 약 2,100줄, `golden.json` 약 98KB)을 함께 관리해야 합니다. 동작을 일부러 바꿀 때마다 의도적 변경 목록에 새 기대값과 이유를 손으로 적어야 합니다

**한계**
- 페이지는 `main.js?v=...`로 캐시를 피하지만, 그 안에서 불러오는 하위 모듈(`shell.js` 등)에는 `?v=`가 없습니다. 배포 직후 잠깐은 예전 모듈이 캐시에 섞일 수 있습니다
- 로컬에 Jekyll을 설치하지 않아, 데이터 템플릿에 추가한 프로젝트 `slug`는 배포본에서만 확인했습니다(배포된 `terminal-data.json`이 테스트 데이터 `test/fixtures/site-data.json`과 같음)
- 명령이 받는 사이트 데이터는 얼리지(freeze) 않았습니다. 명령이 데이터를 바꾸지 않는다는 것은 "모든 명령을 실행해도 원본 데이터는 바뀌지 않는다" 테스트로만 확인합니다

## 8. 출처

- 사이트 템플릿: [luost26/academic-homepage](https://github.com/luost26/academic-homepage) (MIT License, Copyright (c) 2024 Shitong Luo. 저장소의 `LICENSE`)
- Vista 모드(`vista` 명령) 스타일: [luost26/academic-homepage-frutiger-aero](https://github.com/luost26/academic-homepage-frutiger-aero) (MIT License)
- Vista 모드 배경 사진: Karen Arnold, [CC0](https://www.publicdomainpictures.net/en/view-image.php?image=242003&picture=grass-background)
- 이 저장소의 출발점: 1차 과제 사이트 <https://munain0417.github.io/>
- 테스트는 Node 내장 `node:test`만 씁니다. 외부 라이브러리는 없습니다
