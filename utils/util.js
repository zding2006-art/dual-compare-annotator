/**
 * 工具函数
 */

/**
 * 像素值转 rpx
 * 设计稿 390px = 750rpx
 */
function pxToRpx(px) {
  return Math.round(px * (750 / 390));
}

/**
 * rpx 转 px（以当前设备为准）
 */
function rpxToPx(rpx) {
  const systemInfo = wx.getSystemInfoSync();
  return (rpx / 750) * systemInfo.windowWidth;
}

module.exports = {
  pxToRpx,
  rpxToPx
};
