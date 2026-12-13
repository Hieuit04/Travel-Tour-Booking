# Job hằng ngày (cron + Docker)

Cào giá đối thủ lúc 02:00 và viết blog bằng Goose AI lúc 06:00, chạy trên một máy Linux luôn bật có Docker.

Cài đặt:
1. `git clone` repo lên máy chủ.
2. `cp scheduled_jobs/jobs.env.example scheduled_jobs/jobs.env` rồi điền giá trị thật.
3. Thêm 2 dòng trong `crontab.txt` vào `crontab -e` (sửa đường dẫn).

Mỗi lần chạy, `run.sh` tự `git pull`, build lại image nếu `requirements.txt` đổi, rồi chạy job. Log ở `scheduled_jobs/logs/`.
Chạy thử ngay: `scheduled_jobs/run.sh scrape` rồi `tail scheduled_jobs/logs/scrape.log`.
