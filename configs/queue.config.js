const mongoose = require('mongoose');

// Hàng đợi tự viết trên MongoDB thay cho RabbitMQ: mỗi job là 1 document trong collection `queue_jobs`.
// Ảnh đã được helpers/upload-gridfs.helper.js ghi thẳng vào GridFS nên media_worker (service riêng, máy khác cũng được) đọc được, web không lưu file nào.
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

// data: { model, id, files: [{ field, folder, fileId } | { field, folder, isArray: true, fileIds }], statusSuccess?, statusFail? }
const sendToQueue = async (queueName, data) => {
  try {
    const files = (data.files || []).map((item) => ({
      field: item.field,
      folder: item.folder || 'general',
      isArray: !!item.isArray,
      fileIds: (item.isArray ? item.fileIds || [] : [item.fileId]).filter(Boolean),
    }));

    const actualQueue = resolveQueueName(queueName);
    await mongoose.connection.db.collection(JOBS_COLLECTION).insertOne({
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
    return true;
  } catch (error) {
    console.error('[Queue] Thêm job thất bại:', error.message);
    throw error;
  }
};

module.exports = {
  sendToQueue,
  MEDIA_QUEUE,
  MEDIA_BUCKET,
};
