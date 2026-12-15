const multer = require('multer');
const mongoose = require('mongoose');
const { MEDIA_BUCKET } = require('../configs/queue.config');

const getBucket = () => new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: MEDIA_BUCKET });

// Multer storage ghi ảnh thẳng vào GridFS ngay khi trình duyệt đang gửi lên, không lưu file tạm trên ổ đĩa web.
// Controller lấy req.file.id / req.files[field][i].id rồi đưa vào sendToQueue cho media_worker xử lý.
const gridFSStorage = {
  _handleFile(req, file, cb) {
    const upload = getBucket().openUploadStream(file.originalname, { contentType: file.mimetype });
    file.stream
      .pipe(upload)
      .on('error', cb)
      .on('finish', () => cb(null, { id: upload.id }));
  },
  _removeFile(req, file, cb) {
    getBucket().delete(file.id).then(() => cb(null), cb);
  },
};

module.exports.uploadGridFS = multer({ storage: gridFSStorage });
