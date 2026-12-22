var jwt = require('jsonwebtoken');
const AccountAdmin = require('../../models/accounts-admin.model');
const Role = require('../../models/role.model');
const Notification = require('../../models/notification.model');
const { formatNotification } = require('../../helpers/notification.helper');
const systemConfig = require('../../configs/variable.config');

module.exports.verifyToken = async (req, res, next) => {
  try {
    const token = req.cookies.token;
    if (!token) {
      res.redirect(`/${systemConfig.pathAdmin}/account/login`);
      return;
    }
    var decoded = jwt.verify(token, process.env.JWT_SECRET);
    const { id, email } = decoded;
    const existAccount = await AccountAdmin.findOne({
      _id: id,
      email: email,
      status: "active",
    });
    if (!existAccount) {
      res.clearCookie('token');
      res.redirect(`/${systemConfig.pathAdmin}/account/login`);
      return;
    }
    res.locals.account = existAccount;

    const [role, recentNotifications, unreadNotifyCount] = await Promise.all([
      Role.findOne({ _id: existAccount.role }),
      Notification.find({ deleted: false }).sort({ createdAt: -1 }).limit(15),
      Notification.countDocuments({ isRead: false, deleted: false }),
    ]);
    res.locals.role = role;
    res.locals.pers = role ? role.rolePermissions : [];
    res.locals.notifications = recentNotifications.map(formatNotification);
    res.locals.unreadNotifyCount = unreadNotifyCount;
    next();
  } catch (error) {
    console.log(error);
    res.clearCookie('token');
    res.redirect(`/${systemConfig.pathAdmin}/account/login`);
  }
}