// Media worker: service chạy riêng, không phụ thuộc web server.
// Lấy job từ hàng đợi trên MongoDB (collection `queue_jobs`), đọc ảnh từ GridFS, tải lên Cloudinary rồi cập nhật document.
// Chỉ cần biến môi trường: DATABASE, CLOUDINARY_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET (tuỳ chọn MEDIA_QUEUE).
const dns = require('node:dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);

require('dotenv').config();
const { MongoClient, GridFSBucket, ObjectId } = require('mongodb');
const cloudinary = require('cloudinary').v2;

// Phải khớp với configs/queue.config.js bên web
const JOBS_COLLECTION = 'queue_jobs';
const MEDIA_BUCKET = 'media_uploads';
const QUEUE = process.env.MEDIA_QUEUE || (
  process.env.NODE_ENV === 'production' ? 'media_upload_queue' : 'media_upload_queue_dev'
);

// shortcut: hỏi DB mỗi 2 giây thay vì change stream (change stream cần replica set), đổi khi cần job chạy ngay tức thì
const POLL_MS = 2000;
// Job "processing" quá hạn này (worker chết giữa chừng) sẽ được worker khác nhận lại, tối đa MAX_ATTEMPTS lần
const LOCK_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 3;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const uploadFromGridFS = (bucket, fileId, folder) => new Promise((resolve, reject) => {
  const upload = cloudinary.uploader.upload_stream({ folder }, (err, res) => (err ? reject(err) : resolve(res.secure_url)));
  bucket.openDownloadStream(fileId).on('error', reject).pipe(upload);
});

// Nhận 1 job một cách nguyên tử: chạy nhiều worker cùng lúc cũng không xử lý trùng
const claimJob = (jobs) => jobs.findOneAndUpdate(
  {
    queue: QUEUE,
    attempts: { $lt: MAX_ATTEMPTS },
    $or: [{ status: 'pending' }, { status: 'processing', lockedUntil: { $lt: new Date() } }],
  },
  { $set: { status: 'processing', lockedUntil: new Date(Date.now() + LOCK_MS) }, $inc: { attempts: 1 } },
  { sort: { createdAt: 1 }, returnDocument: 'after' }
);

const processJob = async (db, bucket, jobs, job) => {
  const target = db.collection(job.collection);
  const _id = new ObjectId(job.id);
  console.log(`\n[Media Worker] Đang xử lý tải ảnh cho [${job.model}] ID: ${job.id}`);

  try {
    const updateData = {};
    for (const item of job.files) {
      if (item.fileIds.length === 0) continue;
      console.log(`Đang tải ${item.fileIds.length} ảnh cho trường [${item.field}] vào thư mục [${item.folder}]...`);
      const urls = await Promise.all(item.fileIds.map((fileId) => uploadFromGridFS(bucket, fileId, item.folder)));
      updateData[item.field] = item.isArray ? urls : urls[0];
    }
    if (job.files.length > 0 && Object.keys(updateData).length === 0) {
      throw new Error('Job không có file ảnh nào để tải!');
    }
    if (job.statusSuccess) {
      updateData.status = job.statusSuccess;
    }
    updateData.updatedAt = new Date();

    await target.updateOne({ _id }, { $set: updateData });
    await jobs.deleteOne({ _id: job._id });
    console.log(`[Media Worker] Cập nhật thành công cho [${job.model}] ID: ${job.id}`);
  } catch (error) {
    console.error(`[Media Worker] Lỗi xử lý cho [${job.model}] ID: ${job.id}:`, error.message);
    if (job.statusFail) {
      await target.updateOne({ _id }, { $set: { status: job.statusFail, updatedAt: new Date() } })
        .catch((e) => console.error('Không thể cập nhật trạng thái lỗi:', e.message));
    }
    // Giữ job lỗi trong queue_jobs (status 'failed') để xem lại nguyên nhân
    await jobs.updateOne({ _id: job._id }, { $set: { status: 'failed', error: error.message, failedAt: new Date() } });
  }

  // Thành công hay lỗi đều xóa ảnh tạm trong GridFS để không đầy DB
  await Promise.all(job.files.flatMap((item) => item.fileIds).map((fileId) => bucket.delete(fileId).catch(() => {})));
};

// Ảnh đã vào GridFS nhưng không có job nào (vd. controller lỗi sau khi upload) sẽ bị xóa sau ORPHAN_MS để không đầy DB
const ORPHAN_MS = 60 * 60 * 1000;
const sweepOrphans = async (db, bucket, jobs) => {
  const inUse = await jobs.distinct('files.fileIds', { status: { $in: ['pending', 'processing'] } });
  const orphans = await db.collection(`${MEDIA_BUCKET}.files`)
    .find({ uploadDate: { $lt: new Date(Date.now() - ORPHAN_MS) }, _id: { $nin: inUse } }, { projection: { _id: 1 } })
    .toArray();
  await Promise.all(orphans.map((f) => bucket.delete(f._id).catch(() => {})));
  if (orphans.length) console.log(`[Media Worker] Đã xóa ${orphans.length} ảnh mồ côi trong GridFS`);
};

const main = async () => {
  const client = await MongoClient.connect(process.env.DATABASE);
  const db = client.db();
  const bucket = new GridFSBucket(db, { bucketName: MEDIA_BUCKET });
  const jobs = db.collection(JOBS_COLLECTION);
  await jobs.createIndex({ queue: 1, status: 1, createdAt: 1 });
  console.log(`[Media Worker] Đang lắng nghe hàng đợi [${QUEUE}]...`);

  let stopping = false;
  const stop = () => { stopping = true; };
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);

  let lastSweep = 0;
  while (!stopping) {
    let job = null;
    try {
      if (Date.now() - lastSweep > ORPHAN_MS) {
        lastSweep = Date.now();
        await sweepOrphans(db, bucket, jobs);
      }
      job = await claimJob(jobs);
    } catch (error) {
      console.error('[Media Worker] Lỗi đọc hàng đợi:', error.message);
    }
    if (job) {
      await processJob(db, bucket, jobs, job);
    } else {
      await sleep(POLL_MS);
    }
  }
  await client.close();
};

main().catch((error) => {
  console.error('[Media Worker] Khởi động thất bại:', error.message);
  process.exit(1);
});
