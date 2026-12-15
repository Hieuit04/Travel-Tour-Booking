const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

// Hàng đợi tự viết trên MongoDB thay cho RabbitMQ: mỗi job là 1 document trong collection `queue_jobs`.
// Ảnh tạm được chép vào GridFS nên media_worker (service riêng, máy khác cũng được) vẫn đọc được, không cần chung ổ đĩa với web.
const JOBS_COLLECTION = 'queue_jobs';
const MEDIA_BUCKET = 'media_uploads';

// Tách tên queue cho Development (local) và Production, tránh worker local và worker production nhận job của nhau khi dùng chung DB
const MEDIA_QUEUE = process.env.MEDIA_QUEUE || (
  process.env.NODE_ENV === 'production' ? 'media_upload_queue' : 'media_upload_queue_dev'
);

const resolveQueueName = (name) => {
  if (name === 'media_upload_queue') {
    return MEDIA_QUEUE;
  }
  return name;
};

const saveToGridFS = (bucket, filePath) => new Promise((resolve, reject) => {
  const upload = bucket.openUploadStream(path.basename(filePath));
  fs.createReadStream(filePath)
    .on('error', reject)
    .pipe(upload)
    .on('error', reject)
    .on('finish', () => resolve(upload.id));
});

const safeDeleteFile = (filePath) => {
  try {
    fs.unlinkSync(filePath);
  } catch (err) {
    console.error(`[Queue] Không thể xóa file tạm ${filePath}:`, err.message);
  }
};

// data: { model, id, files: [{ field, folder, path } | { field, folder, isArray: true, paths }], statusSuccess?, statusFail? }
const sendToQueue = async (queueName, data) => {
  const db = mongoose.connection.db;
  const bucket = new mongoose.mongo.GridFSBucket(db, { bucketName: MEDIA_BUCKET });
  const savedIds = [];
  const tempPaths = [];

  try {
    const files = [];
    for (const item of data.files || []) {
      const paths = (item.isArray ? item.paths || [] : [item.path]).filter((p) => p && fs.existsSync(p));
      const fileIds = [];
      for (const p of paths) {
        const fileId = await saveToGridFS(bucket, p);
        fileIds.push(fileId);
        savedIds.push(fileId);
        tempPaths.push(p);
      }
      files.push({ field: item.field, folder: item.folder || 'general', isArray: !!item.isArray, fileIds });
    }

    const actualQueue = resolveQueueName(queueName);
    await db.collection(JOBS_COLLECTION).insertOne({
      queue: actualQueue,
      status: 'pending',
      attempts: 0,
      model: data.model,
      collection: mongoose.model(data.model).collection.name,
      id: String(data.id),
      files,
      statusSuccess: data.statusSuccess || null,
      statusFail: data.statusFail || null,
      createdAt: new Date(),
    });
    console.log(`[Queue] Đã thêm job vào queue: ${actualQueue}`);
  } catch (error) {
    console.error('[Queue] Thêm job thất bại:', error.message);
    await Promise.all(savedIds.map((id) => bucket.delete(id).catch(() => {})));
    throw error;
  }

  // Ảnh đã nằm trong GridFS, xóa file tạm trên ổ đĩa của web
  tempPaths.forEach(safeDeleteFile);
  return true;
};

module.exports = {
  sendToQueue,
  MEDIA_QUEUE,
};
