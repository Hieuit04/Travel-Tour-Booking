const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const AccountAdmin = require('../models/accounts-admin.model');

let ioInstance = null;

const parseCookies = (cookieHeader = '') => {
  return cookieHeader.split(';').reduce((acc, part) => {
    const idx = part.indexOf('=');
    if (idx === -1) return acc;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    acc[key] = val;
    return acc;
  }, {});
};

const initSocket = (httpServer) => {
  ioInstance = new Server(httpServer);

  ioInstance.on('connection', async (socket) => {
    try {
      const cookies = parseCookies(socket.handshake.headers.cookie || '');
      const token = cookies.token;
      if (!token) return;

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const { id, email } = decoded;
      const existAccount = await AccountAdmin.findOne({
        _id: id,
        email: email,
        status: 'active',
      });
      if (!existAccount) return;

      socket.data.adminId = String(existAccount._id);
      socket.join('admin');
    } catch (error) {
      // Bỏ qua kết nối không phải admin hợp lệ
    }
  });

  return ioInstance;
};

const getIO = () => ioInstance;

module.exports = {
  initSocket,
  getIO,
};
