import { LlmAdapter } from '@deepseek-ai/dsh-llm';
export const name = 'inline-card-fixture';
export const inject = ['llm'];
const document = { title: 'Fixture card', widgets: [{ type: 'radio', id: 'plan', label: 'Plan', options: ['Fixture option'] }] };
const response = ['Start of fixture reply.', '', '\x60\x60\x60card', JSON.stringify(document), '\x60\x60\x60', '', 'End of fixture reply.'].join('\n');
class Fixture extends LlmAdapter {
  async listModels() { return [{ provider: 'inline-offline', id: 'fixture', name: 'Inline offline fixture' }]; }
  async *stream(options) {
    options.signal?.throwIfAborted();
    const text = options.purpose ? 'Inline offline fixture' : response;
    yield { type: 'block-start', index: 0, blockType: 'text' };
    for (let i = 0; i < text.length; i += 31) yield { type: 'text-delta', index: 0, text: text.slice(i, i + 31) };
    yield { type: 'block-end', index: 0, block: { type: 'text', text } };
    yield { type: 'finish', reason: { kind: 'stop' } };
  }
}
export function apply(ctx) { ctx.llm.registerAdapter(['inline-offline'], new Fixture()); }

