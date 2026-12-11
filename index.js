import fs from 'node:fs';
import path from 'node:path';

const SECTION_NAME = 'inline-cards:fences';

const REPLY_FORMAT = [
  "结构化内容用围栏；只此 8 个标记生效：card(交互表单) chart flow mermaid tree tabs timeline callout，其余围栏按代码块显示。",
  "省钱写法：能用 data 表表达就别用 card；单个数值直接写文字；围栏里省略默认字段；正文不要复述围栏里已有的内容。",
  "图内联 ![说明](C:/绝对路径)；改完文件把关键内容贴进回复，不要只留「已编辑 +N」卡片。",
].join('\n');

/** Host half: contributes the fence usage rule to the system prompt. */
export function apply(ctx) {
  ctx.effect(
    () => {
      try {
        return ctx.systemPrompt.section({ name: SECTION_NAME, order: 900, text: REPLY_FORMAT });
      } catch (e) {
        return () => {};
      }
    },
    'inline-cards: reply format prompt section',
  );
}
