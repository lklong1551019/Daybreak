# Daybreak - plan (bản 2)

Báo cá nhân cho macOS và web: mỗi sáng 6 giờ gom tin hôm qua, lọc theo gu, lưu vào Google Drive và gửi
tóm tắt qua Zalo bot. App và repo tên Daybreak; "Bản Tin Sáng" là tên tờ báo hiện trên trang.

Cập nhật: 28/12/2026. Trạng thái: phase 1 chạy thật, phase 2 đến 5 đã viết xong và có test.
Mock: https://claude.ai/artifact/XdjtMzv1BFqo3qVY5RxiyV

## 1. Đã chốt

| Việc | Quyết định |
|---|---|
| Giao diện | A - Tờ báo sáng |
| Báo Việt Nam | VnExpress và Thanh Niên |
| Nguồn khác | Android Developers Blog, blog.google, 9to5Google, Android Authority, Hacker News |
| Chủ đề | Android/mobile, AI/công nghệ, chính trị lớn, thế giới, khoa học |
| LLM | Sonnet 5.6, effort medium, chạy bằng token gói Claude Pro của bạn |
| Lịch | 6 giờ sáng, dự phòng mỗi giờ từ 7 tới 10 giờ (giờ Việt Nam) |
| Dữ liệu | Chỉ giữ 7 ngày, cũ hơn thì xóa hẳn, không qua thùng rác |
| Repo | Public (đổi từ private, 28/12/2026) |
| Tin Zalo | Mỗi tin có link mở bài gốc |
| Màn hình thêm | Nguồn tin; Token và chi phí (cả web và macOS) |

Bổ sung sau khi duyệt (28/12/2026):

- Tên app và repo: **Daybreak**. Tin Zalo để plain text.
- App và web hiện ảnh của từng tin, tải thẳng từ báo khi xem, không lưu vào Drive. Nguồn không
  kèm ảnh (Android Developers Blog, Hacker News) thì job lấy ảnh đại diện trong trang bài gốc, nếu trang có.
- App macOS có icon riêng và cửa sổ kiểm tra bản mới, cách cài như Tenure: `git pull && scripts/install-app.sh`.
- Icon "Chân trời dòng chữ", theme "Rạng đông": tím than và đỏ san hô, chữ Bitter và Be Vietnam Pro, sáng tối theo
  hệ thống. Web gom trong `apps/web/src/theme.css`, Mac trong `Reader/Sources/Theme.swift`.
- Tin có ba cỡ: tin đầu trang, tin chính mỗi chủ đề (có tóm tắt), tin ngắn (chỉ tiêu đề). Đổi gì cũng có Hoàn tác.
- Tin đầu trang và tin chính không có ảnh thì hiện hình mặt trời mọc như icon.
- App và web tải lại khi quay lại sau 10 phút. Để mở yên thì từ 6 giờ cứ 10 phút xem Drive một lần tới khi có báo hôm nay.
- Google chỉ cho trình duyệt giữ đăng nhập một giờ, sau đó bấm một lần để tiếp tục.
- Sau mỗi tính năng: dọn code, refactor, kiểm tra CVE và hiệu năng, cập nhật docs, rồi commit và push.

## 2. Cách hoạt động

```
   khoảng 6:05 sáng, Google Apps Script gọi GitHub Actions
RSS, HN  -->  gom -> lọc -> chấm điểm -> tóm tắt -> số báo  -->  Google Drive  -->  web, macOS
                            (Claude Code, gói Pro)      |             ^
                                                        +--> Zalo     +-- gu, nguồn tin, đã đọc
```

1. Đọc cài đặt từ Drive: gu, nguồn tin, link chờ học.
2. Gom tin, giữ tin có giờ đăng trong ngày hôm qua (0h-24h giờ Việt Nam), bỏ trùng.
3. Loại bằng luật: nguồn đã tắt, từ khóa ẩn. Bước này không tốn token.
4. Sonnet chấm điểm tiêu đề và mô tả, tối đa 150 tin, trong một request.
5. Tải nội dung 12 bài điểm cao nhất, Sonnet tóm tắt. Trang không đọc được (X, trang bắt đăng nhập) xuống cuối, không có
   tóm tắt.
6. Ghi số báo lên Drive, rồi gửi Zalo.
7. Xóa dữ liệu quá 7 ngày.

**Hẹn giờ trên Google, không dựa vào lịch của GitHub.** Ngày 29/12/2026 lịch GitHub không chạy lần nào, dù đủ mọi điều
kiện trong tài liệu; nhiều người khác cũng gặp. `scripts/google-timer.js` gọi job lúc khoảng 6, 7 và 8 giờ. Lịch GitHub
vẫn giữ làm dự phòng, 6:33 tới 10:33.

**Chạy nhiều lần không sao:** job xem Drive trước. Số báo đã gửi thì chỉ dọn dẹp, có số báo nhưng chưa gửi thì chỉ gửi,
chưa có gì thì chạy lại từ đầu. Nhờ vậy không tốn token hai lần.

## 3. Stack

| Phần | Công nghệ | Ghi chú |
|---|---|---|
| Job | TypeScript, Node, Vitest | Dùng chung ngôn ngữ và kiểu dữ liệu với web |
| Web | React 19, Vite, TypeScript | Giống Tenure |
| macOS | Swift 6, SwiftUI, macOS 26 | Giống Tenure, không dùng thư viện ngoài |
| LLM | Claude Code CLI, chế độ `-p`, khóa phiên bản | Chạy không có tool nào, output theo JSON Schema |
| Lưu trữ | Google Drive, scope `drive.file` | App chỉ thấy file do chính nó tạo |
| Chạy theo lịch | Google Apps Script gọi job trên GitHub Actions | Ước tính vài trăm phút/tháng, gói Free có khoảng 2000 |
| Đăng web | GitHub Pages | Miễn phí với repo public, giống Tenure. Trang giới thiệu và privacy đã có trong `site/`, web app sẽ ở `/app/` |

**Repo public:** ai cũng xem được code, docs và log của GitHub Actions. Token nằm trong Actions Secrets, còn tin và gu
nằm trong Drive của bạn. Trang web mở được bằng link, nhưng người lạ chỉ thấy màn đăng nhập. Log có ghi tên nguồn tin
bị lỗi. GitHub tắt lịch chạy nếu repo public không có hoạt động trong 60 ngày.

## 4. Kiến trúc

Clean Architecture: phụ thuộc chỉ đi vào trong. Lớp trong không biết Drive, Zalo hay Claude là gì.

```
Daybreak/
  packages/
    domain/          kiểu dữ liệu và luật thuần, không gọi mạng, không đọc giờ hệ thống
    application/     các use case và các port (interface)
    adapters/
      feeds-rss/     đọc RSS và nội dung bài
      feeds-hn/      đọc Hacker News
      llm-claude/    gọi Claude Code, đọc số token
      store-drive/   đọc, ghi, xóa file trên Drive
      notify-zalo/   gửi tin Zalo
    contracts/       JSON Schema và file mẫu, dùng chung cho TypeScript và Swift
  apps/
    job/             ghép các mảnh lại, điểm chạy của GitHub Actions
    web/             React
    mac/             SwiftUI, chia module như Tenure
  docs/
```

| Use case | Một trách nhiệm |
|---|---|
| `CollectNews` | Gom, lọc theo ngày, bỏ trùng |
| `RankNews` | Chấm điểm theo gu, chia hạn mức mỗi chủ đề |
| `BuildEdition` | Tóm tắt và dựng số báo |
| `SendDigest` | Soạn tin Zalo và gửi đúng một lần |
| `LearnTaste` | Đoán sở thích từ link bạn dán |
| `PurgeOldData` | Xóa dữ liệu quá 7 ngày |
| `RunMorning` | Gọi các use case trên theo thứ tự, biết chạy tiếp từ chỗ dở |

SOLID áp dụng cụ thể:

- **S:** mỗi module một việc, có README ngắn: làm gì, không được làm gì, phụ thuộc gì.
- **O:** thêm nguồn RSS là thêm một dòng cấu hình. Thêm loại nguồn mới là thêm một adapter, không sửa use case.
- **L:** mọi adapter của cùng một port phải qua cùng một bộ test.
- **I:** port nhỏ: `FeedReader`, `ArticleReader`, `LanguageModel`, `EditionStore`, `SettingsStore`, `UsageLog`,
  `Messenger`, `Clock`.
- **D:** use case chỉ biết port. Đổi từ gói Pro sang API key, hoặc từ Zalo sang kênh khác, là thay một adapter.

CI kiểm tra chiều phụ thuộc tự động, giống `scripts/check-deps.sh` của Tenure.

Giữ cho dễ đọc: số báo được dựng hoàn chỉnh trong job, web và Mac chỉ hiển thị. Không viết lại luật chấm điểm
bằng Swift.

## 5. Test

| Loại | Kiểm tra gì |
|---|---|
| Unit, `domain` | Bỏ trùng, chọn ngày theo giờ Việt Nam, hạn mức chủ đề, cắt tin 2000 ký tự, mốc xóa 7 ngày, estimated cost |
| Unit, `application` | Từng use case với port giả: Zalo lỗi, hết token, lần dự phòng không gửi trùng |
| Adapter | RSS mẫu thật đã lưu, phản hồi giả của Drive, Zalo, Claude. Không gọi mạng |
| Contract | TypeScript và Swift đọc cùng một bộ file mẫu và ra cùng kết quả |
| Web | Component test với Testing Library, cộng vài test Playwright cho luồng chính |
| macOS | Swift Testing cho view model và DriveSync |
| Tích hợp | Cả buổi sáng chạy trên bộ nhớ, giả lập 10 ngày liên tiếp |
| Chạy thử | `--dry-run`: đọc nguồn thật, không gọi LLM, không gửi, không xóa |

CI chạy typecheck, lint, test và kiểm tra phụ thuộc trên mỗi lần push. Mục tiêu: phủ ít nhất 90% cho `domain` và
`application`. Kiểm tra với dịch vụ thật là một lệnh riêng, bạn tự chạy khi cần.

## 6. Token gói Pro

Bạn chạy `claude setup-token` trên máy, rồi tự dán token vào GitHub Actions Secrets. Token có hạn một năm.

**Điều cần biết trước khi chọn cách này:**

- **Dùng chung giới hạn.** Job trừ vào cùng giới hạn 5 giờ và giới hạn tuần với chat và Claude Code của bạn.
- **Quy định chưa nói rõ.** Tài liệu cho phép dùng gói của chính bạn với Claude Code và cấm dùng gói cá nhân để phục
  vụ người khác. Tài liệu không nhắc tới job cá nhân chạy theo lịch, nên quy định có thể thay đổi. App này chỉ
  dành cho một mình bạn.
- **Tắt usage credits** trong Settings > Usage của Claude. Nếu bật, vượt giới hạn sẽ bị tính thêm tiền.
- **Không đặt `ANTHROPIC_API_KEY` trong repo.** Nếu có, Claude Code dùng key đó và tính tiền API.

**Để dành token cho bạn:**

| Cách | Mức |
|---|---|
| Lọc bằng luật trước khi gọi LLM | Tối đa 150 tiêu đề |
| Chỉ đọc nội dung bài điểm cao | 12 bài, cắt bớt bài quá dài |
| Gộp nhiều tin vào một request | 3 request mỗi ngày |
| Daily limit | 100K token, kiểm tra trước mỗi request |
| Chạm daily limit, hết rate limit hoặc lỗi | Vẫn gửi bản tin, dùng mô tả có sẵn trong RSS |

Đo ngày 28/12/2026 với tin thật: 3 request, khoảng 37K token, estimated cost khoảng 0,17 USD theo số Claude Code
báo. Bạn không bị tính số tiền này.

### Màn Token và chi phí

- **Token là số thật.** Claude Code trả về số input và output token của mỗi request.
- **Tiền là ước tính.** Claude Code trả về `total_cost_usd` tính theo giá API ngay trên máy, không phải hóa đơn. Màn hình
  ghi rõ là "estimated cost".
- **Không xem được phần trăm gói Pro còn lại** từ job. Mình không thấy tài liệu nào có số này cho chế độ `-p`. Bạn xem
  trong Claude.
- Có tổng hôm nay, 14 ngày qua, biểu đồ từng ngày và chi tiết theo bước.

## 7. Nguồn tin

Đã đo ngày 28/12/2026 từ máy này:

| Nguồn | Độ phủ |
|---|---|
| VnExpress, feed theo mục | 77 giờ trở lên, đủ cho cả ngày hôm qua |
| Thanh Niên, thời sự và thế giới | 42 và 80 giờ, đủ. Feed trang chủ chỉ phủ 5 giờ nên không dùng |
| Nguồn Android | Nhiều ngày |
| Hacker News | Trang RSS trung gian có lúc lỗi 502, nên dùng API riêng của HN |

Mục thời sự của Thanh Niên chứa 50 tin. Ngày nhiều tin có thể tràn, nên job tự cảnh báo khi feed không lùi về tới
đầu ngày hôm qua.

**Màn Nguồn tin:** bật tắt nguồn, chọn mục, thêm RSS mới, từ khóa luôn ẩn, và tình trạng từng nguồn sáng nay.
Nguồn mới được kiểm tra trong lần chạy kế tiếp, vì trình duyệt không được phép tải RSS của trang khác.

**Dạy gu bằng link:** link bạn dán được đọc trong lần chạy 6 giờ kế tiếp, cả trên web lẫn Mac. Bản trước mình nói Mac
có kết quả ngay; giờ bỏ, để token Pro chỉ nằm ở một nơi và chỉ chạy một lần mỗi ngày.

## 8. Tin nhắn Zalo

- 5 tin, mỗi tin gồm tiêu đề, một câu tóm tắt và link bài gốc. Cuối tin có link mở số báo đầy đủ.
- Link lấy từ RSS, không lấy từ LLM, nên không có link bịa.
- API giới hạn 2000 ký tự. Nếu dài hơn, tách thành hai tin ở ranh giới giữa hai mục, không cắt ngang link.
- Tài liệu Zalo không nhắc tới link ẩn sau chữ, nên hiện URL đầy đủ. Phase 0 kiểm tra link có bấm được không.
- Nếu Zalo từ chối vì từ nhạy cảm (mã 423), gửi lại bản chỉ có tiêu đề và link, rồi bản chỉ có link số báo.

## 9. Dữ liệu trên Drive

| File | Giữ bao lâu |
|---|---|
| `editions/<ngày>.json` | 7 ngày, rồi xóa hẳn |
| `reading.json` (đã đọc, đọc sau) | Mục của tin quá 7 ngày bị xóa theo |
| `taste.json`, `sources.json`, `inbox.json`, `suggestions.json` | Luôn giữ, vài KB |
| `usage.json` | 90 ngày, chỉ có số token, vài KB |
| `job-state.json` | Luôn giữ, vài KB |

- "Đã lưu" đổi thành **"Đọc sau"** và cũng hết hạn sau 7 ngày, để không ai tưởng tin được giữ mãi.
- Xóa hẳn là không lấy lại được. Vì vậy job chỉ xóa file do app tạo, có đánh dấu riêng và có ngày trong dữ liệu
  quá 7 ngày. Nếu số file cần xóa cao bất thường thì dừng và báo lỗi.
- Job và app không ghi chung file nào, nên không đè dữ liệu của nhau.

## 10. Các phase

| Phase | Làm gì | Xong khi |
|---|---|---|
| 0. Thử rủi ro | Từ GitHub: đọc 2 báo VN, gọi Claude bằng token Pro, ghi và xóa trên Drive, gửi Zalo có link | Cả bốn chạy thật, có số token đo được |
| 1. Khung và bản tin không LLM | Monorepo, CI, `domain`, `application`, các adapter, lịch 6h/7h, xóa 7 ngày | 3 sáng liên tiếp nhận đúng một bản tin |
| 2. LLM | Chấm điểm, tóm tắt, daily limit, ghi số token | Token thật dưới daily limit; ép hết token vẫn có bản tin |
| 3. Web | Hôm nay, 7 ngày qua, Đọc sau, Nguồn tin, Token | Dùng được trên điện thoại, đổi nguồn có tác dụng sáng hôm sau |
| 4. Dạy gu | Dán link, xác nhận, chỉnh gu | Link mới làm thay đổi số báo kế tiếp |
| 5. macOS | Đủ các màn như web, đọc offline | Đọc sau và Nguồn tin đồng bộ hai chiều với web |

## 11. Rủi ro

| Rủi ro | Xử lý |
|---|---|
| Báo VN chặn IP của GitHub | Thử đầu tiên. Nếu bị chặn, chạy cùng job đó bằng launchd trên Mac |
| Claude đổi quy định hoặc cách đăng nhập của chế độ `-p` | Khóa phiên bản Claude Code; đổi sang API key chỉ là thay adapter |
| Job 6 giờ sáng ảnh hưởng giới hạn 5 giờ khi bạn bắt đầu làm việc | Đo ở phase 0. Tài liệu không nói rõ khi nào cửa sổ 5 giờ bắt đầu |
| Hạn mức tin nhắn tháng của Zalo bot chưa rõ | Cần khoảng 30-60 tin/tháng, bạn xem trong Zalo Bot Creator |
| Chỉ còn 2 báo VN nên khó nhận ra "tin chính trị lớn" bằng số báo cùng đưa | Để Sonnet đánh giá mức quan trọng, cộng điểm khi cả hai báo cùng đưa |
| Bài báo chứa câu lệnh lừa LLM | Claude chạy không có tool, output phải đúng schema |

## 12. Bạn cần tự làm trước phase 0

Mình không xem hay nhập token của bạn.

1. GitHub: tạo repo public.
2. Claude: chạy `claude setup-token`, dán vào Actions Secrets, tắt usage credits.
3. Zalo: tạo bot riêng, nhắn cho bot một tin, dán bot token vào Actions Secrets.
4. Google Cloud: project mới, bật Drive API, scope `drive.file`, client Desktop, publish app.
   Làm theo [SETUP.md](SETUP.md). Client Web tạo ở phase 3.
