// 引入 lunar-javascript
const { Solar, Lunar } = require('lunar-javascript');

/**
 * 计算起运时间核心工具函数
 * @param {Date} birthDate - 出生日期对象
 * @param {String} gender - '男' | '女'
 */
function getQiYunInfo(birthDate, gender) {
  // 1. 获取农历对象
  const solar = Solar.fromDate(birthDate);
  const lunar = solar.getLunar();

  // 2. 获取八字对象
  const eightChar = lunar.getEightChar();
  // console.log('EightChar对象:', eightChar); 
  // 3. 关键修正：从八字对象获取大运，参数 1 为男，0 为女
  // 注意：某些版本中需要先调用 getEightChar() 得到的对象再调 getDaYun
  const isMale = (gender === '男' || gender === 1);
  const yun = eightChar.getYun(isMale ? 1 : 0);
  // console.log('Yun对象:', eightChar); 
  const isForward = yun.isForward(); // 返回 true 代表顺行，false 代表逆行
  const directionStr = isForward ? '顺行(Forward)' : '逆行(Backward)';
  // 2. 获取大运列表 (取前5步作为示例)
  const daYunList = yun.getDaYun(5); 
    
  /**
    * 重点：
    * daYunList[0] 是“起运前”（流年/童限）
    * daYunList[1] 才是“第一步大运”（如：辛酉）
    */
  const firstStep = daYunList[1]; 
  const firstStepGanZhi = firstStep.getGanZhi(); // 这里就会得到 "辛酉"
  
  return {
    bazi: eightChar.toString(),
    // 起运的具体公历日期对象
    startSolar: yun.getStartSolar().toYmdHms(),
    // 距出生后多久起运
    year: yun.getStartYear(),
    month: yun.getStartMonth(),
    day: yun.getStartDay(),
    hour: yun.getStartHour(),
    // 大运的干支（如：戊辰）
    firstDaYun: firstStepGanZhi,
    directionStr: directionStr
  };
}

module.exports = {
  getQiYunInfo
};