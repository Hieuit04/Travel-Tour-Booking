#!/bin/sh
# Cron gọi: scheduled_jobs/run.sh scrape | blog
# Kéo code mới nhất, build lại image (có cache nên nhanh), chạy job trong Docker, ghi log vào scheduled_jobs/logs/<job>.log
# Cả thân script nằm trong { } để sh đọc hết trước khi chạy: git pull có thể sửa chính file này.
{
cd "$(dirname "$0")/.." || exit 1
case "$1" in
  scrape) cmd="python price_scraper/scrape_prices.py" ;;
  blog) cmd="python blog_automation/generate_blog.py" ;;
  *) echo "usage: $0 scrape|blog"; exit 1 ;;
esac
mkdir -p scheduled_jobs/logs
log="scheduled_jobs/logs/$1.log"
echo "== $(date '+%F %T') $1" >> "$log"
git pull -q --ff-only >> "$log" 2>&1 || echo "git pull lỗi, chạy code cũ" >> "$log"
docker build -q -t travel-jobs -f scheduled_jobs/Dockerfile . >> "$log" 2>&1 || { echo "== build lỗi" >> "$log"; exit 1; }
timeout 2h docker run --rm --name "travel-$1" --shm-size=1g --env-file scheduled_jobs/jobs.env -v "$PWD:/app" travel-jobs $cmd >> "$log" 2>&1
echo "== exit $?" >> "$log"
exit
}
