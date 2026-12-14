// Move Reasoning & Technique Tags Taxonomy

export const REASON_TAGS = [
  { id: 'corner', label: '占角/守角', short: '占角', hint: '开局优先占据角部实地或稳固角地' },
  { id: 'territory', label: '围空扩张', short: '围空', hint: '扩大己方领地或拆边连片' },
  { id: 'attack', label: '进攻压迫', short: '进攻', hint: '攻击对方孤棋并借势取利' },
  { id: 'defend', label: '补强做活', short: '补强', hint: '补断、长气或做两眼防被攻' },
  { id: 'connect', label: '联络断点', short: '联络', hint: '把孤立己方棋块连成一体' },
  { id: 'capture', label: '吃子获利', short: '吃子', hint: '追杀或直接提取对方弱子' },
  { id: 'invade', label: '打入消空', short: '打入', hint: '深入或浅消对方大模样' },
  { id: 'endgame', label: '官子收束', short: '官子', hint: '收官阶段争夺先手边界目数' }
];

export const METHOD_TAGS = [
  { id: 'approach', label: '挂角/守角', short: '挂角' },
  { id: 'extension', label: '拆边/逼住', short: '拆边' },
  { id: 'atari', label: '叫吃/打吃', short: '打吃' },
  { id: 'ladder', label: '征子/枷吃', short: '征枷' },
  { id: 'cut', label: '分断/跨断', short: '分断' },
  { id: 'connect_shape', label: '尖/虎/跳连', short: '联络形' },
  { id: 'eye_make', label: '做眼/破眼', short: '眼位' },
  { id: 'throw_in', label: '扑/倒扑', short: '扑吃' },
  { id: 'hane', label: '扳/长/挡', short: '扳挡' },
  { id: 'probe', label: '试探/打入', short: '试探' }
];

const REASON_MAP = new Map(REASON_TAGS.map((t) => [t.id, t]));
const METHOD_MAP = new Map(METHOD_TAGS.map((t) => [t.id, t]));

export function getReasonTag(id) {
  return REASON_MAP.get(id) || null;
}

export function getMethodTag(id) {
  return METHOD_MAP.get(id) || null;
}

export function getReasonLabel(id) {
  return REASON_MAP.get(id)?.label || '未记录';
}

export function getMethodLabel(id) {
  return METHOD_MAP.get(id)?.label || '未记录';
}
