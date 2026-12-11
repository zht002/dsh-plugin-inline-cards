import { expandAliases } from './parser.js';
import { LIMITS, isDate, isRecord, isSafeKey } from './security.js';

export const additionalFields = ['checkbox','switch','select','dropdown','date','number','textarea','button'];

export const widgetTypes = new Set(['radio', 'multi', 'slider', 'text', 'metric', 'progress', 'badge', ...additionalFields]);
const cardFields = ['title', 'subtitle', 'steps', 'widgets', 'theme'];
const stepFields = ['title', 'text', 'widgets'];
const widgetFields = ['type','id','label','options','unit','digits','bind','placeholder','max','min','step','value','columns','rows','multiline','inputType','text','sensitive','required'];
const pick = (obj, fields) => Object.fromEntries(fields.filter(key => Object.hasOwn(obj, key)).map(key => [key, obj[key]]));
const text = (value, field) => {
  if (value != null && typeof value !== 'string') throw Error(field + ' 必须是文本');
};

function widgets(value) {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw Error('widgets 必须是数组');
  if (value.length > LIMITS.cardWidgets) throw Error('card 控件过多');
  return value.map((raw, index) => {
    if (!isRecord(raw)) throw Error('第 ' + (index + 1) + ' 个控件必须是对象');
    const item = pick(expandAliases(raw), widgetFields);
    if (!widgetTypes.has(item.type)) throw Error('未知控件类型');
    if (item.id !== undefined && !isSafeKey(item.id)) throw Error('无效控件 ID');
    for (const key of ['label', 'placeholder', 'unit']) text(item[key], key);
    if (item.options !== undefined && (!Array.isArray(item.options) || item.options.length > 100)) throw Error('选项必须为最多 100 项的数组');
    if (Array.isArray(item.options)) for (const option of item.options) {
      const scalar = v => typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean';
      if (!scalar(option) && (!isRecord(option) || !scalar(option.value ?? option.label) || (option.label !== undefined && !scalar(option.label)))) throw Error('选项格式无效');
    }
    if (['checkbox','switch'].includes(item.type) && item.value !== undefined && typeof item.value !== 'boolean') throw Error('开关默认值必须是布尔值');
    if (item.type === 'button' && item.value !== undefined) throw Error('本地重置按钮不接受 value');
    if (['number','slider'].includes(item.type)) for(const key of ['min','max','step','value']) {
      if (item[key] !== undefined && !Number.isFinite(item[key])) throw Error('数值控件参数必须是有限数值');
    }
    if (item.type === 'number' && ((item.step ?? 1) <= 0 || (item.min ?? -Infinity) > (item.max ?? Infinity))) throw Error('数值范围无效');
    if (item.type === 'slider' && ((item.step ?? 1) <= 0 || (item.min ?? 0) > (item.max ?? 100))) throw Error('滑块范围无效');
    if (item.type === 'date') {
      for (const key of ['min','max','value']) {
        if (item[key] !== undefined && item[key] !== '' && !isDate(item[key])) throw Error('日期格式无效');
      }
      if (item.min && item.max && item.min > item.max) throw Error('日期范围无效');
    }
    if (item.required !== undefined && typeof item.required !== 'boolean') throw Error('required 必须是布尔值');
    return item;
  });
}

export function validateCard(data) {
  if (!isRecord(data)) throw Error('card 围栏里不是合法 JSON');
  const card = pick(data, cardFields);
  text(card.title, 'title'); text(card.subtitle, 'subtitle');
  if (card.steps !== undefined && !Array.isArray(card.steps)) throw Error('steps 必须是数组');
  if (card.steps?.length > LIMITS.cardSteps) throw Error('card 步数超限');
  if (card.steps?.length) {
    let total = 0;
    card.steps = card.steps.map(step => {
      if (!isRecord(step)) throw Error('步骤必须是对象');
      const item = pick(expandAliases(step), stepFields);
      text(item.title, 'title'); text(item.text, 'text');
      item.widgets = widgets(item.widgets);
      total += item.widgets.length;
      return item;
    });
    // widgets() 是逐步校验的，上限必须在这里按总数再判一次，否则 20 步 × 30 会放行 600 个。
    if (total > LIMITS.cardWidgets) throw Error('card 控件过多');
  } else card.widgets = widgets(card.widgets);
  return card;
}

