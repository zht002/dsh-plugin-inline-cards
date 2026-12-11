import { LlmAdapter } from '@deepseek-ai/dsh-llm';
export const name = 'inline-card-fixture';
export const inject = ['llm'];
const document = { title: 'Fixture card', widgets: [{ type: 'radio', id: 'plan', label: 'Plan', options: ['Fixture option'] }] };
const fence = (name, content) => ['\x60\x60\x60'+name,typeof content==='string'?content:JSON.stringify(content),'\x60\x60\x60'].join('\n');
const response = [
  'Start of fixture reply.',fence('card',document),fence('card',document),
  fence('chart',{title:'Fixture chart',labels:['One','Two'],values:[-2,3]}),
  fence('flow','A: Fixture flow node\nA -> B'),
  fence('mermaid','flowchart TD\nA[Fixture mermaid node] --> B[Done]'),
  fence('tree','fixture-root/\n  item'),
  fence('tabs','== Fixture tab\nPanel contents'),
  fence('timeline','09:00 | Fixture event | ok'),
  fence('callout','tip: Fixture callout\nTip body'),
  fence('data',{title:'Fixture data',columns:['Key'],rows:[['Value']]}),
  fence('grid',{title:'Fixture grid',columns:3,children:['Fixture grid content','Other grid cell','Third grid cell','Fourth grid cell']}),
  fence('row',{children:['Fixture left','Fixture right']}),
  fence('column',{children:['Fixture top','Fixture bottom']}),
  fence('accordion',{children:[{title:'Fixture accordion',text:'Fixture expanded details'}]}),
  fence('carousel',{title:'Fixture carousel',children:['Fixture first page','Fixture second page']}),
  fence('card-group',{theme:'dark',children:[{title:'Fixture first card',text:'Card body'},{title:'Fixture second card',text:'Other body'}]}),
  fence('divider',{}),fence('spacer',{size:24}),
  fence('metric',{label:'Fixture metric',value:42}),
  fence('architecture',{title:'Fixture architecture',nodes:['one','two'],edges:[['one','two','next']]}),
  fence('yaml','fixture: Fixture YAML item'),
  fence('image',{src:'https://example.com/image.png',title:'Fixture demo image'}),
  fence('video',{src:'https://example.com/video.mp4',title:'Fixture demo video'}),
  fence('audio',{src:'https://example.com/audio.mp3',title:'Fixture demo audio'}),
  fence('media',{src:'https://example.com/generic.png',title:'Fixture demo generic'}),
  fence('media',{src:'https://media-fixture.invalid/sample.png',title:'Fixture media image'}),
  fence('video',{src:'https://media-fixture.invalid/sample.webm',title:'Fixture media video'}),
  fence('audio',{src:'https://media-fixture.invalid/sample.wav',title:'Fixture media audio'}),
  'End of fixture reply.',
].join('\n\n');
class Fixture extends LlmAdapter {
  async listModels() { return [{ provider: 'inline-offline', id: 'fixture', name: 'Inline offline fixture' }]; }
  async *stream(options) {
    options.signal?.throwIfAborted();
    const prompt=JSON.stringify([options.system,options.messages.filter(message=>message.role==='system')]);
    const next=(prompt.match(/普通 Markdown 优先/g) ?? []).length;
    const legacy=(prompt.match(/只此 8 个标记生效/g) ?? []).length;
    const text = options.purpose ? 'Inline offline fixture'
      : response + '\n\nFixture prompt sections: '+legacy+' legacy, '+next+' next.';
    yield { type: 'block-start', index: 0, blockType: 'text' };
    for (let i = 0; i < text.length; i += 31) yield { type: 'text-delta', index: 0, text: text.slice(i, i + 31) };
    yield { type: 'block-end', index: 0, block: { type: 'text', text } };
    yield { type: 'finish', reason: { kind: 'stop' } };
  }
}
export function apply(ctx) { ctx.llm.registerAdapter(['inline-offline'], new Fixture()); }

