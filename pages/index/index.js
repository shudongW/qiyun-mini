// index.js
// 首页逻辑，包含表单处理、四柱计算和AI分析请求

// 导入八字计算库
const { getQiYunInfo } = require('../../utils/lunar.js');
const { JSONRepair } = require('../../utils/jsonFixer.js');


Page({
  data: {
    // 基本信息
    name: '',
    gender: '男',
    genderIndex: 0,
    genderOptions: ['男', '女'],
    // 出生日期
    year: '',
    month: '',
    day: '',
    hour: '',
    // 四柱干支
    fourPillars: [],
    // 起运信息
    startAge: '',
    firstLuck: '',
    // AI模型配置
    model: '',
    baseUrl: '',
    apiKey: '',
    // 加载状态
    showLoading: false,
    loadingSeconds: 0,
    loadingProgress: 0
  },

  // 输入处理函数
  onNameInput(e) {
    this.setData({ name: e.detail.value });
  },

  // 性别选择器变化处理
  onGenderChange(e) {
    const index = e.detail.value;
    const gender = this.data.genderOptions[index];
    this.setData({
      genderIndex: index,
      gender: gender
    });
  },

  onYearInput(e) {
    this.setData({ year: e.detail.value });
  },

  onMonthInput(e) {
    this.setData({ month: e.detail.value });
  },

  onDayInput(e) {
    this.setData({ day: e.detail.value });
  },

  onHourInput(e) {
    this.setData({ hour: e.detail.value });
  },

  onStartAgeInput(e) {
    this.setData({ startAge: e.detail.value });
  },

  onFirstLuckInput(e) {
    this.setData({ firstLuck: e.detail.value });
  },

  onModelInput(e) {
    this.setData({ model: e.detail.value });
  },

  onBaseUrlInput(e) {
    this.setData({ baseUrl: e.detail.value });
  },

  onApiKeyInput(e) {
    this.setData({ apiKey: e.detail.value });
  },

  // 计算四柱干支和起运时间
  calculateFourPillars() {
    // 获取用户输入的出生信息和性别
    const { year, month, day, hour, gender } = this.data;
    
    // 检查输入是否有效
    if (!year || !month || !day || !hour) {
      wx.showToast({
        title: '请输入完整的出生日期和时间',
        icon: 'none'
      });
      return;
    }

    // 转换为数字类型
    const yearNum = parseInt(year);
    const monthNum = parseInt(month);
    const dayNum = parseInt(day);
    const hourNum = parseInt(hour);
    
    // 创建Date对象
    const birthDate = new Date(yearNum, monthNum - 1, dayNum, hourNum);
    
    // 使用lunar-javascript库计算八字和起运时间
    try {
      const qiYunInfo = getQiYunInfo(birthDate, gender);
      console.log(qiYunInfo)
      // 解析八字信息，提取年柱、月柱、日柱、时柱
      // 八字格式：'甲子 丙子 甲午 庚午'
      const baziParts = qiYunInfo.bazi.split(' ');
      
      // 设置四柱结果和起运信息
      this.setData({
        fourPillars: baziParts,
        startAge: qiYunInfo.year, // 使用year作为起运年龄（虚岁）
        startMonth: qiYunInfo.month,
        startDay: qiYunInfo.day,
        startSolarDate: qiYunInfo.startSolar,
        firstLuck: qiYunInfo.firstDaYun, // 设置第一步大运
        directionStr: qiYunInfo.directionStr // 设置大运方向
      });
      
      wx.showToast({
        title: '四柱和起运计算完成',
        icon: 'success'
      });
    } catch (error) {
      console.error('计算失败:', error);
      wx.showToast({
        title: '计算失败，请检查输入格式',
        icon: 'none'
      });
    }
  },

  // 生成起运分析
  async generateAnalysis() {
    // 检查必填项
    const { name, gender, year, month, day, hour, fourPillars, startAge, firstLuck, directionStr } = this.data;

    if (!name || !gender || !year || !month || !day || !hour || fourPillars.length === 0 || !startAge || !firstLuck || !directionStr) {
      wx.showToast({
        title: '请填写完整信息',
        icon: 'none'
      });
      return;
    }

    // 显示自定义加载组件
    this.setData({
      showLoading: true,
      loadingSeconds: 0,
      loadingProgress: 0
    });

    // 启动定时器，每秒更新秒数和进度
    let seconds = 0;
    let progress = 0;
    const maxProgress = 90; // 最大进度值，预留10%给最终完成
    
    const timer = setInterval(() => {
      seconds++;
      // 进度缓慢增加，接近但不超过maxProgress
      progress = Math.min(progress + Math.random() * 1 + 2, maxProgress);
      this.setData({
        loadingSeconds: seconds,
        loadingProgress: Math.floor(progress)
      });
    }, 1000);

    try {
      // 构建请求数据
      const requestData = {
        name,
        gender,
        birth: {
          year: parseInt(year),
          month: parseInt(month),
          day: parseInt(day),
          hour: parseInt(hour)
        },
        fourPillars,
        startAge: parseInt(startAge),
        firstLuck,
        directionStr
      };

      // 调用AI模型生成分析报告
      const analysisResult = await this.callAiModel(requestData);
      console.log(analysisResult)
      // 更新进度为100%
      this.setData({
        loadingProgress: 100
      });

      // 保存结果到全局数据
      getApp().globalData.analysisResult = analysisResult;

      // 清除定时器
      clearInterval(timer);

      // 延迟跳转，让用户看到完整的加载动画
      setTimeout(() => {
        // 隐藏加载组件
        this.setData({ showLoading: false });
        // 跳转到结果页面
        wx.navigateTo({
          url: '/pages/result/result'
        });
      }, 500);
    } catch (error) {
      console.error('生成分析报告失败:', error);
      // 清除定时器
      clearInterval(timer);
      // 隐藏加载组件
      this.setData({ showLoading: false });
      wx.showToast({
        title: '生成失败，请检查配置',
        icon: 'none'
      });
    }
  },

  // 调用AI模型
  async callAiModel(requestData) {
    const { name, gender, birth, fourPillars, startAge, firstLuck, directionStr } = requestData;
    
    // 从prompt.md中提取的系统指令
    const systemContent = "你是一位八字命理大师，精通加密货币市场周期。根据用户提供的四柱干支和大运信息，生成\"人生K线图\"数据和命理报告。\n\n**核心规则:**\n1. **年龄计算**: 采用虚岁，从 1 岁开始。\n2. **K线详批**: 每年的 `reason` 字段必须**控制在20-30字以内**，简洁描述吉凶趋势即可。\n3. **评分机制**: 所有维度给出 0-10 分。\n4. **数据起伏**: 让评分呈现明显波动，体现\"牛市\"和\"熊市\"区别，禁止输出平滑直线。\n\n**大运规则:**\n- 顺行: 甲子 -> 乙丑 -> 丙寅...\n- 逆行: 甲子 -> 癸亥 -> 壬戌...\n- 以用户指定的第一步大运为起点，每步管10年。\n\n**关键字段:**\n- `daYun`: 大运干支 (10年不变)\n- `ganZhi`: 流年干支 (每年一变)\n\n**输出JSON结构:**\n\n{\n  \"bazi\": [\"年柱\", \"月柱\", \"日柱\", \"时柱\"],\n  \"summary\": \"命理总评（100字）\",\n  \"summaryScore\": 8,\n  \"personality\": \"性格分析（80字）\",\n  \"personalityScore\": 8,\n  \"industry\": \"事业分析（80字）\",\n  \"industryScore\": 7,\n  \"fengShui\": \"风水建议：方位、地理环境、开运建议（80字）\",\n  \"fengShuiScore\": 8,\n  \"wealth\": \"财富分析（80字）\",\n  \"wealthScore\": 9,\n  \"marriage\": \"婚姻分析（80字）\",\n  \"marriageScore\": 6,\n  \"health\": \"健康分析（60字）\",\n  \"healthScore\": 5,\n  \"family\": \"六亲分析（60字）\",\n  \"familyScore\": 7,\n  \"crypto\": \"币圈分析（60字）\",\n  \"cryptoScore\": 8,\n  \"cryptoYear\": \"暴富流年\",\n  \"cryptoStyle\": \"链上Alpha/高倍合约/现货定投\",\n  \"chartPoints\": [\n    {\"age\":1,\"year\":1990,\"daYun\":\"童限\",\"ganZhi\":\"庚午\",\"open\":50,\"close\":55,\"high\":60,\"low\":45,\"score\":55,\"reason\":\"开局平稳，家庭呵护\"},\n    ... (共100条，reason控制在20-30字)\n  ]\n}\n\n**币圈分析逻辑:**\n- 偏财旺、身强 -> \"链上Alpha\"\n- 七杀旺、胆大 -> \"高倍合约\"\n- 正财旺、稳健 -> \"现货定投\"";
    
    // 从prompt.md中提取的用户提示词，替换占位符
    let userContent = "请根据以下**已经排好的**八字四柱和**指定的大运信息**进行分析。\n\n【基本信息】\n性别：{{genderText}}\n姓名：{{name}}\n出生年份：{{birth.year}}年 (阳历)\n\n【八字四柱】\n年柱：{{fourPillars[0]}} (天干属性：{{heavenlyStemProperty}})\n月柱：{{fourPillars[1]}}\n日柱：{{fourPillars[2]}}\n时柱：{{fourPillars[3]}}\n\n【大运核心参数】\n1. 起运年龄：{{startAge}} 岁 (虚岁)。\n2. 第一步大运：{{firstLuck}}。\n3. **排序方向**：{{directionStr}}。\n\n【必须执行的算法 - 大运序列生成】\n请严格按照以下步骤生成数据：\n\n1. **锁定第一步**：确认【{{firstLuck}}】为第一步大运。\n2. **计算序列**：根据六十甲子顺序和方向（{{directionStr}}），推算出接下来的 9 步大运。\n   例如：第一步是【戊申】，第二步则是【己酉】（顺排）\n3. **填充 JSON**：\n   - Age 1 到 {{childhoodLimitEnd}}: daYun = \"童限\"\n   - Age {{startAge}} 到 {{firstLuckEnd}}: daYun = [第1步大运: {{firstLuck}}]\n   - Age {{secondLuckStart}} 到 {{secondLuckEnd}}: daYun = [第2步大运]\n   - ...以此类推直到 100 岁。\n\n【特别警告】\n- **daYun 字段**：必须填大运干支（10年一变），**绝对不要**填流年干支。\n- **ganZhi 字段**：填入该年份的**流年干支**（每年一变，例如 2024=甲辰，2025=乙巳）。\n\n任务：\n1. 确认格局与喜忌。\n2. 生成 **1-100 岁 (虚岁)** 的人生流年K线数据。\n3. 在 `reason` 字段中提供流年详批。\n4. 生成带评分的命理分析报告（包含性格分析、币圈交易分析、发展风水分析）。\n\n请严格按照系统指令生成 JSON 数据。务必只返回纯JSON格式数据，不要包含任何markdown代码块标记或其他文字说明。";
    
    // 计算性别文本（乾造/坤造）
    const genderText = gender === '男' ? '男 (乾造)' : '女 (坤造)';
    
    // 计算天干属性（阳/阴）
    const heavenlyStemProperty = ['甲', '丙', '戊', '庚', '壬'].includes(fourPillars[0][0]) ? '阳' : '阴';
    
    // 计算年龄范围
    const startAgeNum = parseInt(startAge);
    const childhoodLimitEnd = startAgeNum - 1;
    const firstLuckEnd = startAgeNum + 9;
    const secondLuckStart = startAgeNum + 10;
    const secondLuckEnd = startAgeNum + 19;
    
    // 替换userContent中的参数占位符
    userContent = userContent.replace(/{{name}}/g, name);
    userContent = userContent.replace(/{{genderText}}/g, genderText);
    userContent = userContent.replace(/{{birth.year}}/g, birth.year);
    userContent = userContent.replace(/{{birth.month}}/g, birth.month);
    userContent = userContent.replace(/{{birth.day}}/g, birth.day);
    userContent = userContent.replace(/{{birth.hour}}/g, birth.hour);
    userContent = userContent.replace(/{{fourPillars\[0\]}}/g, fourPillars[0]);
    userContent = userContent.replace(/{{fourPillars\[1\]}}/g, fourPillars[1]);
    userContent = userContent.replace(/{{fourPillars\[2\]}}/g, fourPillars[2]);
    userContent = userContent.replace(/{{fourPillars\[3\]}}/g, fourPillars[3]);
    userContent = userContent.replace(/{{startAge}}/g, startAge);
    userContent = userContent.replace(/{{firstLuck}}/g, firstLuck);
    userContent = userContent.replace(/{{directionStr}}/g, directionStr);
    userContent = userContent.replace(/{{heavenlyStemProperty}}/g, heavenlyStemProperty);
    userContent = userContent.replace(/{{childhoodLimitEnd}}/g, childhoodLimitEnd);
    userContent = userContent.replace(/{{firstLuckEnd}}/g, firstLuckEnd);
    userContent = userContent.replace(/{{secondLuckStart}}/g, secondLuckStart);
    userContent = userContent.replace(/{{secondLuckEnd}}/g, secondLuckEnd);
    
    // 构建豆包大模型API请求体
    // const model="doubao-seed-1-6-250615"
    const apiKey= "7e94bdd5-ce95-42d1-86b1-d8167a1e1fed"
    const baseUrl = "https://ark.cn-beijing.volces.com/api/v3"
    
    // 定义function_call函数配置
    const functions = [{
      "name": "generateFortuneAnalysis",
      "description": "生成详细的命理分析报告，包括八字分析、性格、事业、财富、婚姻等各方面的评分和建议，以及1-100岁的人生K线数据。",
      "parameters": {
        "type": "object",
        "properties": {
          "bazi": {
            "type": "array",
            "description": "八字四柱，包含年柱、月柱、日柱、时柱",
            "items": {
              "type": "string"
            }
          },
          "summary": {
            "type": "string",
            "description": "命理总评，约100字"
          },
          "summaryScore": {
            "type": "number",
            "description": "命理总评分，0-10分"
          },
          "personality": {
            "type": "string",
            "description": "性格分析，约80字"
          },
          "personalityScore": {
            "type": "number",
            "description": "性格评分，0-10分"
          },
          "industry": {
            "type": "string",
            "description": "事业分析，约80字"
          },
          "industryScore": {
            "type": "number",
            "description": "事业评分，0-10分"
          },
          "fengShui": {
            "type": "string",
            "description": "风水建议，包括方位、地理环境、开运建议，约80字"
          },
          "fengShuiScore": {
            "type": "number",
            "description": "风水评分，0-10分"
          },
          "wealth": {
            "type": "string",
            "description": "财富分析，约80字"
          },
          "wealthScore": {
            "type": "number",
            "description": "财富评分，0-10分"
          },
          "marriage": {
            "type": "string",
            "description": "婚姻分析，约80字"
          },
          "marriageScore": {
            "type": "number",
            "description": "婚姻评分，0-10分"
          },
          "health": {
            "type": "string",
            "description": "健康分析，约60字"
          },
          "healthScore": {
            "type": "number",
            "description": "健康评分，0-10分"
          },
          "family": {
            "type": "string",
            "description": "六亲分析，约60字"
          },
          "familyScore": {
            "type": "number",
            "description": "六亲评分，0-10分"
          },
          "crypto": {
            "type": "string",
            "description": "币圈分析，约60字"
          },
          "cryptoScore": {
            "type": "number",
            "description": "币圈评分，0-10分"
          },
          "cryptoYear": {
            "type": "string",
            "description": "暴富流年"
          },
          "cryptoStyle": {
            "type": "string",
            "description": "链上Alpha/高倍合约/现货定投"
          },
          "chartPoints": {
            "type": "array",
            "description": "1-100岁的人生K线数据",
            "items": {
              "type": "object",
              "properties": {
                "age": {
                  "type": "number",
                  "description": "虚岁"
                },
                "year": {
                  "type": "number",
                  "description": "年份"
                },
                "daYun": {
                  "type": "string",
                  "description": "大运干支，10年一变"
                },
                "ganZhi": {
                  "type": "string",
                  "description": "流年干支，每年一变"
                },
                "open": {
                  "type": "number",
                  "description": "开盘评分"
                },
                "close": {
                  "type": "number",
                  "description": "收盘评分"
                },
                "high": {
                  "type": "number",
                  "description": "最高评分"
                },
                "low": {
                  "type": "number",
                  "description": "最低评分"
                },
                "score": {
                  "type": "number",
                  "description": "综合评分"
                },
                "reason": {
                  "type": "string",
                  "description": "流年详批，20-30字"
                }
              }
            }
          }
        },
        "required": ["bazi", "summary", "summaryScore", "personality", "personalityScore", "industry", "industryScore", "fengShui", "fengShuiScore", "wealth", "wealthScore", "marriage", "marriageScore", "health", "healthScore", "family", "familyScore", "crypto", "cryptoScore", "cryptoYear", "cryptoStyle", "chartPoints"]
      }
    }];
    
    const body = {
      model: "doubao-seed-1-6-250615",
      messages: [
        {
          role: "system",
          content: systemContent
        },
        {
          role: "user",
          content: userContent
        }
      ],
      functions: functions,
      function_call: {
        "name": "generateFortuneAnalysis"
      },
      reasoning_effort:"low",
      stream: false,
      max_tokens: 20000,
      temperature: 0.7,
      top_p: 0.9,
      top_k: 50,
      frequency_penalty: 0.0
    };
    console.log('请求体:', body);
    // 使用Promise包装wx.request，支持async/await
    return new Promise((resolve, reject) => {
      wx.request({
        url: `${baseUrl}/chat/completions`,
        method: 'POST',
        header: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        data: body,
        timeout: 300000, // 5分超时
        success: async (response) => {
          console.log('API响应:', response);
          if (response.statusCode === 200 && response.data.choices && response.data.choices.length > 0) {
            const choice = response.data.choices[0];
            let analysisContent;
            let parsedData;
            
            // 处理函数调用响应
            if (choice.message.tool_calls && choice.message.tool_calls.length > 0) {
              // 直接从函数调用参数中获取结构化数据
              const toolCall = choice.message.tool_calls[0];
              if (toolCall.function.name === "generateFortuneAnalysis") {
                analysisContent = toolCall.function.arguments;
                
                // 先尝试直接解析
                try {
                  parsedData = JSON.parse(analysisContent);
                } catch (e1) {
                  console.warn('直接解析失败，尝试使用修复工具:', e1);
                  
                  // 使用修复工具修复
                  try {
                    const repairedStr = JSONRepair.fix(analysisContent);
                    parsedData = JSON.parse(repairedStr);
                  } catch (e2) {
                    console.warn('修复工具修复失败，尝试使用大模型修复:', e2);
                    
                    // 使用大模型修复
                    try {
                      const checkedJson = await this.checkAndFixJson(analysisContent, apiKey, baseUrl);
                      parsedData = JSON.parse(checkedJson);
                    } catch (e3) {
                      console.error('大模型修复也失败:', e3);
                      reject(new Error('JSON解析失败，无法修复'));
                      return;
                    }
                  }
                }
              }
            } else {
              // 传统文本响应，使用修复工具
              analysisContent = choice.message.content;
              
              // 先尝试直接解析
              try {
                parsedData = JSON.parse(analysisContent);
              } catch (e1) {
                console.warn('直接解析失败，尝试使用修复工具:', e1);
                
                // 使用修复工具修复
                try {
                  const repairedStr = JSONRepair.fix(analysisContent);
                  parsedData = JSON.parse(repairedStr);
                } catch (e2) {
                  console.warn('修复工具修复失败，尝试使用大模型修复:', e2);
                  
                  // 使用大模型修复
                  try {
                    const checkedJson = await this.checkAndFixJson(analysisContent, apiKey, baseUrl);
                    parsedData = JSON.parse(checkedJson);
                  } catch (e3) {
                    console.error('大模型修复也失败:', e3);
                    reject(new Error('JSON解析失败，无法修复'));
                    return;
                  }
                }
              }
            }
            
            // 关键修复：确保所有数值字段都是数字类型
            if (parsedData && parsedData.chartPoints) {
              parsedData.chartPoints = parsedData.chartPoints.map(point => {
                if (!point) return point;
                
                return {
                  ...point,
                  // 确保数值字段都是数字类型
                  age: parseInt(point.age) || 0,
                  year: parseInt(point.year) || 0,
                  open: parseFloat(point.open) || 0,
                  close: parseFloat(point.close) || 0,
                  high: parseFloat(point.high) || 0,
                  low: parseFloat(point.low) || 0,
                  score: parseFloat(point.score) || 0
                };
              });
              
              // 确保评分字段都是数字类型
              const scoreFields = ['summaryScore', 'personalityScore', 'industryScore', 'fengShuiScore', 'wealthScore', 'marriageScore', 'healthScore', 'familyScore', 'cryptoScore'];
              scoreFields.forEach(field => {
                if (parsedData[field] !== undefined) {
                  parsedData[field] = parseFloat(parsedData[field]) || 0;
                }
              });
            }
            
            // 返回完整的分析结果
            resolve({
              name,
              gender,
              birth,
              fourPillars,
              startAge,
              firstLuck,
              analysis: parsedData
            });
          } else {
            reject(new Error(`API调用失败，状态码：${response.statusCode}，响应：${JSON.stringify(response.data)}`));
          }
        },
        fail: (error) => {
          console.error('wx.request调用失败:', error);
          reject(new Error(`网络请求失败：${error.errMsg}`));
        },
        complete: () => {
          console.log('API请求完成');
        }
      });
    });
  },

  // 让大模型检查并修复JSON格式
  async checkAndFixJson(rawJson, apiKey, baseUrl) {
    // 构建检查JSON的请求
    const checkBody = {
      model: "doubao-seed-1-6-250615",
      messages: [
        {
          role: "system",
          content: "你是一个JSON格式专家，请检查并修复以下JSON字符串，确保它是有效的JSON格式。只返回修复后的纯JSON字符串，不要添加任何解释或说明。"
        },
        {
          role: "user",
          content: `请检查并修复以下JSON字符串：\n${rawJson}`
        }
      ],
      stream: false,
      max_tokens: 20000,
      temperature: 0.0
    };
    
    // 使用Promise包装wx.request
    return new Promise((resolve, reject) => {
      wx.request({
        url: `${baseUrl}/chat/completions`,
        method: 'POST',
        header: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        data: checkBody,
        timeout: 300000, // 5分超时
        success: (response) => {
          if (response.statusCode === 200 && response.data.choices && response.data.choices.length > 0) {
            const fixedJson = response.data.choices[0].message.content;
            resolve(fixedJson);
          } else {
            console.warn('JSON检查失败，使用原始JSON:', response);
            resolve(rawJson);
          }
        },
        fail: (error) => {
          console.warn('JSON检查请求失败，使用原始JSON:', error);
          resolve(rawJson);
        }
      });
    });
  },
  
  // 临时测试输入框事件处理
  onTestInput(e) {
    const inputValue = {
        "bazi": [
            "癸酉",
            "乙卯",
            "甲寅",
            "乙丑"
        ],
        "summary": "甲木生于卯月，建禄格身强杀旺，干透比劫成林。早年运行比劫，多竞争波折；中年后行金水运，七杀得用，事业财富双收。整体格局贵显，需防比劫夺财。",
        "summaryScore": 7,
        "personality": "性格刚毅果决，行动力强，有领导才能。自尊心强，讲义气但固执己见，敢冒险善突破。思维敏捷，适应力佳，略乏耐心。",
        "personalityScore": 8,
        "industry": "适合挑战性工作，七杀为用利管理、武职、技术行业。食伤生财，创意类亦佳。中年后事业大成，利北方西方发展。",
        "industryScore": 8,
        "fengShui": "利西方、西北方发展，宜居住靠近金属、金融机构区域。办公室摆放铜器，衣着喜白、黄、金色，忌绿色。",
        "fengShuiScore": 7,
        "wealth": "身强能任财，中年行财运大发。正偏财暗藏，主业稳定兼有机遇财。比劫旺需防破财，宜购置不动产保值。",
        "wealthScore": 8,
        "marriage": "财星暗藏婚姻宫坐比肩，感情有竞争。早婚易有波折，28-32岁结婚为宜。配偶精明能干，需多沟通包容。",
        "marriageScore": 6,
        "health": "木旺克土，注意脾胃消化。金为七杀，防肝胆、筋骨之疾。水火失衡，需调节心肾，忌熬夜酗酒。",
        "healthScore": 5,
        "family": "印星透干母亲缘深，七杀为父关系平淡。比劫旺兄弟姐妹有助但有竞争。子女宫为火，晚年子女贤孝。",
        "familyScore": 7,
        "crypto": "七杀旺身强胆大，适合高风险交易。2025、2030年有暴富机会，利把握市场转折点，忌贪念过重。",
        "cryptoScore": 9,
        "cryptoYear": "2025、2030、2036",
        "cryptoStyle": "高倍合约",
        "chartPoints": [
            {
                "age": 1,
                "year": 1993,
                "daYun": "童限",
                "ganZhi": "癸酉",
                "open": 50,
                "close": 53,
                "high": 58,
                "low": 47,
                "score": 53,
                "reason": "童限平稳，印星护持，体质尚可"
            },
            {
                "age": 2,
                "year": 1994,
                "daYun": "童限",
                "ganZhi": "甲戌",
                "open": 53,
                "close": 56,
                "high": 62,
                "low": 50,
                "score": 56,
                "reason": "食神生财，懵懂启蒙，家庭呵护"
            },
            {
                "age": 3,
                "year": 1995,
                "daYun": "童限",
                "ganZhi": "乙亥",
                "open": 56,
                "close": 52,
                "high": 58,
                "low": 49,
                "score": 52,
                "reason": "比肩透干，略有竞争，健康无碍"
            },
            {
                "age": 4,
                "year": 1996,
                "daYun": "童限",
                "ganZhi": "丙子",
                "open": 52,
                "close": 57,
                "high": 63,
                "low": 48,
                "score": 57,
                "reason": "印星生身，思维活跃，学习进步"
            },
            {
                "age": 5,
                "year": 1997,
                "daYun": "童限",
                "ganZhi": "丁丑",
                "open": 57,
                "close": 60,
                "high": 65,
                "low": 52,
                "score": 60,
                "reason": "食伤生财，表现优异，受师长喜爱"
            },
            {
                "age": 6,
                "year": 1998,
                "daYun": "童限",
                "ganZhi": "戊寅",
                "open": 60,
                "close": 55,
                "high": 62,
                "low": 49,
                "score": 55,
                "reason": "财星透干，略有波动，注意安全"
            },
            {
                "age": 7,
                "year": 1999,
                "daYun": "童限",
                "ganZhi": "己卯",
                "open": 55,
                "close": 51,
                "high": 57,
                "low": 46,
                "score": 51,
                "reason": "比肩强旺，竞争加剧，健康平平"
            },
            {
                "age": 8,
                "year": 2000,
                "daYun": "童限",
                "ganZhi": "庚辰",
                "open": 51,
                "close": 59,
                "high": 64,
                "low": 48,
                "score": 59,
                "reason": "七杀透干，压力显现，学习努力"
            },
            {
                "age": 9,
                "year": 2001,
                "daYun": "甲寅",
                "ganZhi": "辛巳",
                "open": 59,
                "close": 54,
                "high": 61,
                "low": 47,
                "score": 54,
                "reason": "比肩大运，多变动，适应新环境"
            },
            {
                "age": 10,
                "year": 2002,
                "daYun": "甲寅",
                "ganZhi": "壬午",
                "open": 54,
                "close": 58,
                "high": 63,
                "low": 50,
                "score": 58,
                "reason": "食伤生财，兴趣广泛，表现活跃"
            },
            {
                "age": 11,
                "year": 2003,
                "daYun": "甲寅",
                "ganZhi": "癸未",
                "open": 58,
                "close": 55,
                "high": 60,
                "low": 49,
                "score": 55,
                "reason": "印星生身，学业稳定，贵人相助"
            },
            {
                "age": 12,
                "year": 2004,
                "daYun": "甲寅",
                "ganZhi": "甲申",
                "open": 55,
                "close": 52,
                "high": 58,
                "low": 46,
                "score": 52,
                "reason": "比肩夺财，花费增加，注意交友"
            },
            {
                "age": 13,
                "year": 2005,
                "daYun": "甲寅",
                "ganZhi": "乙酉",
                "open": 52,
                "close": 62,
                "high": 67,
                "low": 48,
                "score": 62,
                "reason": "七杀制比，竞争中胜出，获认可"
            },
            {
                "age": 14,
                "year": 2006,
                "daYun": "甲寅",
                "ganZhi": "丙戌",
                "open": 62,
                "close": 65,
                "high": 70,
                "low": 55,
                "score": 65,
                "reason": "食伤泄秀，才艺展现，人缘提升"
            },
            {
                "age": 15,
                "year": 2007,
                "daYun": "甲寅",
                "ganZhi": "丁亥",
                "open": 65,
                "close": 60,
                "high": 68,
                "low": 53,
                "score": 60,
                "reason": "食伤生财，财来财去，投资初体验"
            },
            {
                "age": 16,
                "year": 2008,
                "daYun": "甲寅",
                "ganZhi": "戊子",
                "open": 60,
                "close": 56,
                "high": 63,
                "low": 49,
                "score": 56,
                "reason": "印星旺地，学业压力大，健康需注意"
            },
            {
                "age": 17,
                "year": 2009,
                "daYun": "甲寅",
                "ganZhi": "己丑",
                "open": 56,
                "close": 63,
                "high": 68,
                "low": 52,
                "score": 63,
                "reason": "财星透干，有兼职收入，理财意识萌"
            },
            {
                "age": 18,
                "year": 2010,
                "daYun": "甲寅",
                "ganZhi": "庚寅",
                "open": 63,
                "close": 58,
                "high": 65,
                "low": 51,
                "score": 58,
                "reason": "劫财夺财，合作破财，吸取教训"
            },
            {
                "age": 19,
                "year": 2011,
                "daYun": "癸丑",
                "ganZhi": "辛卯",
                "open": 58,
                "close": 54,
                "high": 61,
                "low": 48,
                "score": 54,
                "reason": "伤官见官，工作变动，适应期"
            },
            {
                "age": 20,
                "year": 2012,
                "daYun": "癸丑",
                "ganZhi": "壬辰",
                "open": 54,
                "close": 57,
                "high": 62,
                "low": 50,
                "score": 57,
                "reason": "印星生身，贵人相助，事业起步"
            },
            {
                "age": 21,
                "year": 2013,
                "daYun": "癸丑",
                "ganZhi": "癸巳",
                "open": 57,
                "close": 64,
                "high": 69,
                "low": 52,
                "score": 64,
                "reason": "食伤生财，创意变现，收入增长"
            },
            {
                "age": 22,
                "year": 2014,
                "daYun": "癸丑",
                "ganZhi": "甲午",
                "open": 64,
                "close": 68,
                "high": 73,
                "low": 58,
                "score": 68,
                "reason": "伤官泄秀，事业拓展，机遇显现"
            },
            {
                "age": 23,
                "year": 2015,
                "daYun": "癸丑",
                "ganZhi": "乙未",
                "open": 68,
                "close": 62,
                "high": 70,
                "low": 55,
                "score": 62,
                "reason": "比肩夺财，合作分歧，投资谨慎"
            },
            {
                "age": 24,
                "year": 2016,
                "daYun": "癸丑",
                "ganZhi": "丙申",
                "open": 62,
                "close": 70,
                "high": 75,
                "low": 58,
                "score": 70,
                "reason": "偏财透干，意外之财，把握机遇"
            },
            {
                "age": 25,
                "year": 2017,
                "daYun": "癸丑",
                "ganZhi": "丁酉",
                "open": 70,
                "close": 73,
                "high": 78,
                "low": 63,
                "score": 73,
                "reason": "七杀透干，挑战中成长，能力提升"
            },
            {
                "age": 26,
                "year": 2018,
                "daYun": "癸丑",
                "ganZhi": "戊戌",
                "open": 73,
                "close": 67,
                "high": 75,
                "low": 60,
                "score": 67,
                "reason": "正财旺地，主业稳定，压力增大"
            },
            {
                "age": 27,
                "year": 2019,
                "daYun": "癸丑",
                "ganZhi": "己亥",
                "open": 67,
                "close": 71,
                "high": 76,
                "low": 62,
                "score": 71,
                "reason": "伤官生财，副业发展，收入多元化"
            },
            {
                "age": 28,
                "year": 2020,
                "daYun": "癸丑",
                "ganZhi": "庚子",
                "open": 71,
                "close": 66,
                "high": 74,
                "low": 59,
                "score": 66,
                "reason": "印星生杀，压力大，健康需关注"
            },
            {
                "age": 29,
                "year": 2021,
                "daYun": "壬子",
                "ganZhi": "辛丑",
                "open": 66,
                "close": 75,
                "high": 80,
                "low": 62,
                "score": 75,
                "reason": "财星透干，投资获利，财务改善"
            },
            {
                "age": 30,
                "year": 2022,
                "daYun": "壬子",
                "ganZhi": "壬寅",
                "open": 75,
                "close": 68,
                "high": 77,
                "low": 63,
                "score": 68,
                "reason": "比肩夺财，合作纠纷，谨慎决策"
            },
            {
                "age": 31,
                "year": 2023,
                "daYun": "壬子",
                "ganZhi": "癸卯",
                "open": 68,
                "close": 64,
                "high": 70,
                "low": 58,
                "score": 64,
                "reason": "印旺生身，贵人助力，事业转型"
            },
            {
                "age": 32,
                "year": 2024,
                "daYun": "壬子",
                "ganZhi": "甲辰",
                "open": 64,
                "close": 69,
                "high": 74,
                "low": 60,
                "score": 69,
                "reason": "食神制杀，项目突破，获上级赏识"
            },
            {
                "age": 33,
                "year": 2025,
                "daYun": "壬子",
                "ganZhi": "乙巳",
                "open": 69,
                "close": 82,
                "high": 88,
                "low": 65,
                "score": 82,
                "reason": "伤官生财，事业财运双丰收，机遇年"
            },
            {
                "age": 34,
                "year": 2026,
                "daYun": "壬子",
                "ganZhi": "丙午",
                "open": 82,
                "close": 85,
                "high": 90,
                "low": 75,
                "score": 85,
                "reason": "食伤旺地，才华横溢，声名鹊起"
            },
            {
                "age": 35,
                "year": 2027,
                "daYun": "壬子",
                "ganZhi": "丁未",
                "open": 85,
                "close": 78,
                "high": 87,
                "low": 72,
                "score": 78,
                "reason": "食神生财，主业稳定，防小人暗算"
            },
            {
                "age": 36,
                "year": 2028,
                "daYun": "壬子",
                "ganZhi": "戊申",
                "open": 78,
                "close": 83,
                "high": 89,
                "low": 73,
                "score": 83,
                "reason": "偏财透干，投资获利，适合不动产"
            },
            {
                "age": 37,
                "year": 2029,
                "daYun": "壬子",
                "ganZhi": "己酉",
                "open": 83,
                "close": 79,
                "high": 86,
                "low": 72,
                "score": 79,
                "reason": "正财透出，收入稳定，压力增大"
            },
            {
                "age": 38,
                "year": 2030,
                "daYun": "壬子",
                "ganZhi": "庚戌",
                "open": 79,
                "close": 88,
                "high": 93,
                "low": 75,
                "score": 88,
                "reason": "七杀透干，大权在握，事业巅峰"
            },
            {
                "age": 39,
                "year": 2031,
                "daYun": "辛亥",
                "ganZhi": "辛亥",
                "open": 88,
                "close": 84,
                "high": 90,
                "low": 77,
                "score": 84,
                "reason": "伤官驾杀，改革创新，阻力亦存"
            },
            {
                "age": 40,
                "year": 2032,
                "daYun": "辛亥",
                "ganZhi": "壬子",
                "open": 84,
                "close": 78,
                "high": 86,
                "low": 72,
                "score": 78,
                "reason": "印星太旺，思虑过多，健康下滑"
            },
            {
                "age": 41,
                "year": 2033,
                "daYun": "辛亥",
                "ganZhi": "癸丑",
                "open": 78,
                "close": 85,
                "high": 90,
                "low": 73,
                "score": 85,
                "reason": "财星透干，投资回报佳，财务自由"
            },
            {
                "age": 42,
                "year": 2034,
                "daYun": "辛亥",
                "ganZhi": "甲寅",
                "open": 85,
                "close": 79,
                "high": 87,
                "low": 72,
                "score": 79,
                "reason": "比肩夺财，合作破财，交友谨慎"
            },
            {
                "age": 43,
                "year": 2035,
                "daYun": "辛亥",
                "ganZhi": "乙卯",
                "open": 79,
                "close": 75,
                "high": 82,
                "low": 68,
                "score": 75,
                "reason": "比劫成林，竞争激烈，守成为上"
            },
            {
                "age": 44,
                "year": 2036,
                "daYun": "辛亥",
                "ganZhi": "丙辰",
                "open": 75,
                "close": 86,
                "high": 92,
                "low": 70,
                "score": 86,
                "reason": "食神制杀，项目成功，名利双收"
            },
            {
                "age": 45,
                "year": 2037,
                "daYun": "辛亥",
                "ganZhi": "丁巳",
                "open": 86,
                "close": 90,
                "high": 95,
                "low": 80,
                "score": 90,
                "reason": "伤官泄秀，事业创新，影响力扩大"
            },
            {
                "age": 46,
                "year": 2038,
                "daYun": "辛亥",
                "ganZhi": "戊午",
                "open": 90,
                "close": 83,
                "high": 92,
                "low": 77,
                "score": 83,
                "reason": "食神生财，主业兴旺，健康需调理"
            },
            {
                "age": 47,
                "year": 2039,
                "daYun": "辛亥",
                "ganZhi": "己未",
                "open": 83,
                "close": 88,
                "high": 93,
                "low": 78,
                "score": 88,
                "reason": "正财旺地，收入丰厚，适合置业"
            },
            {
                "age": 48,
                "year": 2040,
                "daYun": "辛亥",
                "ganZhi": "庚申",
                "open": 88,
                "close": 82,
                "high": 90,
                "low": 75,
                "score": 82,
                "reason": "七杀强旺，压力巨大，注意减压"
            },
            {
                "age": 49,
                "year": 2041,
                "daYun": "庚戌",
                "ganZhi": "辛酉",
                "open": 82,
                "close": 76,
                "high": 84,
                "low": 70,
                "score": 76,
                "reason": "七杀旺地，竞争激烈，守成为宜"
            },
            {
                "age": 50,
                "year": 2042,
                "daYun": "庚戌",
                "ganZhi": "壬戌",
                "open": 76,
                "close": 80,
                "high": 85,
                "low": 72,
                "score": 80,
                "reason": "伤官制杀，化解危机，重掌主动权"
            },
            {
                "age": 51,
                "year": 2043,
                "daYun": "庚戌",
                "ganZhi": "癸亥",
                "open": 80,
                "close": 74,
                "high": 82,
                "low": 68,
                "score": 74,
                "reason": "印星旺地，贵人相助，健康改善"
            },
            {
                "age": 52,
                "year": 2044,
                "daYun": "庚戌",
                "ganZhi": "甲子",
                "open": 74,
                "close": 79,
                "high": 85,
                "low": 70,
                "score": 79,
                "reason": "食神制杀，项目启动，前景良好"
            },
            {
                "age": 53,
                "year": 2045,
                "daYun": "庚戌",
                "ganZhi": "乙丑",
                "open": 79,
                "close": 73,
                "high": 81,
                "low": 67,
                "score": 73,
                "reason": "比肩夺财，合作生变，谨慎投资"
            },
            {
                "age": 54,
                "year": 2046,
                "daYun": "庚戌",
                "ganZhi": "丙寅",
                "open": 73,
                "close": 81,
                "high": 87,
                "low": 69,
                "score": 81,
                "reason": "食神生财，副业拓展，收入增长"
            },
            {
                "age": 55,
                "year": 2047,
                "daYun": "庚戌",
                "ganZhi": "丁卯",
                "open": 81,
                "close": 86,
                "high": 91,
                "low": 77,
                "score": 86,
                "reason": "伤官泄秀，创意产业，获利丰厚"
            },
            {
                "age": 56,
                "year": 2048,
                "daYun": "庚戌",
                "ganZhi": "戊辰",
                "open": 86,
                "close": 80,
                "high": 88,
                "low": 75,
                "score": 80,
                "reason": "正财旺地，主业稳定，防破财"
            },
            {
                "age": 57,
                "year": 2049,
                "daYun": "庚戌",
                "ganZhi": "己巳",
                "open": 80,
                "close": 85,
                "high": 90,
                "low": 76,
                "score": 85,
                "reason": "食神生财，事业顺遂，家庭和睦"
            },
            {
                "age": 58,
                "year": 2050,
                "daYun": "庚戌",
                "ganZhi": "庚午",
                "open": 85,
                "close": 78,
                "high": 87,
                "low": 72,
                "score": 78,
                "reason": "伤官见官，是非口舌，谨言慎行"
            },
            {
                "age": 59,
                "year": 2051,
                "daYun": "己酉",
                "ganZhi": "辛未",
                "open": 78,
                "close": 83,
                "high": 89,
                "low": 74,
                "score": 83,
                "reason": "正财透干，理财有方，稳步增值"
            },
            {
                "age": 60,
                "year": 2052,
                "daYun": "己酉",
                "ganZhi": "壬申",
                "open": 83,
                "close": 77,
                "high": 85,
                "low": 71,
                "score": 77,
                "reason": "偏印夺食，健康波动，注意休息"
            },
            {
                "age": 61,
                "year": 2053,
                "daYun": "己酉",
                "ganZhi": "癸酉",
                "open": 77,
                "close": 81,
                "high": 86,
                "low": 73,
                "score": 81,
                "reason": "印星生身，贵人出现，转机显现"
            },
            {
                "age": 62,
                "year": 2054,
                "daYun": "己酉",
                "ganZhi": "甲戌",
                "open": 81,
                "close": 84,
                "high": 89,
                "low": 77,
                "score": 84,
                "reason": "食神生财，投资获利，生活安逸"
            },
            {
                "age": 63,
                "year": 2055,
                "daYun": "己酉",
                "ganZhi": "乙亥",
                "open": 84,
                "close": 78,
                "high": 86,
                "low": 72,
                "score": 78,
                "reason": "比肩夺财，亲友借贷，谨慎处理"
            },
            {
                "age": 64,
                "year": 2056,
                "daYun": "己酉",
                "ganZhi": "丙子",
                "open": 78,
                "close": 82,
                "high": 87,
                "low": 74,
                "score": 82,
                "reason": "食神制杀，化解纠纷，心境开阔"
            },
            {
                "age": 65,
                "year": 2057,
                "daYun": "己酉",
                "ganZhi": "丁丑",
                "open": 82,
                "close": 76,
                "high": 84,
                "low": 69,
                "score": 76,
                "reason": "食伤生财，收入稳定，健康下滑"
            },
            {
                "age": 66,
                "year": 2058,
                "daYun": "己酉",
                "ganZhi": "戊寅",
                "open": 76,
                "close": 80,
                "high": 85,
                "low": 72,
                "score": 80,
                "reason": "偏财透干，意外之财，适合稳健投资"
            },
            {
                "age": 67,
                "year": 2059,
                "daYun": "己酉",
                "ganZhi": "己卯",
                "open": 80,
                "close": 74,
                "high": 82,
                "low": 68,
                "score": 74,
                "reason": "比肩强旺，人际摩擦，心态平和"
            },
            {
                "age": 68,
                "year": 2060,
                "daYun": "己酉",
                "ganZhi": "庚辰",
                "open": 74,
                "close": 79,
                "high": 84,
                "low": 70,
                "score": 79,
                "reason": "七杀透干，权威仍在，受人尊敬"
            },
            {
                "age": 69,
                "year": 2061,
                "daYun": "戊申",
                "ganZhi": "辛巳",
                "open": 79,
                "close": 83,
                "high": 88,
                "low": 75,
                "score": 83,
                "reason": "正财透干，理财有道，生活富足"
            },
            {
                "age": 70,
                "year": 2062,
                "daYun": "戊申",
                "ganZhi": "壬午",
                "open": 83,
                "close": 77,
                "high": 85,
                "low": 71,
                "score": 77,
                "reason": "食神生财，享受生活，健康波动"
            },
            {
                "age": 71,
                "year": 2063,
                "daYun": "戊申",
                "ganZhi": "癸未",
                "open": 77,
                "close": 81,
                "high": 86,
                "low": 73,
                "score": 81,
                "reason": "印星生身，家庭和睦，子女孝顺"
            },
            {
                "age": 72,
                "year": 2064,
                "daYun": "戊申",
                "ganZhi": "甲申",
                "open": 81,
                "close": 75,
                "high": 83,
                "low": 69,
                "score": 75,
                "reason": "比肩夺财，防破财，减少投资"
            },
            {
                "age": 73,
                "year": 2065,
                "daYun": "戊申",
                "ganZhi": "乙酉",
                "open": 75,
                "close": 80,
                "high": 85,
                "low": 71,
                "score": 80,
                "reason": "七杀制比，化解危机，安享晚年"
            },
            {
                "age": 74,
                "year": 2066,
                "daYun": "戊申",
                "ganZhi": "丙戌",
                "open": 80,
                "close": 84,
                "high": 89,
                "low": 76,
                "score": 84,
                "reason": "食神生财，兴趣广泛，生活充实"
            },
            {
                "age": 75,
                "year": 2067,
                "daYun": "戊申",
                "ganZhi": "丁亥",
                "open": 84,
                "close": 78,
                "high": 86,
                "low": 72,
                "score": 78,
                "reason": "食伤生财，健康平稳，心态乐观"
            },
            {
                "age": 76,
                "year": 2068,
                "daYun": "戊申",
                "ganZhi": "戊子",
                "open": 78,
                "close": 73,
                "high": 80,
                "low": 67,
                "score": 73,
                "reason": "印星旺地，回忆往事，精神慰藉"
            },
            {
                "age": 77,
                "year": 2069,
                "daYun": "戊申",
                "ganZhi": "己丑",
                "open": 73,
                "close": 77,
                "high": 82,
                "low": 69,
                "score": 77,
                "reason": "正财旺地，理财稳健，生活无忧"
            },
            {
                "age": 78,
                "year": 2070,
                "daYun": "戊申",
                "ganZhi": "庚寅",
                "open": 77,
                "close": 72,
                "high": 79,
                "low": 66,
                "score": 72,
                "reason": "偏财透干，小财入库，防诈骗"
            },
            {
                "age": 79,
                "year": 2071,
                "daYun": "丁未",
                "ganZhi": "辛卯",
                "open": 72,
                "close": 76,
                "high": 81,
                "low": 68,
                "score": 76,
                "reason": "食神制杀，心境平和，生活安逸"
            },
            {
                "age": 80,
                "year": 2072,
                "daYun": "丁未",
                "ganZhi": "壬辰",
                "open": 76,
                "close": 71,
                "high": 78,
                "low": 65,
                "score": 71,
                "reason": "印星生身，健康下滑，子女照料"
            },
            {
                "age": 81,
                "year": 2073,
                "daYun": "丁未",
                "ganZhi": "癸巳",
                "open": 71,
                "close": 75,
                "high": 80,
                "low": 67,
                "score": 75,
                "reason": "伤官生财，兴趣培养，精神愉悦"
            },
            {
                "age": 82,
                "year": 2074,
                "daYun": "丁未",
                "ganZhi": "甲午",
                "open": 75,
                "close": 79,
                "high": 84,
                "low": 71,
                "score": 79,
                "reason": "食神旺地，饮食调理，健康改善"
            },
            {
                "age": 83,
                "year": 2075,
                "daYun": "丁未",
                "ganZhi": "乙未",
                "open": 79,
                "close": 74,
                "high": 81,
                "low": 68,
                "score": 74,
                "reason": "比肩夺财，亲友往来，防破财"
            },
            {
                "age": 84,
                "year": 2076,
                "daYun": "丁未",
                "ganZhi": "丙申",
                "open": 74,
                "close": 78,
                "high": 83,
                "low": 70,
                "score": 78,
                "reason": "偏财透干，意外惊喜，生活多彩"
            },
            {
                "age": 85,
                "year": 2077,
                "daYun": "丁未",
                "ganZhi": "丁酉",
                "open": 78,
                "close": 73,
                "high": 80,
                "low": 67,
                "score": 73,
                "reason": "七杀透干，小病小痛，及时调理"
            },
            {
                "age": 86,
                "year": 2078,
                "daYun": "丁未",
                "ganZhi": "戊戌",
                "open": 73,
                "close": 77,
                "high": 82,
                "low": 69,
                "score": 77,
                "reason": "正财旺地，理财有道，晚年富足"
            },
            {
                "age": 87,
                "year": 2079,
                "daYun": "丁未",
                "ganZhi": "己亥",
                "open": 77,
                "close": 72,
                "high": 79,
                "low": 66,
                "score": 72,
                "reason": "伤官生财，精神衰退，静养为宜"
            },
            {
                "age": 88,
                "year": 2080,
                "daYun": "丁未",
                "ganZhi": "庚子",
                "open": 72,
                "close": 68,
                "high": 74,
                "low": 63,
                "score": 68,
                "reason": "印星生杀，健康波动，家人陪伴"
            },
            {
                "age": 89,
                "year": 2081,
                "daYun": "丙午",
                "ganZhi": "辛丑",
                "open": 68,
                "close": 72,
                "high": 77,
                "low": 64,
                "score": 72,
                "reason": "食神生财，饮食调理，心境平和"
            },
            {
                "age": 90,
                "year": 2082,
                "daYun": "丙午",
                "ganZhi": "壬寅",
                "open": 72,
                "close": 67,
                "high": 74,
                "low": 62,
                "score": 67,
                "reason": "比肩夺财，人际减少，生活简单"
            },
            {
                "age": 91,
                "year": 2083,
                "daYun": "丙午",
                "ganZhi": "癸卯",
                "open": 67,
                "close": 71,
                "high": 76,
                "low": 63,
                "score": 71,
                "reason": "印星生身，贵人相助，健康平稳"
            },
            {
                "age": 92,
                "year": 2084,
                "daYun": "丙午",
                "ganZhi": "甲辰",
                "open": 71,
                "close": 75,
                "high": 80,
                "low": 67,
                "score": 75,
                "reason": "食神制杀，心态豁达，安享天伦"
            },
            {
                "age": 93,
                "year": 2085,
                "daYun": "丙午",
                "ganZhi": "乙巳",
                "open": 75,
                "close": 70,
                "high": 77,
                "low": 65,
                "score": 70,
                "reason": "伤官生财，兴趣不减，精神寄托"
            },
            {
                "age": 94,
                "year": 2086,
                "daYun": "丙午",
                "ganZhi": "丙午",
                "open": 70,
                "close": 74,
                "high": 79,
                "low": 66,
                "score": 74,
                "reason": "食伤旺地，子孙绕膝，尽享天伦"
            },
            {
                "age": 95,
                "year": 2087,
                "daYun": "丙午",
                "ganZhi": "丁未",
                "open": 74,
                "close": 69,
                "high": 76,
                "low": 64,
                "score": 69,
                "reason": "食神生财，健康下滑，子女孝顺"
            },
            {
                "age": 96,
                "year": 2088,
                "daYun": "丙午",
                "ganZhi": "戊申",
                "open": 69,
                "close": 73,
                "high": 78,
                "low": 65,
                "score": 73,
                "reason": "偏财透干，小财入库，生活无忧"
            },
            {
                "age": 97,
                "year": 2089,
                "daYun": "丙午",
                "ganZhi": "己酉",
                "open": 73,
                "close": 68,
                "high": 75,
                "low": 62,
                "score": 68,
                "reason": "正财透干，理财保守，安度晚年"
            },
            {
                "age": 98,
                "year": 2090,
                "daYun": "丙午",
                "ganZhi": "庚戌",
                "open": 68,
                "close": 64,
                "high": 70,
                "low": 58,
                "score": 64,
                "reason": "七杀透干，健康衰退，需人照料"
            },
            {
                "age": 99,
                "year": 2091,
                "daYun": "乙巳",
                "ganZhi": "辛亥",
                "open": 64,
                "close": 60,
                "high": 66,
                "low": 55,
                "score": 60,
                "reason": "伤官驾杀，心境平和，坦然面对"
            },
            {
                "age": 100,
                "year": 2092,
                "daYun": "乙巳",
                "ganZhi": "壬子",
                "open": 60,
                "close": 55,
                "high": 62,
                "low": 50,
                "score": 55,
                "reason": "印星旺地，一生圆满，安详平和"
            }
        ]
    }


    const analysisResult = {
      analysis: inputValue
    }
      
    // 保存到全局数据
    getApp().globalData.analysisResult = analysisResult;
    
    // 跳转到结果页
    wx.navigateTo({
      url: '/pages/result/result'
    });
    
  }
});