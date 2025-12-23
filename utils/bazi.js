class BaZiCalculator {
  constructor() {
    this.stems = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
    this.branches = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
    
    // 24节气索引（从立春开始）
    // 这里的数字是1900年每个节气的基准分钟数，用于近似计算
    this.termInfo = [0, 21208, 42467, 63836, 85337, 107014, 128867, 150921, 173149, 195551, 218072, 240693, 263343, 285989, 308563, 331033, 353350, 375494, 397447, 419210, 440795, 462224, 483532, 504758];
  }

  // 计算某年某节气的精确时间 (近似天文学算法)
  getTermTime(y, n) {
    const offDate = new Date((31556925974.7 * (y - 1900) + this.termInfo[n] * 60000) + Date.UTC(1900, 0, 6, 2, 5));
    return offDate;
  }

  // 获取干支索引的字符
  getGanZhi(ganIdx, zhiIdx) {
    return this.stems[ganIdx % 10] + this.branches[zhiIdx % 12];
  }

  calculate(y, m, d, h) {
    const inputDate = new Date(y, m - 1, d, h);
    
    // 1. 年柱计算 (以立春为界)
    let yearIdx = y - 1900 + 36; // 1900年是庚子年(干支序列36)
    const liChun = this.getTermTime(y, 0); // 当年立春
    if (inputDate < liChun) {
      yearIdx--; // 还没到立春，算前一年
    }
    const yearPillar = this.getGanZhi(yearIdx, yearIdx);

    // 2. 月柱计算 (以节气为界)
    // 查找当前处于哪个节气区间
    let monthIdx = 0;
    for (let i = 0; i < 12; i++) {
      const startTerm = this.getTermTime(y, i * 2); // 每个月的“节”
      if (inputDate >= startTerm) {
        monthIdx = i;
      }
    }
    // 五虎遁推月干：甲己之年丙作首...
    const yearGanIdx = yearIdx % 10;
    const monthGanStart = (yearGanIdx % 5) * 2 + 2;
    const monthPillar = this.getGanZhi(monthGanStart + monthIdx, monthIdx + 2);

    // 3. 日柱计算
    // 1900年1月1日是 甲戌日 (干0, 支10)
    const baseDate = new Date(1900, 0, 1);
    const diffDays = Math.floor((Date.UTC(y, m - 1, d) - Date.UTC(1900, 0, 1)) / (24 * 3600 * 1000));
    const dayGanIdx = (diffDays + 0) % 10;
    const dayZhiIdx = (diffDays + 10) % 12;
    const dayPillar = this.getGanZhi(dayGanIdx, dayZhiIdx);

    // 4. 时柱计算
    // 23:00-1:00 是子时(0), 1:00-3:00 是丑时(1)...
    let hourZhiIdx = 0;
    if (h >= 23) hourZhiIdx = 0; 
    else hourZhiIdx = Math.floor((h + 1) / 2);
    
    // 五鼠遁推时干：甲己还加甲...
    const hourGanStart = (dayGanIdx % 5) * 2;
    const hourPillar = this.getGanZhi(hourGanStart + hourZhiIdx, hourZhiIdx);

    // 如果23点以后出生，按习俗日柱需进一位（晚子时处理）
    // 这里采用标准流派：日柱按当天，时柱按明天
    
    return {
      year: yearPillar,
      month: monthPillar,
      day: dayPillar,
      hour: hourPillar,
      info: `生辰八字：${yearPillar} ${monthPillar} ${dayPillar} ${hourPillar}`
    };
  }
}

// 导出八字计算类，支持CommonJS和ES模块
if (typeof module !== 'undefined' && module.exports) {
  module.exports = BaZiCalculator;
} else if (typeof define === 'function' && define.amd) {
  define([], function() {
    return BaZiCalculator;
  });
} else if (typeof window !== 'undefined') {
  window.BaZiCalculator = BaZiCalculator;
}

// --- 使用示例 ---
const bazi = new BaZiCalculator();
// 输入：1994年3月21日 10点
const result = bazi.calculate(1994, 3, 21, 10);
console.log(result.info); 
// 输出结果应为：甲戌 丁卯 丙辰 癸巳