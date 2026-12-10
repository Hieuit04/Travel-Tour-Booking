const SettingWebsiteInfo = require("../../models/setting-website-info.model")

module.exports.websiteInfo = async (req, res, next) => {
  try {
    const settingWebsiteInfo = await SettingWebsiteInfo.findOne();
    res.locals.settingWebsiteInfo = settingWebsiteInfo;
  } catch (error) {
    console.log(error);
    res.locals.settingWebsiteInfo = null;
  }
  next();
}