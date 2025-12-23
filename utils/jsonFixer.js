const JSONRepair = {
  // 检查并修复 JSON 字符串
  fix: function(str) {
    if (typeof str !== 'string') return str;
    
    let jsonStr = str.trim();
    
    // 1. 基本清洗：去掉 Markdown 标签
    jsonStr = jsonStr.replace(/^```json\s?/, '').replace(/\s?```$/, '');

    // 2. 栈检查法：自动配对括号，剔除末尾多余部分
    let stack = [];
    let lastValidIndex = 0;
    let isInsideString = false;

    for (let i = 0; i < jsonStr.length; i++) {
      let char = jsonStr[i];
      
      // 处理字符串内部，跳过引号内的括号
      if (char === '"' && jsonStr[i - 1] !== '\\') {
        isInsideString = !isInsideString;
      }

      if (!isInsideString) {
        if (char === '{' || char === '[') {
          stack.push(char);
        } else if (char === '}' || char === ']') {
          let top = stack[stack.length - 1];
          if ((char === '}' && top === '{') || (char === ']' && top === '[')) {
            stack.pop();
            // 每当栈空，说明这是一个完整的合法 JSON 闭合点
            if (stack.length === 0) {
              lastValidIndex = i;
            }
          } else {
            // 发现不匹配的右括号，说明这里开始出错了
            console.warn(`检测到冗余闭合符 "${char}" 位数：${i}`);
            // 如果此时栈已经空了，说明这个右括号是多余的，直接截断
            if (stack.length === 0) {
              return jsonStr.substring(0, i); 
            }
          }
        }
      }
    }

    // 3. 处理截断情况：如果循环结束栈不为空，说明少写了括号
    if (stack.length > 0) {
      console.warn("JSON 被截断，尝试补齐末尾括号:", stack);
      while (stack.length > 0) {
        let top = stack.pop();
        jsonStr += (top === '{' ? '}' : ']');
      }
    } else {
      // 4. 处理多余情况：如果循环结束多了字符（如你遇到的多一个 }）
      jsonStr = jsonStr.substring(0, lastValidIndex + 1);
    }

    return jsonStr;
  }
};

module.exports = {
  JSONRepair
};