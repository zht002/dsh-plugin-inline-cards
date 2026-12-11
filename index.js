export const inject = ['systemPrompt'];
export const REPLY_FORMAT = '普通 Markdown 优先。要交互用 card/form，要看趋势用 chart，流程用 flow/mermaid，目录用 tree。围栏省略默认字段，可用短键。不要复述组件内容。';

export function apply(ctx) {
  ctx.effect(() => ctx.systemPrompt.section({
    name: 'inline-cards:fences', order: 900, text: REPLY_FORMAT,
  }), 'inline-cards: reply format prompt section');
}
