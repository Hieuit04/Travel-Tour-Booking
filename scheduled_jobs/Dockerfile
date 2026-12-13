# Môi trường chạy job hằng ngày (cào giá, blog): Python 3.12 + Chromium cho Selenium.
# Build từ thư mục gốc repo: docker build -t travel-jobs -f scheduled_jobs/Dockerfile .
FROM python:3.12-slim
RUN apt-get update && apt-get install -y --no-install-recommends chromium chromium-driver && rm -rf /var/lib/apt/lists/*
COPY blog_automation/requirements.txt /tmp/blog.txt
COPY price_scraper/requirements.txt /tmp/scraper.txt
RUN pip install --no-cache-dir -r /tmp/blog.txt -r /tmp/scraper.txt
ENV PYTHONUNBUFFERED=1 TZ=Asia/Ho_Chi_Minh
WORKDIR /app
