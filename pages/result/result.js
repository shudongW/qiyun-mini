// pages/result/result.js

Page({
  data: {
    analysisResult: null,
    peakYearInfo: null, // 人生巅峰年份信息
    chartDataReady: false, // K线图数据是否准备就绪
    // 各维度评分
    summaryScore: 0,
    cryptoScore: 0,
    personalityScore: 0,
    industryScore: 0,
    fengShuiScore: 0,
    wealthScore: 0,
    marriageScore: 0,
    healthScore: 0,
    familyScore: 0,
    // 命理总评内容
    summaryContent: ''
  },

  onLoad: function() {
    // 从全局数据中获取分析结果
    const app = getApp();
    const analysisResult = app.globalData.analysisResult;

    if (analysisResult) {
      // 设置分析结果到页面数据
      this.setData({
        analysisResult
      });
      
      // 获取analysis对象
      const analysis = analysisResult.analysis || {};
      
      // 更新各维度评分和内容
      this.setData({
        summaryScore: analysis.summaryScore || 0,
        cryptoScore: analysis.cryptoScore || 0,
        personalityScore: analysis.personalityScore || 0,
        industryScore: analysis.industryScore || 0,
        fengShuiScore: analysis.fengShuiScore || 0,
        wealthScore: analysis.wealthScore || 0,
        marriageScore: analysis.marriageScore || 0,
        healthScore: analysis.healthScore || 0,
        familyScore: analysis.familyScore || 0,
        summaryContent: analysis.summary || ''
      });
      
      // 计算人生巅峰年份
      this.calculatePeakYear();
      
      // 准备K线图数据（使用真实数据）
      this.prepareChartData();
    } else {
      // 如果没有分析结果，返回首页
      wx.showToast({
        title: '请先生成分析报告',
        icon: 'none',
        duration: 2000,
        success: () => {
          setTimeout(() => {
            wx.navigateBack({
              delta: 1
            });
          }, 2000);
        }
      });
    }
  },

  // 计算人生巅峰年份
  calculatePeakYear() {
    // 从真实数据中计算人生巅峰年份
    const analysisResult = this.data.analysisResult;
    const analysis = analysisResult.analysis || {};
    const chartPoints = analysis.chartPoints || [];
    let peakYearInfo = null;
    let maxScore = -Infinity;
    
    chartPoints.forEach(point => {
      if (point && point.score > maxScore) {
        maxScore = point.score;
        peakYearInfo = {
          year: point.year,
          ganZhi: point.ganZhi,
          age: point.age,
          score: point.score
        };
      }
    });
    
    // 如果没有找到，使用第一个数据点作为默认
    if (!peakYearInfo && chartPoints.length > 0) {
      const firstPoint = chartPoints[0];
      peakYearInfo = {
        year: firstPoint.year,
        ganZhi: firstPoint.ganZhi,
        age: firstPoint.age,
        score: firstPoint.score
      };
    }
    
    this.setData({
      peakYearInfo: peakYearInfo || {
        year: 0,
        ganZhi: '',
        age: 0,
        score: 0
      }
    });
  },

  // 准备K线图数据
  prepareChartData() {
    // 直接使用真实数据，无需延迟
    this.setData({
      chartDataReady: true
    });
    // 绘制K线图
    this.drawKline();
  },
  
  // 获取Canvas上下文并绘制K线
  drawKline() {
    const query = wx.createSelectorQuery()
    query.select('#klineCanvas')
      .fields({ node: true, size: true })
      .exec((res) => {
        const canvas = res[0].node
        const ctx = canvas.getContext('2d')
        
        // 设置Canvas尺寸
        const dpr = wx.getWindowInfo().pixelRatio || 1
        canvas.width = res[0].width * dpr
        canvas.height = res[0].height * dpr
        ctx.scale(dpr, dpr)
        
        // 使用真实的K线数据
        const analysisResult = this.data.analysisResult;
        const analysis = analysisResult.analysis || {};
        const fullKlineData = analysis.chartPoints || [];
        
        // 只显示人生巅峰部分的K线图（约20年数据）
        let klineData = fullKlineData;
        if (this.data.peakYearInfo) {
          const peakYearIndex = Math.floor(this.data.peakYearInfo.age);
          const startIndex = Math.max(0, peakYearIndex - 10);
          const endIndex = Math.min(fullKlineData.length - 1, peakYearIndex + 10);
          klineData = fullKlineData.slice(startIndex, endIndex + 1);
        }
        
        // 绘制网格
        this.drawGrid(ctx, res[0].width, res[0].height)
        
        // 绘制坐标轴
        this.drawAxis(ctx, res[0].width, res[0].height, klineData)
        
        // 绘制K线
        this.drawKlines(ctx, res[0].width, res[0].height, klineData)
      })
  },
  
  // 绘制网格
  drawGrid(ctx, width, height) {
    const padding = 40
    ctx.strokeStyle = '#e8e8e8'
    ctx.lineWidth = 0.5
    
    // 绘制垂直网格线
    for (let i = padding; i < width - padding; i += (width - padding * 2) / 10) {
      ctx.beginPath()
      ctx.moveTo(i, padding)
      ctx.lineTo(i, height - padding)
      ctx.stroke()
    }
    
    // 绘制水平网格线
    for (let i = padding; i < height - padding; i += (height - padding * 2) / 5) {
      ctx.beginPath()
      ctx.moveTo(padding, i)
      ctx.lineTo(width - padding, i)
      ctx.stroke()
    }
  },
  
  // 绘制坐标轴
  drawAxis(ctx, width, height, data) {
    const padding = 40
    ctx.strokeStyle = '#666'
    ctx.lineWidth = 1
    
    // 绘制坐标轴
    ctx.beginPath()
    ctx.moveTo(padding, padding)
    ctx.lineTo(padding, height - padding)
    ctx.lineTo(width - padding, height - padding)
    ctx.stroke()
    
    // 计算最高价和最低价
    const prices = data.map(d => [d.high, d.low]).flat()
    const maxPrice = Math.max(...prices, 100)
    const minPrice = Math.min(...prices, 0)
    
    // 绘制价格刻度（Y轴）
    ctx.font = '12px sans-serif'
    ctx.fillStyle = '#666'
    ctx.textAlign = 'right'
    ctx.textBaseline = 'middle'
    
    for (let i = 0; i <= 5; i++) {
      const y = padding + (height - padding * 2) / 5 * i
      const price = Math.round(maxPrice - (maxPrice - minPrice) / 5 * i)
      ctx.fillText(price.toString(), padding - 10, y)
    }
    
    // 绘制年龄标记（X轴）
    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'
    
    // 只显示5个年龄标记，避免拥挤
    const ageStep = Math.ceil(data.length / 5)
    for (let i = 0; i <= 5; i++) {
      // 计算对应数据点的索引
      const ageIndex = Math.min(i * ageStep, data.length - 1)
      // 使用与K线柱体相同的X坐标计算方式，确保对应
      const x = padding + ageIndex * (width - padding * 2) / data.length + (width - padding * 2) / data.length / 2
      const age = data[ageIndex]?.age || 0
      ctx.fillText(age.toString(), x, height - padding + 5)
    }
  },
  
  // 绘制K线（横向排列，垂直柱体，无上下引线）
  drawKlines(ctx, width, height, data) {
    const padding = 40
    
    // 计算K线宽度（水平方向的间距）
    const klineWidth = (width - padding * 2) / data.length * 0.8;
    
    // 计算最高价和最低价
    const prices = data.map(d => [d.high, d.low]).flat();
    const maxPrice = Math.max(...prices, 100);
    const minPrice = Math.min(...prices, 0);
    const priceRange = maxPrice - minPrice;
    
    // 找出所有最高价的K线
    let maxHighPrice = -Infinity;
    const peakIndices = [];
    
    // 第一次遍历，找出最高价格
    for (let i = 0; i < data.length; i++) {
      const kline = data[i];
      if (kline.high > maxHighPrice) {
        maxHighPrice = kline.high;
      }
    }
    
    // 第二次遍历，收集所有最高价K线的索引
    for (let i = 0; i < data.length; i++) {
      const kline = data[i];
      if (kline.high === maxHighPrice) {
        peakIndices.push(i);
      }
    }
    
    // 绘制每条K线（横向排列，垂直柱体）
    for (let i = 0; i < data.length; i++) {
      const kline = data[i];
      
      // 计算X坐标（时间从左到右，确保柱体居中）
      const x = padding + i * (width - padding * 2) / data.length + (width - padding * 2) / data.length / 2;
      
      // 计算Y坐标（价格从高到低）
      const yHigh = padding + ((maxPrice - kline.high) / priceRange) * (height - padding * 2);
      const yLow = padding + ((maxPrice - kline.low) / priceRange) * (height - padding * 2);
      
      // 计算柱体的起始和结束位置（垂直方向）
      const startY = Math.min(yHigh, yLow);
      const endY = Math.max(yHigh, yLow);
      
      // 设置K线颜色（红涨绿跌）
      const isGreen = kline.close > kline.open;
      ctx.fillStyle = isGreen ? '#52c41a' : '#ff4d4f'; // 红涨绿跌
      ctx.strokeStyle = isGreen ? '#389e0d' : '#cf1322'; // 深色边框
      ctx.lineWidth = 0.5;
      
      // 绘制K线实体柱（垂直方向的圆角矩形）
      const radius = 2; // 圆角半径
      
      ctx.beginPath();
      ctx.moveTo(x - klineWidth / 2 + radius, startY);
      ctx.lineTo(x + klineWidth / 2 - radius, startY);
      ctx.arcTo(x + klineWidth / 2, startY, x + klineWidth / 2, startY + radius, radius);
      ctx.lineTo(x + klineWidth / 2, endY - radius);
      ctx.arcTo(x + klineWidth / 2, endY, x + klineWidth / 2 - radius, endY, radius);
      ctx.lineTo(x - klineWidth / 2 + radius, endY);
      ctx.arcTo(x - klineWidth / 2, endY, x - klineWidth / 2, endY - radius, radius);
      ctx.lineTo(x - klineWidth / 2, startY + radius);
      ctx.arcTo(x - klineWidth / 2, startY, x - klineWidth / 2 + radius, startY, radius);
      ctx.closePath();
      
      ctx.fill();
      ctx.stroke();
      
      // 绘制所有最高价K线的五角星标记
      if (peakIndices.includes(i)) {
        ctx.fillStyle = '#ffd700'; // 金色星星
        ctx.strokeStyle = '#fee140'; // 黄色边框
        ctx.lineWidth = 0.5;
        
        // 计算五角星位置（在K线柱体顶部）
        const starX = x;
        const starY = yHigh - 10; // 在柱体顶部上方10px处
        const starSize = 8;
        
        // 绘制五角星
        ctx.beginPath();
        for (let j = 0; j < 5 * 2; j++) {
          const radius = j % 2 === 0 ? starSize : starSize * 0.5;
          const angle = (j * Math.PI) / 5 - Math.PI / 2;
          const px = starX + Math.cos(angle) * radius;
          const py = starY + Math.sin(angle) * radius;
          if (j === 0) {
            ctx.moveTo(px, py);
          } else {
            ctx.lineTo(px, py);
          }
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
  },
  
  // 触摸事件处理
  onCanvasTouchStart(e) {
    // 实现触摸开始逻辑
  },
  
  onCanvasTouchMove(e) {
    // 实现触摸移动逻辑
  },
  
  onCanvasTouchEnd(e) {
    // 实现触摸结束逻辑
  },

  // 返回首页
  goBack: function() {
    wx.navigateBack({
      delta: 1
    });
  },

  // 页面分享
  onShareAppMessage: function() {
    const name = this.data.analysisResult?.name || '用户';
    return {
      title: '起运分析报告 - ' + name,
      path: '/pages/result/result',
      imageUrl: ''
    };
  },

  // 页面分享到朋友圈
  onShareTimeline: function() {
    const name = this.data.analysisResult?.name || '用户';
    return {
      title: '起运分析报告 - ' + name
    };
  },

  // 跳转到K线图页面
  navigateToKlinePage() {
    wx.navigateTo({
      url: '/pages/kline/kline'
    });
  },
  
  // 页面卸载时清理数据
  onUnload: function() {
    // 清空全局分析结果
    getApp().globalData.analysisResult = null;
  }
});