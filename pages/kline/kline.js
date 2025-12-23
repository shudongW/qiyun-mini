const app = getApp();

Page({
  data: {
    chartDataReady: false,
    selectedIndex: -1,
    showTooltip: false,
    tooltipInfo: null
  },

  onReady() {
    this.initChart();
  },

  initChart() {
    const res = app.globalData.analysisResult;
    if (!res || !res.analysis) return;

    const rawPoints = res.analysis.chartPoints;
    if (!rawPoints || !Array.isArray(rawPoints)) return;

    // 严格的数据处理，确保所有100个数据点都能正确处理
    const processedData = rawPoints.map(item => {
      if (!item || typeof item !== 'object') {
        return {
          age: 0,
          year: 0,
          daYun: '',
          ganZhi: '未知',
          open: 50,
          close: 50,
          high: 55,
          low: 45,
          score: 50,
          reason: ''
        };
      }
      
      return {
        age: parseInt(item.age) || 0,
        year: parseInt(item.year) || 0,
        daYun: item.daYun || '',
        ganZhi: item.ganZhi || '未知',
        open: parseFloat(item.open) || 50,
        close: parseFloat(item.close) || 50,
        high: parseFloat(item.high) || 55,
        low: parseFloat(item.low) || 45,
        score: parseFloat(item.score) || 50,
        reason: item.reason || ''
      };
    });

    // 确保数据按年龄排序
    processedData.sort((a, b) => a.age - b.age);

    // 保存处理后的数据
    this.processedData = processedData;
    
    this.setData({
      chartDataReady: true
    });

    // 绘制K线图
    this.drawKlineChart();
  },

  // 使用微信原生Canvas 2D API绘制K线图
  drawKlineChart() {
    const query = wx.createSelectorQuery();
    query.select('#klineCanvas')
      .fields({ node: true, size: true })
      .exec((res) => {
        const canvas = res[0].node;
        const ctx = canvas.getContext('2d');
        
        // 设置Canvas尺寸
        const dpr = wx.getWindowInfo().pixelRatio || 1;
        const width = res[0].width * dpr;
        const height = res[0].height * dpr;
        canvas.width = width;
        canvas.height = height;
        ctx.scale(dpr, dpr);
        
        // 保存canvas信息
        this.canvas = canvas;
        this.ctx = ctx;
        this.canvasWidth = width / dpr;
        this.canvasHeight = height / dpr;
        
        // 计算绘图区域
        // 增加顶部边距，为图例提供足够的空间
        this.padding = {
          top: 120,
          bottom: 40,
          left: 100,
          right: 30
        };
        
        this.chartWidth = this.canvasWidth - this.padding.left - this.padding.right;
        this.chartHeight = this.canvasHeight - this.padding.top - this.padding.bottom;
        
        // 绘制背景
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight);
        
        // 绘制网格线
        this.drawGrid(ctx);
        
        // 绘制坐标轴
        this.drawAxis(ctx);
        
        // 绘制K线
        this.drawKlines(ctx);
        
        // 绘制图例
        this.drawLegend(ctx);
        
        // 绘制最高运势点标记
        this.drawPeakMarkers(ctx);
        
        // 如果有选中的K线，绘制详情弹窗
        if (this.data.showTooltip && this.data.tooltipInfo) {
          this.drawTooltip(ctx, this.data.tooltipInfo);
        }
      });
  },

  // 添加触摸事件处理
  onCanvasTouchStart(e) {
    this.handleCanvasTouch(e);
  },

  onCanvasTouchMove(e) {
    this.handleCanvasTouch(e);
  },

  onCanvasTouchEnd(e) {
    // 触摸结束后保持当前选中状态
  },

  // 处理Canvas触摸事件
  handleCanvasTouch(e) {
    const touch = e.touches[0];
    const x = touch.x;
    const y = touch.y;
    
    // 检查触摸点是否在K线区域内
    if (x >= this.padding.left && x <= this.padding.left + this.chartWidth &&
        y >= this.padding.top && y <= this.padding.top + this.chartHeight) {
      
      // 计算触摸到的K线索引
      const klineHeight = this.chartHeight / this.processedData.length;
      const index = Math.floor((y - this.padding.top) / klineHeight);
      
      if (index >= 0 && index < this.processedData.length) {
        // 获取该K线的数据
        const klineInfo = this.processedData[index];
        
        // 计算K线的位置信息
        const klineY = this.padding.top + klineHeight * (index + 0.5);
        const klineX = this.padding.left + this.chartWidth / 2;
        
        // 更新选中状态和tooltip信息
        this.setData({
          selectedIndex: index,
          showTooltip: true,
          tooltipInfo: {
            ...klineInfo,
            x: klineX,
            y: klineY,
            index: index
          }
        });
        
        // 重新绘制图表，显示tooltip
        this.drawKlineChart();
      }
    } else {
      // 触摸点在K线区域外，隐藏tooltip
      this.setData({
        showTooltip: false,
        tooltipInfo: null
      });
      this.drawKlineChart();
    }
  },

  // 绘制网格线
  drawGrid(ctx) {
    ctx.strokeStyle = '#e0e0e0';
    ctx.lineWidth = 0.5;
    
    // 绘制垂直网格线（10条）
    for (let i = 0; i <= 10; i++) {
      const x = this.padding.left + (this.chartWidth / 10) * i;
      ctx.beginPath();
      ctx.moveTo(x, this.padding.top);
      ctx.lineTo(x, this.padding.top + this.chartHeight);
      ctx.stroke();
    }
    
    // 绘制水平网格线（按10年间隔）
    const yearInterval = Math.ceil(this.processedData.length / 10);
    for (let i = 0; i <= this.processedData.length; i += yearInterval) {
      const y = this.padding.top + (this.chartHeight / this.processedData.length) * i;
      ctx.beginPath();
      ctx.moveTo(this.padding.left, y);
      ctx.lineTo(this.padding.left + this.chartWidth, y);
      ctx.stroke();
    }
  },

  // 绘制坐标轴
  drawAxis(ctx) {
    ctx.strokeStyle = '#999';
    ctx.lineWidth = 1;
    
    // 绘制坐标轴边框（纵向排列）
    ctx.beginPath();
    ctx.moveTo(this.padding.left, this.padding.top);
    ctx.lineTo(this.padding.left, this.padding.top + this.chartHeight);
    ctx.lineTo(this.padding.left + this.chartWidth, this.padding.top + this.chartHeight);
    ctx.stroke();
    
    // 绘制Y轴刻度标签（纵向排列：年龄从上到下）
    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#666666';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    
    // 计算每个K线的高度
    const klineHeight = this.chartHeight / this.processedData.length;
    
    // 绘制年龄标签，每10年显示一次
    const labelInterval = Math.ceil(this.processedData.length / 10);
    this.processedData.forEach((item, index) => {
      if (index % labelInterval === 0) {
        const y = this.padding.top + klineHeight * (index + 0.5);
        ctx.fillText(`${item.age}岁·${item.ganZhi}`, this.padding.left - 10, y);
      }
    });
    
    // 绘制X轴刻度标签（纵向排列：价格从左到右，固定0-100范围）
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let i = 0; i <= 10; i++) {
      const x = this.padding.left + (this.chartWidth / 10) * i;
      const value = (100 / 10) * i; // 0到100范围，每10个单位一个刻度
      ctx.fillText(value.toFixed(0), x, this.padding.top + this.chartHeight + 5);
    }
  },

  // 绘制K线（纵向排列，只显示柱体，代表最高和最低的差）
  drawKlines(ctx) {
    // 计算合适的K线高度，保持良好的垂直间距
    const totalHeight = this.chartHeight;
    const klineCount = this.processedData.length;
    
    // 设置K线之间的间距为柱体高度的1倍，确保足够的间隙
    const totalSpacing = totalHeight / klineCount;
    const klineHeight = totalSpacing * 0.6; // 柱体高度占总间距的60%
    
    // 使用固定的0-100价格范围
    const minPrice = 0;
    const maxPrice = 100;
    const priceRange = maxPrice - minPrice;
    
    // 找出所有数据中的最高运势点（最高价）
    const allPrices = this.processedData.map(d => d.high);
    const maxHighPrice = Math.max(...allPrices);
    
    // 绘制每条K线（纵向排列，显示开盘和收盘的实体柱）
    this.processedData.forEach((item, index) => {
      // 计算Y坐标（年龄从上到下，确保柱体居中）
      const y = this.padding.top + totalSpacing * index + totalSpacing / 2;
      
      // 计算最高和最低价格在0-100范围内的位置（水平方向）
      const highX = this.padding.left + ((item.high - minPrice) / priceRange) * this.chartWidth;
      const lowX = this.padding.left + ((item.low - minPrice) / priceRange) * this.chartWidth;
      
      // 计算柱体的起始和结束位置（水平方向）
      const startX = Math.min(highX, lowX);
      const endX = Math.max(highX, lowX);
      
      // 设置K线颜色（红涨绿跌）
      const isGreen = item.close > item.open;
      ctx.fillStyle = isGreen ? '#52c41a' : '#ff4d4f'; // 红涨绿跌
      ctx.strokeStyle = isGreen ? '#389e0d' : '#cf1322'; // 深色边框
      ctx.lineWidth = 0.5;
      
      // 绘制K线实体柱（水平方向的圆角矩形）
      const radius = 1; // 圆角半径
      
      ctx.beginPath();
      ctx.moveTo(startX + radius, y - klineHeight / 2);
      ctx.lineTo(endX - radius, y - klineHeight / 2);
      ctx.arcTo(endX, y - klineHeight / 2, endX, y + klineHeight / 2 - radius, radius);
      ctx.lineTo(endX, y + klineHeight / 2 - radius);
      ctx.arcTo(endX, y + klineHeight / 2, endX - radius, y + klineHeight / 2, radius);
      ctx.lineTo(startX + radius, y + klineHeight / 2);
      ctx.arcTo(startX, y + klineHeight / 2, startX, y + klineHeight / 2 - radius, radius);
      ctx.lineTo(startX, y - klineHeight / 2 + radius);
      ctx.arcTo(startX, y - klineHeight / 2, startX + radius, y - klineHeight / 2, radius);
      ctx.closePath();
      
      ctx.fill();
      ctx.stroke();
      
      // 检查是否为最高运势点，添加★标记
      if (item.high === maxHighPrice) {
        ctx.font = 'bold 16px sans-serif';
        ctx.fillStyle = '#ffd700'; // 金色星星
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        
        // 在K线右侧绘制★标记
        const starX = endX + 10;
        ctx.fillText('★', starX, y);
      }
    });
  },

  // 绘制图例（清晰易读的样式）
  drawLegend(ctx) {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    
    // 调整图例尺寸，确保在小画布上也能清晰显示
    const rectSize = Math.min(16, this.canvasHeight * 0.04); // 最大16px，或canvas高度的4%
    const fontSize = Math.min(14, this.canvasHeight * 0.035); // 最大14px，或canvas高度的3.5%
    const lineSpacing = 30; // 图例之间的垂直间距
    const startY = 30; // 起始Y坐标
    
    // 绘制文字
    ctx.font = `bold ${fontSize}px sans-serif`;
    
    // 吉运上涨图例 - 第一行
    const legendY1 = startY;
    ctx.fillStyle = '#52c41a';
    ctx.strokeStyle = '#389e0d';
    ctx.lineWidth = 1;
    
    // 绘制矩形图例
    ctx.fillRect(30, legendY1 - rectSize / 2, rectSize, rectSize);
    ctx.strokeRect(30, legendY1 - rectSize / 2, rectSize, rectSize);
    
    ctx.fillStyle = '#333333';
    ctx.fillText('绿色K线代表运势上涨（吉）', 30 + rectSize + 10, legendY1);
    
    // 运势下跌图例 - 第二行
    const legendY2 = startY + lineSpacing;
    ctx.fillStyle = '#ff4d4f';
    ctx.strokeStyle = '#cf1322';
    ctx.fillRect(30, legendY2 - rectSize / 2, rectSize, rectSize);
    ctx.strokeRect(30, legendY2 - rectSize / 2, rectSize, rectSize);
    ctx.fillStyle = '#333333';
    ctx.fillText('红色K线代表运势下跌（凶）', 30 + rectSize + 10, legendY2);
    
    // 最高运势点图例 - 第三行
    const legendY3 = startY + lineSpacing * 2;
    ctx.fillStyle = '#ffd700';
    ctx.strokeStyle = '#fee140';
    ctx.lineWidth = 0.5;
    
    // 绘制五角星
    ctx.beginPath();
    const starSize = rectSize * 0.5;
    ctx.moveTo(30 + rectSize / 2, legendY3 - starSize);
    for (let i = 0; i < 5 * 2; i++) {
      const radius = i % 2 === 0 ? starSize : starSize * 0.5;
      const angle = (i * Math.PI) / 5 - Math.PI / 2;
      const x = 30 + rectSize / 2 + Math.cos(angle) * radius;
      const y = legendY3 + Math.sin(angle) * radius;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    
    ctx.fillStyle = '#333333';
    ctx.fillText('标记为全盘最高运势点', 30 + rectSize + 10, legendY3);
  },

  // 绘制最高运势点标记（匹配index页面样式）
  drawPeakMarkers(ctx) {
    // 找出最高评分的K线
    let maxScore = -Infinity;
    let peakIndex = -1;
    
    this.processedData.forEach((item, index) => {
      if (item.score > maxScore) {
        maxScore = item.score;
        peakIndex = index;
      }
    });
    
    // 绘制最高运势点标记（使用index页面的金色主题）
    if (peakIndex >= 0) {
      const klineHeight = this.chartHeight / this.processedData.length;
      const y = this.padding.top + klineHeight * (peakIndex + 0.5);
      
      // 绘制金色星星标记（匹配index页面的金色风格）
      ctx.fillStyle = '#ffd700';
      ctx.strokeStyle = '#fee140';
      ctx.lineWidth = 1;
      ctx.font = '18px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('★', this.padding.left - 30, y);
      ctx.strokeText('★', this.padding.left - 30, y);
    }
  },

  // 绘制详情弹窗（简洁的纵向布局，白色背景）
  drawTooltip(ctx, tooltipInfo) {
    const { x, y, year, ganZhi, age, daYun, open, close, high, low, reason } = tooltipInfo;
    
    // 计算弹窗位置
    const tooltipWidth = 220;
    const tooltipHeight = 260;
    let tooltipX = x + 20;
    let tooltipY = y - tooltipHeight / 2;
    let isLeftSide = true;
    
    // 确保弹窗不超出画布
    if (tooltipX + tooltipWidth > this.canvasWidth) {
      tooltipX = x - tooltipWidth - 20;
      isLeftSide = false;
    }
    if (tooltipY < 0) {
      tooltipY = 0;
    }
    if (tooltipY + tooltipHeight > this.canvasHeight) {
      tooltipY = this.canvasHeight - tooltipHeight;
    }
    
    // 绘制白色背景
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#e0e0e0';
    ctx.lineWidth = 1;
    ctx.fillRect(tooltipX, tooltipY, tooltipWidth, tooltipHeight);
    ctx.strokeRect(tooltipX, tooltipY, tooltipWidth, tooltipHeight);
    
    // 绘制三角指针
    ctx.beginPath();
    ctx.moveTo(x, y);
    if (isLeftSide) {
      ctx.lineTo(tooltipX, y);
      ctx.lineTo(tooltipX, y - 5);
      ctx.lineTo(tooltipX, y + 5);
    } else {
      ctx.lineTo(tooltipX + tooltipWidth, y);
      ctx.lineTo(tooltipX + tooltipWidth, y - 5);
      ctx.lineTo(tooltipX + tooltipWidth, y + 5);
    }
    ctx.closePath();
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#e0e0e0';
    ctx.stroke();
    
    // 绘制标题（蓝色文字，加粗）
    ctx.font = 'bold 16px sans-serif';
    ctx.fillStyle = '#3498db';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(`${year}${ganZhi}年(${age}岁)`, tooltipX + tooltipWidth / 2, tooltipY + 15);
    
    // 绘制大运信息（灰色文字）
    ctx.font = '14px sans-serif';
    ctx.fillStyle = '#666666';
    ctx.fillText(`大运: ${daYun}`, tooltipX + tooltipWidth / 2, tooltipY + 40);
    
    // 绘制运势方向（彩色箭头）
    const isGreen = close > open;
    ctx.font = '14px sans-serif';
    ctx.fillStyle = isGreen ? '#52c41a' : '#ff4d4f';
    ctx.fillText(`方向: ${isGreen ? '吉▲' : '凶▼'}`, tooltipX + tooltipWidth / 2, tooltipY + 65);
    
    // 绘制分隔线（浅灰色细线）
    ctx.strokeStyle = '#e0e0e0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(tooltipX + 15, tooltipY + 90);
    ctx.lineTo(tooltipX + tooltipWidth - 15, tooltipY + 90);
    ctx.stroke();
    
    // 绘制价格数据区域
    const priceLabels = ['开盘', '收盘', '最高', '最低'];
    const priceValues = [open, close, high, low];
    const startY = tooltipY + 100;
    
    // 绘制价格标签和数值
    priceLabels.forEach((label, index) => {
      const currentY = startY + index * 40;
      
      // 绘制左侧标签
      ctx.font = '14px sans-serif';
      ctx.fillStyle = '#666666';
      ctx.textAlign = 'left';
      ctx.fillText(label, tooltipX + 20, currentY + 5);
      
      // 绘制右侧数值
      ctx.font = 'bold 16px sans-serif';
      ctx.fillStyle = '#333333';
      ctx.textAlign = 'right';
      ctx.fillText(priceValues[index].toFixed(0), tooltipX + tooltipWidth - 20, currentY + 5);
      
      // 绘制分隔线
      if (index < priceLabels.length - 1) {
        ctx.strokeStyle = '#f0f0f0';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(tooltipX + 15, currentY + 35);
        ctx.lineTo(tooltipX + tooltipWidth - 15, currentY + 35);
        ctx.stroke();
      }
    });
    
    // 绘制运势描述
    ctx.font = '13px sans-serif';
    ctx.fillStyle = '#666666';
    ctx.textAlign = 'left';
    ctx.fillText(reason, tooltipX + 20, tooltipY + 240);
  }
});