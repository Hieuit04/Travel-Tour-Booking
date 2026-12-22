const Notification = require('../../models/notification.model');
const { formatNotification } = require('../../helpers/notification.helper');
const { getIO } = require('../../configs/socket.config');

// [GET] /admin/notifications
module.exports.listJson = async (req, res) => {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 15, 1), 50);
    const [list, unreadCount] = await Promise.all([
      Notification.find({ deleted: false }).sort({ createdAt: -1 }).limit(limit),
      Notification.countDocuments({ isRead: false, deleted: false }),
    ]);

    res.json({
      code: 'success',
      notifications: list.map(formatNotification),
      unreadCount,
    });
  } catch (error) {
    console.error(error);
    res.json({
      code: 'error',
      message: 'Không thể tải danh sách thông báo',
    });
  }
};

// [PATCH] /admin/notifications/read/:id
module.exports.readPatch = async (req, res) => {
  try {
    const { id } = req.params;
    await Notification.updateOne(
      { _id: id, deleted: false },
      { isRead: true }
    );

    const unreadCount = await Notification.countDocuments({
      isRead: false,
      deleted: false,
    });

    const io = getIO();
    if (io) {
      io.to('admin').emit('admin:notification-read', {
        id,
        unreadCount,
      });
    }

    res.json({
      code: 'success',
      unreadCount,
    });
  } catch (error) {
    console.error(error);
    res.json({
      code: 'error',
      message: 'Cập nhật trạng thái thông báo thất bại',
    });
  }
};

// [PATCH] /admin/notifications/read-all
module.exports.readAllPatch = async (req, res) => {
  try {
    await Notification.updateMany(
      { isRead: false, deleted: false },
      { isRead: true }
    );

    const io = getIO();
    if (io) {
      io.to('admin').emit('admin:notification-read-all', {
        unreadCount: 0,
      });
    }

    res.json({
      code: 'success',
      unreadCount: 0,
    });
  } catch (error) {
    console.error(error);
    res.json({
      code: 'error',
      message: 'Đánh dấu tất cả đã đọc thất bại',
    });
  }
};

// [PATCH] /admin/notifications/delete/:id
module.exports.deletePatch = async (req, res) => {
  try {
    const { id } = req.params;
    await Notification.updateOne(
      { _id: id, deleted: false },
      { deleted: true }
    );

    const unreadCount = await Notification.countDocuments({
      isRead: false,
      deleted: false,
    });

    const io = getIO();
    if (io) {
      io.to('admin').emit('admin:notification-deleted', {
        id,
        unreadCount,
      });
    }

    res.json({
      code: 'success',
      unreadCount,
    });
  } catch (error) {
    console.error(error);
    res.json({
      code: 'error',
      message: 'Xóa thông báo thất bại',
    });
  }
};

// [PATCH] /admin/notifications/delete-all
module.exports.deleteAllPatch = async (req, res) => {
  try {
    await Notification.updateMany(
      { deleted: false },
      { deleted: true }
    );

    const io = getIO();
    if (io) {
      io.to('admin').emit('admin:notification-deleted-all', {
        unreadCount: 0,
      });
    }

    res.json({
      code: 'success',
      unreadCount: 0,
    });
  } catch (error) {
    console.error(error);
    res.json({
      code: 'error',
      message: 'Xóa tất cả thông báo thất bại',
    });
  }
};
