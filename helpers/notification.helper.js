const moment = require('moment');
const Notification = require('../models/notification.model');
const { getIO } = require('../configs/socket.config');

const formatNotification = (doc) => {
  const obj = doc.toObject ? doc.toObject() : doc;
  return {
    id: String(obj._id),
    title: obj.title,
    message: obj.message,
    type: obj.type || 'system',
    link: obj.link || '',
    isRead: Boolean(obj.isRead),
    createdAt: obj.createdAt,
    timeFormatted: moment(obj.createdAt).format('HH:mm DD/MM/YYYY'),
  };
};

const createAdminNotification = async ({ title, message, type = 'system', link = '' }) => {
  try {
    const newNotification = new Notification({
      title,
      message,
      type,
      link,
      isRead: false,
    });
    await newNotification.save();

    const unreadCount = await Notification.countDocuments({
      isRead: false,
      deleted: false,
    });

    const formatted = formatNotification(newNotification);
    const io = getIO();
    if (io) {
      io.to('admin').emit('admin:new-notification', {
        notification: formatted,
        unreadCount,
      });
    }

    return formatted;
  } catch (error) {
    console.error('[Notification Error]:', error);
    return null;
  }
};

module.exports = {
  createAdminNotification,
  formatNotification,
};
