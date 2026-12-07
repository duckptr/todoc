# 검증 보고서

기준 커밋 **26d89fe**는 GitHub 읽기 전용 비교에서 현재 main과 일치했다. 원본 저장소의 Git 메타데이터 쓰기 권한이 없어 작업공간 내부의 별도 복제본에서 analysis-v2 브랜치를 만들었다. 첫 복제본의 Windows 자동 줄바꿈 변환이 원자료 체크섬 검사를 실패시켜, 최종 복제본은 `core.autocrlf=false`로 처음부터 체크아웃했다. 원자료와 기존 분석 산출물은 커밋 기준과 동일하다.

| 검증 | 결과 |
|---|---|
| `ruff check analysis` | 통과 |
| `pytest` | 17건 통과. 원자료 SHA-256, 기존 전처리·JSON 골든, v2 재생성, 기여도·공간 인접 대칭 및 모형 산출물 검증 포함 |
| `npm ci` | 초기 단계에서 esbuild 설치 스크립트가 상위 경로 조회 권한으로 실패. 오프라인 캐시 및 `--ignore-scripts`로 잠금 파일의 패키지 설치 성공 |
| `npm run lint`, `tsc -b` | 통과 |
| `npm test` | 8건 통과 |
| Production build | 임시 드라이브 별칭과 Vite의 임시 `preserveSymlinks` 설정으로 통과. 기본 Windows 경로에서는 esbuild가 상위 사용자 폴더 조회 권한으로 실패 |
| Playwright 데스크톱·모바일 | 24건 통과, 기기별 해당 없음 6건 건너뜀. 3D·2D 전환, SVG 대체, Drawer·Bottom Sheet와 분석 상세 포함 |
| 스크린샷 | 시나리오 6건 통과. `docs/screenshots/current/` PNG 21장 갱신 |
| `npm audit` | npm 레지스트리의 감사 엔드포인트 연결 실패. 취약점 수 미확인 |

`node` 20.14.0의 설치 단계에서 잠금 파일에 있던 일부 패키지의 Node 엔진 경고가 발생했다. CI는 저장소의 기존 설치 및 브라우저 절차로 재검증하도록 구성한다. 의존성은 추가하지 않았다.


## 로컬 실행 제약

Vite 임시 설정으로 빌드한 뒤 해당 빌드를 로컬 preview에서 실행해 Playwright로 확인했다. 설치·빌드 우회는 운영 코드와 배포 구성에 반영하지 않았다. 첫 모바일 스모크에서는 KPI 줄바꿈의 높이 증가로 터치 지점이 뷰포트 밖에 있었다. 모바일에서 장식 아이콘을 숨기고 간격을 줄인 뒤 같은 테스트를 통과했다.

원자료·기존 JSON과 LICENSE의 Git diff가 없음을 확인했다. 추적 파일명과 분석·웹 소스에서 점검한 환경 파일 및 비밀키 패턴은 발견되지 않았다. 이 확인은 의존성 취약점 감사와 범위가 다르다. Python 실행에서 pandas의 `set_index(verify_integrity=...)` 폐기 예정 경고가 발생했다.
