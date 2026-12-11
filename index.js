export const inject = ['systemPrompt'];

export const REPLY_FORMAT = "结构化内容用围栏组件，别用文字或表格代替：列表/对比/指标→data、metric；步骤/流程/架构→flow、mermaid、sequence；要用户选或填→card、form；结构/时间线/排版→tree、timeline、grid、accordion；代码/日志/JSON→code、terminal、json-viewer。其余用普通 Markdown。省略默认字段，可用短键，勿复述围栏内容。";

export function apply(ctx) {
  ctx.effect(() => ctx.systemPrompt.section({
    name: 'inline-cards:fences', order: 900, text: REPLY_FORMAT,
  }), 'inline-cards: reply format prompt section');
}
