# web — todoc 프론트엔드

React 19 + TypeScript + Vite + Tailwind CSS v4 + Radix UI (ToggleGroup, Tooltip). 프로젝트 전체 설명과 실행법은 [루트 README](../README.md)를 보세요.

```bash
npm ci
npm run dev           # 개발 서버
npm run lint          # ESLint
npm test              # Vitest 단위 테스트 (데이터 계약, 스케일)
npm run build         # 타입체크 + 프로덕션 빌드
npm run test:e2e      # Playwright 스모크 테스트 (로컬은 설치된 Edge 사용)
npm run screenshots   # PPT용 2x 스크린샷 → ../docs/screenshots/current/
```

`src/data/*.json`은 `analysis/analysis.py`가 생성합니다. 직접 수정하지 마세요.
