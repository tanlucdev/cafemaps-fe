<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Cafe Maps Rules

- Write all Markdown documentation in English. Preserve localized UI strings, quotations, and examples in their original language when the context requires it.
- Files max 300 lines; large component becomes `ComponentName/index.tsx`.
- Fetch code lives in `src/apis/[feature]/index.ts`; no feature API in `src/lib`.
- Split feature code into `hooks`, `helpers`, `constants` only when file would exceed 300 lines or logic is reused.
- Before touching Next APIs, check installed Next version and local docs path; if `node_modules/next/dist/docs/` is missing, use official Next docs.
- Branch names should describe the work only; do not append dates like `-20250820`.
- Push with the `tanlucdev` GitHub account; keep `origin` set to `https://tanlucdev@github.com/tanlucdev/cafe-finder-fe.git`.

## Chạy và kiểm thử local

- Khi người dùng yêu cầu chạy localhost để kiểm thử tính năng, khởi động cả frontend và backend local. Trỏ `API_URL` và `NEXT_PUBLIC_API_URL` vào `http://localhost:<cổng-backend>/api` để SSR và proxy frontend dùng cùng API. Chỉ dùng API production hoặc staging khi người dùng yêu cầu rõ.
- Backend local phải kết nối cơ sở dữ liệu Cafe Maps có dữ liệu quán thật. Nếu DB hoặc schema chưa sẵn sàng, báo rõ nguyên nhân và điều kiện cần để tiếp tục; không thay bằng mock, seed hay fixture trừ khi người dùng yêu cầu rõ.
- Kiểm tra request của tính năng qua `/api-proxy`, xác nhận kết quả từ DB thật trước khi gửi link dùng hostname `localhost`.

## Commit và pull request

- Dùng Conventional Commits có scope: `type(scope): mô tả ngắn bằng tiếng Anh`.
- Dùng `feat` cho tính năng mới, `fix` cho sửa lỗi. Scope là module thực sự thay đổi, ví dụ `feat(cafe): show original experience posts` hoặc `fix(cafe): resolve Instagram profile handles`.
- Tiêu đề PR dùng cùng format và phản ánh thay đổi chính. Với PR một commit, dùng đúng tiêu đề commit. Khi squash merge, dùng tiêu đề PR. Để GitHub tự thêm số PR.
