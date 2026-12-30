# GitHub and Cloudflare Pages upgrade

1. Extract the ZIP. Keep a copy of your current revision and review any local customizations.
2. In the dedicated HT TrendLab repository, create a branch. Upload the entire dist folder plus README.md, DEPLOY.md and test.cjs to the root. Check that dist/index.html exists and that dist/dist does not. Do not upload a ZIP or any customer files.
3. Serve dist as a static site. For Cloudflare Pages, use framework None, build command exit 0, output directory dist and root blank. No database, Supabase credentials or environment variables are needed.
4. Test the preview with synthetic data. Verify V1.5 in the footer, open Explore demo and check 60 measurements across three instruments. Use the language switch and export reports. Merge the branch into main to publish on an existing auto-deploy project. Roll back by reverting the merge.
5. Production and preview links may be public. Configure access controls independently before sharing. The private ChatGPT sign-in is specific to the ChatGPT deployment.

## Hướng dẫn nhanh

Giải nén, tạo nhánh mới trong kho GitHub riêng của HT TrendLab và tải thư mục dist cùng các tệp ở thư mục gốc lên. Giữ đường dẫn dist/index.html. Dùng Cloudflare Pages với lệnh exit 0 và thư mục đầu ra dist. Không cần Supabase. Kiểm tra phiên bản, 60 kết quả mẫu, chuyển ngôn ngữ và xuất báo cáo trước khi hợp nhất vào main. Thiết lập quyền truy cập cho cả bản xem trước và bản chính thức nếu cần giới hạn người dùng.
