App({
  onLaunch() {
    // 获取系统信息
    const systemInfo = wx.getSystemInfoSync();
    this.globalData.systemInfo = systemInfo;
    this.globalData.statusBarHeight = systemInfo.statusBarHeight;
    this.globalData.windowWidth = systemInfo.windowWidth;
    this.globalData.windowHeight = systemInfo.windowHeight;
    // 设计稿 390px → rpx 比例
    this.globalData.rpxRatio = 750 / 390;
  },
  globalData: {
    systemInfo: null,
    statusBarHeight: 0,
    windowWidth: 0,
    windowHeight: 0,
    rpxRatio: 750 / 390
  }
});
