//app.js
App({
  onLaunch: function() {
    // 小程序初始化时执行
    console.log('小程序启动');
  },
  globalData: {
    // 全局数据，用于页面间数据传递
    analysisResult: null,
    userInfo: null
  }
})