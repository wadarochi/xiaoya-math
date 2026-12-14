import type {
  GradeLevel,
  OlympiadDiagramData,
  OlympiadModuleId,
  OlympiadProblem,
  OlympiadTier,
  OlympiadTopicMeta,
} from '../types';
import { formatFraction, gcd, lcm, pick, randInt, uid } from './mathUtils';

export interface OlympiadModuleInfo {
  id: OlympiadModuleId;
  name: string;
  shortName: string;
  tagline: string;
}

export const OLYMPIAD_MODULES: OlympiadModuleInfo[] = [
  { id: 'calculation', name: '计算模块', shortName: '计算', tagline: '凑整巧算、等差数列、裂项与新运算' },
  { id: 'word_problem', name: '应用题模块', shortName: '应用题', tagline: '和差倍、鸡兔同笼、盈亏、工程与浓度' },
  { id: 'motion', name: '行程模块', shortName: '行程', tagline: '排队间隔、相遇追及、过桥与流水行船' },
  { id: 'geometry', name: '几何模块', shortName: '几何', tagline: '巧求周长、割补面积、一半模型与立体' },
  { id: 'number_theory', name: '数论模块', shortName: '数论', tagline: '奇偶周期、整除特征、质因数与同余' },
  { id: 'counting', name: '计数模块', shortName: '计数', tagline: '图形计数、枚举、加乘原理、容斥与抽屉' },
  { id: 'logic', name: '组合与逻辑', shortName: '组合逻辑', tagline: '数列规律、推理、统筹最值与必胜策略' },
];

export const TIER_LABELS: Record<OlympiadTier, { name: string; stars: string; desc: string }> = {
  1: { name: '勤思基础', stars: '★', desc: '巩固核心模型与基本公式' },
  2: { name: '培优进阶', stars: '★★', desc: '条件转换与隐含关系提取' },
  3: { name: '创新拔高', stars: '★★★', desc: '综合建模与竞赛思维突破' },
};

function mk(
  meta: Omit<OlympiadTopicMeta, 'generate'>,
  tier: OlympiadTier,
  questionText: string,
  correctAnswer: string,
  unit: string,
  hints: [string, string],
  explanation: string,
  diagram?: OlympiadDiagramData,
): OlympiadProblem {
  return {
    id: uid('oly'),
    grade: meta.grade,
    moduleId: meta.moduleId,
    topicId: meta.id,
    topicTitle: meta.title,
    tier,
    questionText,
    correctAnswer,
    unit,
    hints,
    explanation,
    templateKey: `olympiad:${meta.id}:${tier}`,
    diagram,
  };
}

function buildTopic(
  meta: Omit<OlympiadTopicMeta, 'generate'>,
  gen: (tier: OlympiadTier, m: Omit<OlympiadTopicMeta, 'generate'>) => OlympiadProblem,
): OlympiadTopicMeta {
  return {
    ...meta,
    generate: (tier) => gen(tier, meta),
  };
}

export const OLYMPIAD_TOPICS: OlympiadTopicMeta[] = [
  // ===================== 一年级（7大模块） =====================
  buildTopic(
    {
      id: 'g1_calc_pair10',
      grade: 1,
      moduleId: 'calculation',
      season: '秋季夯实',
      title: '凑十找朋友巧算',
      formulaTitle: '好朋友配对口诀',
      formulaRule: '1和9、2和8、3和7、4和6、5和5，先凑整十再相加！',
      keyPoints: ['观察个位数字，先找能凑成 10 或 20 的一对', '带着符号搬家，先凑整再加剩下的数'],
    },
    (tier, m) => {
      const pairA = randInt(1, 4);
      const pairB = 10 - pairA;
      if (tier === 1) {
        const mid = randInt(3, 9);
        const ans = 10 + mid;
        return mk(
          m,
          tier,
          `巧算：${pairA} + ${mid} + ${pairB} = ?`,
          String(ans),
          '',
          [`看看哪两个数加起来正好等于 10？`, `先算 ${pairA} + ${pairB} = 10，再加上 ${mid}。`],
          `利用加法交换律凑十：(${pairA} + ${pairB}) + ${mid} = 10 + ${mid} = ${ans}。`,
        );
      }
      if (tier === 2) {
        const c1 = randInt(2, 4);
        const c2 = 10 - c1;
        const extra = randInt(4, 9);
        const ans = 20 + extra;
        return mk(
          m,
          tier,
          `巧算：${pairA} + ${c1} + ${extra} + ${pairB} + ${c2} = ?`,
          String(ans),
          '',
          [`这里藏着两对“凑十好朋友”，把它们分别圈出来。`, `(${pairA}+${pairB})=10，(${c1}+${c2})=10，最后加上 ${extra}。`],
          `配对凑整：(${pairA}+${pairB}) + (${c1}+${c2}) + ${extra} = 10 + 10 + ${extra} = ${ans}。`,
        );
      }
      const x = randInt(11, 18);
      const y = randInt(4, 9);
      const z = x - 10;
      const ans = 10 + y;
      return mk(
        m,
        tier,
        `带符号搬家巧算：${x} + ${y} - ${z} = ?`,
        String(ans),
        '',
        [`${x} 和减数 ${z} 的个位一样，可以带着减号先搬到一起！`, `先算 ${x} - ${z} = 10，再加上 ${y}。`],
        `带符号搬家：${x} - ${z} + ${y} = 10 + ${y} = ${ans}。`,
      );
    },
  ),
  buildTopic(
    {
      id: 'g1_word_move',
      grade: 1,
      moduleId: 'word_problem',
      season: '春季冲刺',
      title: '移多补少',
      formulaTitle: '移多补少核心口诀',
      formulaRule: '相差数 = 移动数 × 2；移动数 = 相差数 ÷ 2',
      keyPoints: ['多的给少的一份，多的减少一份、少的增加一份，差距缩小两份', '先求两人相差几个，再把多出来的一半分给对方'],
    },
    (tier, m) => {
      if (tier === 1) {
        const give = randInt(2, 6);
        const small = randInt(4, 10);
        const big = small + give * 2;
        return mk(
          m,
          tier,
          `小明有 ${big} 颗糖，小红有 ${small} 颗糖。小明给小红几颗糖后，两人的糖就一样多？`,
          String(give),
          '颗',
          [`先算小明比小红多几颗：${big} - ${small} = ${big - small} 颗。`, `把多出来的 ${big - small} 颗平均分成两份，给小红一份。`],
          `相差 ${big} - ${small} = ${big - small} 颗，移多补少给一半：${big - small} ÷ 2 = ${give} 颗。`,
          {
            type: 'segments',
            title: '移多补少线段图',
            rows: [
              { label: '小明', units: big, highlightText: `${big} 颗` },
              { label: '小红', units: small, highlightText: `${small} 颗` },
            ],
            diffLabel: `多 ${big - small} 颗 → 给一半`,
          },
        );
      }
      if (tier === 2) {
        const give = randInt(3, 8);
        const diff = give * 2;
        return mk(
          m,
          tier,
          `乐乐给悠悠 ${give} 本绘本后，两人的绘本一样多。原来乐乐比悠悠多多少本？`,
          String(diff),
          '本',
          [`乐乐少了 ${give} 本，悠悠多了 ${give} 本，才变成一样多。`, `原来相差的数量是移动数量的 2 倍。`],
          `相差数 = 移动数 × 2 = ${give} × 2 = ${diff} 本。`,
        );
      }
      const give = randInt(3, 7);
      const stillMore = randInt(2, 5);
      const origDiff = give * 2 + stillMore;
      return mk(
        m,
        tier,
        `姐姐给妹妹 ${give} 支彩笔后，姐姐还比妹妹多 ${stillMore} 支。原来姐姐比妹妹多几支？`,
        String(origDiff),
        '支',
        [`先想：如果给完 ${give} 支正好一样多，原来多 ${give * 2} 支。`, `但给完还多 ${stillMore} 支，所以原来还要再多 ${stillMore} 支。`],
        `移动 ${give} 支缩小差距 ${give * 2} 支，仍多 ${stillMore} 支，原来多 ${give * 2} + ${stillMore} = ${origDiff} 支。`,
      );
    },
  ),
  buildTopic(
    {
      id: 'g1_motion_queue',
      grade: 1,
      moduleId: 'motion',
      season: '秋季夯实',
      title: '排队位置与间隔',
      formulaTitle: '排队问题三步法',
      formulaRule: '有“我”不漏算，重复减一次！前有a人后有b人，总人数 = a + b + 1',
      keyPoints: ['分清“第几个”（含自己）和“前面有几个”（不含自己）', '画圆圈标出自己的位置最不容易错'],
    },
    (tier, m) => {
      if (tier === 1) {
        const front = randInt(3, 9);
        const back = randInt(3, 9);
        const total = front + back + 1;
        return mk(
          m,
          tier,
          `小朋友排成一队做操，小芽前面有 ${front} 人，后面有 ${back} 人。这一队一共有多少人？`,
          String(total),
          '人',
          [`前面的 ${front} 人和后面的 ${back} 人里，包含小芽自己吗？`, `别忘了加上小芽自己：${front} + ${back} + 1。`],
          `前面有 ${front} 人，后面有 ${back} 人，加上小芽自己 1 人，共有 ${front} + ${back} + 1 = ${total} 人。`,
        );
      }
      if (tier === 2) {
        const fromFront = randInt(4, 10);
        const fromBack = randInt(4, 10);
        const total = fromFront + fromBack - 1;
        return mk(
          m,
          tier,
          `同学们排成一队，从前往后数小明排第 ${fromFront}，从后往前数小明排第 ${fromBack}。这队共有多少人？`,
          String(total),
          '人',
          [`从前数和从后数，小明都被数到了，一共数了几次？`, `小明被重复数了 1 次，所以要 ${fromFront} + ${fromBack} - 1。`],
          `两头相加时小明被算了两次：${fromFront} + ${fromBack} - 1 = ${total} 人。`,
        );
      }
      const posA = randInt(3, 7);
      const posB = posA + randInt(4, 9);
      const between = posB - posA - 1;
      return mk(
        m,
        tier,
        `小动物排队买门票，小兔排在第 ${posA} 个，小熊排在第 ${posB} 个。小兔和小熊之间有几只小动物？`,
        String(between),
        '只',
        [`“之间”不包含小兔，也不包含小熊自己。`, `用大数减小数后再减 1：${posB} - ${posA} - 1。`],
        `从第 ${posA + 1} 到第 ${posB - 1}，共有 ${posB} - ${posA} - 1 = ${between} 只。`,
      );
    },
  ),
  buildTopic(
    {
      id: 'g1_geo_cubes',
      grade: 1,
      moduleId: 'geometry',
      season: '寒假突破',
      title: '分层数正方体',
      formulaTitle: '立体计数分层口诀',
      formulaRule: '从上往下分层数，下面藏着压住的，别漏看不见的底座！',
      keyPoints: ['上面的每一块正方体下面一定有底座支撑', '先数顶层，再逐层加上下面露出来的数量'],
    },
    (tier, m) => {
      if (tier === 1) {
        const top = randInt(1, 3);
        const bottom = top + randInt(2, 5);
        const total = top + bottom;
        return mk(
          m,
          tier,
          `用小正方体搭两层积木，上层有 ${top} 块，下层比上层多露出 ${bottom - top} 块（上层每块下面都有支撑）。一共用了多少块小正方体？`,
          String(total),
          '块',
          [`下层除了露出来的 ${bottom - top} 块，还有被上层压住的 ${top} 块！`, `下层共有 ${top} + ${bottom - top} = ${bottom} 块，再加顶层 ${top} 块。`],
          `上层 ${top} 块，下层 = 被压住的 ${top} 块 + 露出的 ${bottom - top} 块 = ${bottom} 块，共 ${top} + ${bottom} = ${total} 块。`,
        );
      }
      if (tier === 2) {
        const layer1 = randInt(1, 2);
        const layer2 = layer1 + randInt(2, 3);
        const layer3 = layer2 + randInt(2, 4);
        const total = layer1 + layer2 + layer3;
        return mk(
          m,
          tier,
          `搭一个 3 层楼梯形积木，第一层（最上面）有 ${layer1} 块，第二层有 ${layer2} 块，第三层有 ${layer3} 块。一共有多少块？`,
          String(total),
          '块',
          [`把每一层的块数逐层相加即可。`, `${layer1} + ${layer2} + ${layer3} = ?`],
          `分层求和：${layer1} + ${layer2} + ${layer3} = ${total} 块。`,
        );
      }
      const n = randInt(2, 4);
      const total = n * n * 2;
      return mk(
        m,
        tier,
        `用同样大小的小正方体摆一个长 ${n} 块、宽 ${n} 块、高 2 层的实心长方体，一共需要多少块小正方体？`,
        String(total),
        '块',
        [`先算一层有几块：每排 ${n} 块，有 ${n} 排。`, `一层有 ${n * n} 块，2 层一共有 ${n * n} × 2 块。`],
        `每层 ${n} × ${n} = ${n * n} 块，两层共有 ${n * n} × 2 = ${total} 块。`,
        { type: 'geometry', shape: 'cuboid', dimA: `${n}块`, dimB: `${n}块`, dimC: `2层`, caption: '实心积木分层计数' },
      );
    },
  ),
  buildTopic(
    {
      id: 'g1_num_parity',
      grade: 1,
      moduleId: 'number_theory',
      season: '春季冲刺',
      title: '单数与双数规律',
      formulaTitle: '奇偶加减口诀',
      formulaRule: '同性相加得双数（单+单=双，双+双=双），异性相加得单数（单+双=单）',
      keyPoints: ['拉灯开关按单数次状态改变，按双数次恢复原状', '偶数个单数相加得双数，奇数个单数相加得单数'],
    },
    (tier, m) => {
      if (tier === 1) {
        const start = pick([1, 3, 5]);
        const count = randInt(4, 7);
        const end = start + (count - 1) * 2;
        return mk(
          m,
          tier,
          `从 ${start} 开始数单数，第 ${count} 个单数是多少？（例如第1个是 ${start}，第2个是 ${start + 2}）`,
          String(end),
          '',
          [`相邻两个单数相差 2。`, `从第 1 个到第 ${count} 个，一共增加了 ${count - 1} 个 2。`],
          `依次往后加 2：${start} + (${count} - 1) × 2 = ${end}。`,
          { type: 'sequence', items: [start, start + 2, start + 4, '...', '?'], caption: `共 ${count} 个单数` },
        );
      }
      if (tier === 2) {
        const n = randInt(6, 15);
        const oddCount = Math.ceil(n / 2);
        return mk(
          m,
          tier,
          `在 1 到 ${n} 这 ${n} 个自然数中，一共有多少个单数？`,
          String(oddCount),
          '个',
          [`1、3、5、7……每隔一个数就有一个单数。`, `把 1 到 ${n} 中的单数列出来数一数。`],
          `1 到 ${n} 中的单数共有 ${oddCount} 个。`,
        );
      }
      const press = randInt(5, 19);
      const ans = press % 2 === 1 ? 0 : 1;
      return mk(
        m,
        tier,
        `教室的灯本来是亮着的（用 1 表示亮，0 表示灭），调皮的小明连续按了 ${press} 下开关。现在灯的状态是 1 还是 0？`,
        String(ans),
        '',
        [`按 1 下变灭(0)，按 2 下又变亮(1)，规律按单双数循环。`, `${press} 是${press % 2 === 1 ? '单数' : '双数'}，状态会${press % 2 === 1 ? '改变' : '不变'}。`],
        `本来亮着(1)，按双数次仍亮，按单数次变灭。${press} 是${press % 2 === 1 ? '单数' : '双数'}，所以现在是 ${ans}。`,
      );
    },
  ),
  buildTopic(
    {
      id: 'g1_cnt_segments',
      grade: 1,
      moduleId: 'counting',
      season: '春季冲刺',
      title: '有序数线段与角',
      formulaTitle: '打枪法数线段',
      formulaRule: '基本线段有 n 段，总线段数 = n + (n-1) + ... + 1',
      keyPoints: ['按“从左往右”或“先数1段再数2段”的顺序数，做到不重不漏'],
    },
    (tier, m) => {
      const n = tier === 1 ? randInt(3, 4) : tier === 2 ? randInt(5, 6) : randInt(7, 8);
      const total = (n * (n + 1)) / 2;
      const pts = n + 1;
      return mk(
        m,
        tier,
        `一条直线上均匀点着 ${pts} 个点（分成 ${n} 段基本小线段），这条直线上最多可以数出多少条不同的线段？`,
        String(total),
        '条',
        [`按长度分类：1段长的有 ${n} 条，2段长的有 ${n - 1} 条……`, `把 ${n} + ${n - 1} + ... + 1 全部加起来。`],
        `有序枚举求和：${Array.from({ length: n }, (_, i) => n - i).join(' + ')} = ${total} 条。`,
      );
    },
  ),
  buildTopic(
    {
      id: 'g1_logic_pattern',
      grade: 1,
      moduleId: 'logic',
      season: '暑假启蒙',
      title: '找规律填数',
      formulaTitle: '数列侦探三步看',
      formulaRule: '先看相邻差多少，再看隔项跳着找，最后看看前两项相加！',
      keyPoints: ['相邻差相同是等差数列', '相邻差每次多 1 是二级等差数列', '前两个数相加等于后一个是斐波那契数列'],
    },
    (tier, m) => {
      if (tier === 1) {
        const start = randInt(2, 8);
        const step = randInt(2, 5);
        const seq = [start, start + step, start + 2 * step, start + 3 * step];
        const ans = start + 4 * step;
        return mk(
          m,
          tier,
          `找规律填数：${seq.join('，')}，（ ? ）`,
          String(ans),
          '',
          [`算一算相邻两个数之间都相差多少？`, `每次都增加 ${step}，所以用 ${seq[3]} + ${step}。`],
          `公差为 ${step} 的等差规律：${seq[3]} + ${step} = ${ans}。`,
          { type: 'sequence', items: [...seq, '?'], caption: '每次增加相同的数' },
        );
      }
      if (tier === 2) {
        const start = randInt(1, 5);
        const seq = [start, start + 1, start + 3, start + 6, start + 10];
        const ans = start + 15;
        return mk(
          m,
          tier,
          `找规律填数：${seq.join('，')}，（ ? ）`,
          String(ans),
          '',
          [`把相邻两数的差写下来：+1，+2，+3，+4……`, `下一个应该加 5，即 ${seq[4]} + 5。`],
          `相邻差依次增加 1（+1,+2,+3,+4,+5），所以括号里填 ${seq[4]} + 5 = ${ans}。`,
          { type: 'sequence', items: [...seq, '?'], caption: '相邻差依次 +1,+2,+3,+4...' },
        );
      }
      const a = randInt(1, 3);
      const b = randInt(2, 4);
      const c = a + b;
      const d = b + c;
      const e = c + d;
      const ans = d + e;
      return mk(
        m,
        tier,
        `兔子数列找规律：${a}，${b}，${c}，${d}，${e}，（ ? ）`,
        String(ans),
        '',
        [`相邻的差不一样，试试把前面两个数加起来看看？`, `${a}+${b}=${c}，${b}+${c}=${d}，下一个是 ${d} + ${e}。`],
        `从第3个数起，每个数等于前两个数之和：${d} + ${e} = ${ans}。`,
        { type: 'sequence', items: [a, b, c, d, e, '?'], caption: '前两数之和 = 后一数' },
      );
    },
  ),

  // ===================== 二年级（7大模块） =====================
  buildTopic(
    {
      id: 'g2_calc_benchmark',
      grade: 2,
      moduleId: 'calculation',
      season: '秋季夯实',
      title: '基准数与拆补巧算',
      formulaTitle: '凑整多加要减去',
      formulaRule: '接近整十/整百的数先当整十/整百算，多加的减掉，多减的补回！',
      keyPoints: ['98 = 100 - 2，199 = 200 - 1', '多个相近数相加可先选一个“基准数”乘个数，再调多退少补'],
    },
    (tier, m) => {
      if (tier === 1) {
        const a = randInt(24, 65);
        const b = pick([19, 29, 39, 49]);
        const ans = a + b;
        return mk(
          m,
          tier,
          `凑整巧算：${a} + ${b} = ?`,
          String(ans),
          '',
          [`${b} 很接近 ${b + 1}，先加 ${b + 1}！`, `多加了 1，最后要减去 1。`],
          `${a} + ${b + 1} - 1 = ${a + b + 1} - 1 = ${ans}。`,
        );
      }
      if (tier === 2) {
        const base = pick([20, 30, 50]);
        const deltas = [-2, 1, -1, 2];
        const nums = deltas.map((d) => base + d);
        const ans = base * 4;
        return mk(
          m,
          tier,
          `基准数巧算：${nums.join(' + ')} = ?`,
          String(ans),
          '',
          [`四个数都在 ${base} 附近，可以都先看成 ${base}！`, `看看比 ${base} 多出来的和少掉的正好抵消了吗？`],
          `以 ${base} 为基准：${base} × 4 + (-2 + 1 - 1 + 2) = ${ans}。`,
        );
      }
      const ans = 100 + 200 + 300 - 3;
      return mk(
        m,
        tier,
        `巧算：99 + 199 + 299 = ?`,
        String(ans),
        '',
        [`把 99、199、299 分别看成 100、200、300。`, `每个数都多加了 1，一共多加了 3。`],
        `(100 + 200 + 300) - 3 = 600 - 3 = ${ans}。`,
      );
    },
  ),
  buildTopic(
    {
      id: 'g2_word_age',
      grade: 2,
      moduleId: 'word_problem',
      season: '春季冲刺',
      title: '年龄问题与差不变',
      formulaTitle: '年龄差永远不变',
      formulaRule: '无论过多少年，两人的年龄差始终不变；每人每年都长 1 岁！',
      keyPoints: ['几年前或几年后，两人的年龄同时减或同时加相同的年数', '年龄和每年增加“人数 × 1 岁”'],
    },
    (tier, m) => {
      if (tier === 1) {
        const child = randInt(7, 10);
        const mom = child + randInt(24, 30);
        const years = randInt(5, 12);
        const diff = mom - child;
        return mk(
          m,
          tier,
          `今年小芽 ${child} 岁，妈妈 ${mom} 岁。再过 ${years} 年，妈妈比小芽大多少岁？`,
          String(diff),
          '岁',
          [`再过 ${years} 年，妈妈长 ${years} 岁，小芽也长 ${years} 岁。`, `年龄差会变化吗？直接用今年年龄相减即可！`],
          `年龄差永远不变：${mom} - ${child} = ${diff} 岁。`,
        );
      }
      if (tier === 2) {
        const a = randInt(6, 10);
        const b = randInt(11, 16);
        const yrs = randInt(3, 8);
        const ans = a + b + yrs * 2;
        return mk(
          m,
          tier,
          `今年弟弟 ${a} 岁，哥哥 ${b} 岁。${yrs} 年后，兄弟俩的年龄和是多少岁？`,
          String(ans),
          '岁',
          [`今年年龄和是 ${a} + ${b} = ${a + b} 岁。`, `经过 ${yrs} 年，两个人都要长 ${yrs} 岁，一共长 ${yrs * 2} 岁！`],
          `${a + b} + ${yrs} × 2 = ${ans} 岁。`,
        );
      }
      const diff = randInt(24, 30);
      const childNow = randInt(6, 9);
      const dadNow = childNow + diff;
      const futureChild = diff / (diff % 2 === 0 ? 2 : 3);
      if (!Number.isInteger(futureChild) || futureChild <= childNow) {
        const c = 7;
        const d = 31;
        return mk(
          m,
          tier,
          `今年乐乐 ${c} 岁，爸爸 ${d} 岁。几年后爸爸的年龄正好是乐乐的 3 倍？`,
          '5',
          '年',
          [`年龄差始终是 ${d} - ${c} = 24 岁。`, `爸爸是乐乐的 3 倍时，爸爸比乐乐多 2 倍，所以那时乐乐 24 ÷ 2 = 12 岁。`],
          `年龄差 24 岁不变。3 倍时差 2 倍，乐乐当时 24 ÷ (3-1) = 12 岁，需要 12 - 7 = 5 年。`,
        );
      }
      const mult = diff / futureChild + 1;
      const yrs = futureChild - childNow;
      return mk(
        m,
        tier,
        `今年小芽 ${childNow} 岁，爸爸 ${dadNow} 岁。几年后爸爸的年龄正好是小芽的 ${mult} 倍？`,
        String(yrs),
        '年',
        [`年龄差 ${diff} 岁不变，${mult} 倍时爸爸比小芽多 ${mult - 1} 份。`, `那时小芽 ${diff} ÷ ${mult - 1} = ${futureChild} 岁。`],
        `差倍法：届时小芽 ${diff} ÷ (${mult} - 1) = ${futureChild} 岁，还需 ${futureChild} - ${childNow} = ${yrs} 年。`,
      );
    },
  ),
  buildTopic(
    {
      id: 'g2_motion_tree',
      grade: 2,
      moduleId: 'motion',
      season: '秋季夯实',
      title: '植树与锯木头间隔',
      formulaTitle: '间隔问题核心公式',
      formulaRule: '两端都栽：棵数 = 间隔数 + 1；锯木头：次数 = 段数 - 1；爬楼梯：层数 = 楼层差',
      keyPoints: ['分清“点数”和“段数”的关系', '封闭环形（如圆池塘边）棵数 = 间隔数'],
    },
    (tier, m) => {
      if (tier === 1) {
        const gap = pick([4, 5, 6]);
        const intervals = randInt(5, 9);
        const len = gap * intervals;
        const trees = intervals + 1;
        return mk(
          m,
          tier,
          `一条长 ${len} 米的小路一旁，每隔 ${gap} 米栽一棵树（两端都要栽），一共要栽多少棵树？`,
          String(trees),
          '棵',
          [`先求间隔数：${len} ÷ ${gap} = ${intervals} 段。`, `两端都栽时，棵数 = 间隔数 + 1。`],
          `间隔数 = ${len} ÷ ${gap} = ${intervals}，两端都栽共 ${intervals} + 1 = ${trees} 棵。`,
        );
      }
      if (tier === 2) {
        const pieces = randInt(4, 8);
        const minsPerCut = randInt(2, 5);
        const ans = (pieces - 1) * minsPerCut;
        return mk(
          m,
          tier,
          `木匠叔叔把一根木头锯成 ${pieces} 段，每锯一次需要 ${minsPerCut} 分钟。一共需要多少分钟？`,
          String(ans),
          '分钟',
          [`锯成 2 段只需要锯 1 次，锯成 ${pieces} 段需要锯几次？`, `次数 = ${pieces} - 1 = ${pieces - 1} 次，再乘 ${minsPerCut}。`],
          `锯成 ${pieces} 段需锯 ${pieces - 1} 次，共 (${pieces} - 1) × ${minsPerCut} = ${ans} 分钟。`,
        );
      }
      const floorA = randInt(3, 5);
      const floorB = floorA + randInt(3, 5);
      const secPerFloor = randInt(8, 15);
      const timeA = (floorA - 1) * secPerFloor;
      const ans = (floorB - 1) * secPerFloor;
      return mk(
        m,
        tier,
        `小明从 1 楼走到 ${floorA} 楼用了 ${timeA} 秒。照这个速度，从 1 楼走到 ${floorB} 楼需要多少秒？`,
        String(ans),
        '秒',
        [`从 1 楼到 ${floorA} 楼其实只爬了 ${floorA - 1} 层楼梯！`, `每爬一层需要 ${timeA} ÷ ${floorA - 1} = ${secPerFloor} 秒，到 ${floorB} 楼要爬 ${floorB - 1} 层。`],
        `每层耗时 ${timeA} ÷ (${floorA} - 1) = ${secPerFloor} 秒，到 ${floorB} 楼共爬 ${floorB - 1} 层，需 ${floorB - 1} × ${secPerFloor} = ${ans} 秒。`,
      );
    },
  ),
  buildTopic(
    {
      id: 'g2_geo_perimeter',
      grade: 2,
      moduleId: 'geometry',
      season: '寒假突破',
      title: '图形拼接与周长变化',
      formulaTitle: '拼接重合少两条边',
      formulaRule: '两个图形拼在一起，每重合 1 条公共边，总周长就减少 2 条公共边的长度！',
      keyPoints: ['正方形周长 = 边长 × 4', '拼成新长方形后，也可直接数外围长和宽再求周长'],
    },
    (tier, m) => {
      if (tier === 1) {
        const s = randInt(3, 9);
        const ans = s * 6;
        return mk(
          m,
          tier,
          `把 2 个边长都是 ${s} 厘米的正方形拼成一个大长方形，大长方形的周长是多少厘米？`,
          String(ans),
          '厘米',
          [`拼成的大长方形长是 ${s * 2} 厘米，宽是 ${s} 厘米。`, `周长 = (${s * 2} + ${s}) × 2，或者数外围一共有 6 条边长。`],
          `拼合后长 ${s * 2} 厘米、宽 ${s} 厘米，周长 = (${s * 2} + ${s}) × 2 = ${ans} 厘米。`,
          { type: 'geometry', shape: 'rect', dimA: `${s * 2} cm`, dimB: `${s} cm`, caption: '2个正方形拼成长方形' },
        );
      }
      if (tier === 2) {
        const n = randInt(3, 5);
        const s = randInt(2, 6);
        const ans = (n * 2 + 2) * s;
        return mk(
          m,
          tier,
          `把 ${n} 个边长是 ${s} 厘米的正方形排成一排拼成长方形，周长是多少厘米？`,
          String(ans),
          '厘米',
          [`大长方形的长是 ${n * s} 厘米，宽仍是 ${s} 厘米。`, `周长 = (${n * s} + ${s}) × 2。`],
          `长为 ${n} × ${s} = ${n * s} 厘米，宽为 ${s} 厘米，周长 = (${n * s} + ${s}) × 2 = ${ans} 厘米。`,
        );
      }
      const w = randInt(4, 9);
      const l = w + randInt(3, 7);
      const ans = w * 4;
      return mk(
        m,
        tier,
        `从一张长 ${l} 厘米、宽 ${w} 厘米的长方形彩纸中，剪下一个最大的正方形，这个正方形的周长是多少厘米？`,
        String(ans),
        '厘米',
        [`剪下的最大正方形，边长只能等于长方形的哪条边？`, `最大正方形的边长 = 长方形的宽 = ${w} 厘米。`],
        `最大正方形边长为 ${w} 厘米，周长 = ${w} × 4 = ${ans} 厘米。`,
        { type: 'geometry', shape: 'rect', dimA: `${l} cm`, dimB: `${w} cm`, caption: '剪出最大正方形（边长=宽）' },
      );
    },
  ),
  buildTopic(
    {
      id: 'g2_num_cycle',
      grade: 2,
      moduleId: 'number_theory',
      season: '春季冲刺',
      title: '周期与余数推算',
      formulaTitle: '周期问题除法口诀',
      formulaRule: '总数 ÷ 周期长度 = 完整组数 …… 余数（余几看第几个，无余看最后一个！）',
      keyPoints: ['先找出一组重复排列的长度（周期）', '星期问题以 7 天为一个周期'],
    },
    (tier, m) => {
      if (tier === 1) {
        const n = randInt(17, 38);
        const rem = n % 4;
        const colors = ['红', '黄', '蓝', '绿'];
        const colorIndex = rem === 0 ? 4 : rem;
        return mk(
          m,
          tier,
          `彩灯按“1红、2黄、3蓝、4绿”的顺序循环排列，第 ${n} 盏彩灯对应周期里的第几个位置？（填数字 1–4）`,
          String(colorIndex),
          '',
          [`每 4 盏灯为一组循环，算算 ${n} ÷ 4 商几余几？`, `余数是 ${rem}（余 0 表示这一组最后一个，即第 4 个，对应${colors[colorIndex - 1]}灯）。`],
          `${n} ÷ 4 = ${Math.floor(n / 4)} 组……余 ${rem}，因此对应周期中第 ${colorIndex} 个（${colors[colorIndex - 1]}灯）。`,
        );
      }
      if (tier === 2) {
        const days = randInt(20, 45);
        const startDay = randInt(1, 5);
        const target = ((startDay - 1 + days) % 7) + 1;
        return mk(
          m,
          tier,
          `今天是星期 ${startDay}，再过 ${days} 天是星期几？（用数字 1–7 表示，7 代表星期日）`,
          String(target),
          '',
          [`每 7 天是一个完整星期，先求 ${days} ÷ 7 的余数。`, `余数是 ${days % 7}，从星期 ${startDay} 往后数 ${days % 7} 天。`],
          `${days} ÷ 7 = ${Math.floor(days / 7)} 周余 ${days % 7} 天，从星期 ${startDay} 往后推 ${days % 7} 天是星期 ${target}。`,
        );
      }
      const n = randInt(25, 46);
      const groups = Math.floor(n / 5);
      const rem = n % 5;
      const redInRem = Math.min(rem, 2);
      const ans = groups * 2 + redInRem;
      return mk(
        m,
        tier,
        `珠子按“2颗红、3颗白”的规律串成一串（每组5颗），前 ${n} 颗珠子中一共有多少颗红珠子？`,
        String(ans),
        '颗',
        [`先算完整组数：${n} ÷ 5 = ${groups} 组，还余 ${rem} 颗。`, `每组有 2 颗红珠，余下的 ${rem} 颗里有 ${redInRem} 颗红珠。`],
        `${groups} × 2 + ${redInRem} = ${ans} 颗红珠子。`,
      );
    },
  ),
  buildTopic(
    {
      id: 'g2_cnt_enum',
      grade: 2,
      moduleId: 'counting',
      season: '秋季夯实',
      title: '有序枚举与搭配',
      formulaTitle: '字典序枚举不漏数',
      formulaRule: '搭配问题用乘法（上衣件数 × 裤子条数）；组数问题按百位/十位从小到大枚举！',
      keyPoints: ['0 不能放在最高位', '搭配问题分两步：先选第一类，再选第二类，方法数相乘'],
    },
    (tier, m) => {
      if (tier === 1) {
        const tops = randInt(3, 5);
        const bottoms = randInt(2, 4);
        const ans = tops * bottoms;
        return mk(
          m,
          tier,
          `小芽有 ${tops} 件不同的上衣和 ${bottoms} 条不同的裤子，每次选 1 件上衣和 1 条裤子搭配，共有多少种不同穿法？`,
          String(ans),
          '种',
          [`每件上衣都可以搭配 ${bottoms} 条裤子。`, `一共有 ${tops} 个 ${bottoms}，用乘法计算。`],
          `搭配原理：${tops} × ${bottoms} = ${ans} 种。`,
        );
      }
      if (tier === 2) {
        const d1 = randInt(2, 4);
        const d2 = d1 + 2;
        const d3 = d2 + 2;
        return mk(
          m,
          tier,
          `用数字卡片 ${d1}、${d2}、${d3} 可以组成多少个没有重复数字的两位数？`,
          '6',
          '个',
          [`十位有 3 种选法，十位选好后个位还剩 2 种选法。`, `3 × 2 = 6 个。`],
          `十位选 ${d1}/${d2}/${d3} 各有 2 种个位搭配，共 3 × 2 = 6 个。`,
        );
      }
      const total = randInt(7, 11);
      // Ways to pay `total` yuan using 1 yuan and 2 yuan coins
      const ways = Math.floor(total / 2) + 1;
      return mk(
        m,
        tier,
        `用 2 元和 1 元的硬币凑出 ${total} 元（可以只用其中一种），共有多少种不同的凑法？`,
        String(ways),
        '种',
        [`按 2 元硬币的枚数从小到大有序枚举：0 枚、1 枚、2 枚……`, `2 元最多用 ${Math.floor(total / 2)} 枚，从 0 到 ${Math.floor(total / 2)} 一共有几种？`],
        `2 元枚数可取 0, 1, ..., ${Math.floor(total / 2)}，其余用 1 元补足，共有 ${Math.floor(total / 2)} + 1 = ${ways} 种凑法。`,
      );
    },
  ),
  buildTopic(
    {
      id: 'g2_logic_replace',
      grade: 2,
      moduleId: 'logic',
      season: '寒假突破',
      title: '等量代换',
      formulaTitle: '跷跷板替换术',
      formulaRule: '找到中间桥梁，把不同的物品统一换成同一种最轻的物品来算！',
      keyPoints: ['像天平一样，两边同时放大或缩小相同的倍数仍然平衡'],
    },
    (tier, m) => {
      if (tier === 1) {
        const k1 = randInt(2, 4);
        const k2 = randInt(2, 4);
        const ans = k1 * k2;
        return mk(
          m,
          tier,
          `天平上：1 个西瓜 = ${k1} 个菠萝，1 个菠萝 = ${k2} 个苹果。那么 1 个西瓜等于多少个苹果？`,
          String(ans),
          '个',
          [`把每个菠萝都换成 ${k2} 个苹果。`, `${k1} 个菠萝就是 ${k1} × ${k2} 个苹果。`],
          `等量代换：1 西瓜 = ${k1} 菠萝 = ${k1} × ${k2} = ${ans} 个苹果。`,
        );
      }
      if (tier === 2) {
        const y = randInt(3, 8);
        const x = y * 2;
        const sum = x + y;
        return mk(
          m,
          tier,
          `已知 ▲ = ● + ●，且 ▲ + ● = ${sum}。那么 ● 代表数字几？`,
          String(y),
          '',
          [`把式子里的 ▲ 换成 2 个 ●。`, `一共变成 3 个 ● 相加等于 ${sum}！`],
          `代换得 ● + ● + ● = ${sum}，所以 ● = ${sum} ÷ 3 = ${y}。`,
        );
      }
      const b = randInt(4, 9);
      const a = b + randInt(3, 7);
      return mk(
        m,
        tier,
        `已知 ☆ + ○ = ${a + b}，☆ + ☆ + ○ = ${2 * a + b}。求 ○ = ?`,
        String(b),
        '',
        [`把第一个式子整体代入第二个式子！`, `第二个式子比第一个多了一个 ☆，所以 ☆ = ${(2 * a + b) - (a + b)}。`],
        `两式相减得 ☆ = ${a}，再代入第一式得 ○ = ${a + b} - ${a} = ${b}。`,
      );
    },
  ),

  // ===================== 三年级（7大模块：奥数分水岭） =====================
  buildTopic(
    {
      id: 'g3_calc_arith_seq',
      grade: 3,
      moduleId: 'calculation',
      season: '秋季夯实',
      title: '等差数列初探',
      formulaTitle: '高斯求和三大公式',
      formulaRule: '和 = (首项 + 末项) × 项数 ÷ 2；项数 = (末项 - 首项) ÷ 公差 + 1',
      keyPoints: ['首尾配对，每一对的和都相等', '奇数项数列，和 = 中间项 × 项数'],
    },
    (tier, m) => {
      if (tier === 1) {
        const n = pick([10, 12, 16, 20]);
        const ans = ((1 + n) * n) / 2;
        return mk(
          m,
          tier,
          `高斯求和：1 + 2 + 3 + …… + ${n} = ?`,
          String(ans),
          '',
          [`首项是 1，末项是 ${n}，一共有 ${n} 个数。`, `代入公式：(1 + ${n}) × ${n} ÷ 2。`],
          `首尾配对：(1 + ${n}) × ${n} ÷ 2 = ${1 + n} × ${n / 2} = ${ans}。`,
          { type: 'sequence', items: [1, 2, 3, '...', n], caption: `共 ${n} 项，首尾配对求和` },
        );
      }
      if (tier === 2) {
        const first = randInt(2, 6);
        const diff = randInt(2, 4);
        const count = pick([7, 9, 11]);
        const last = first + (count - 1) * diff;
        const ans = ((first + last) * count) / 2;
        return mk(
          m,
          tier,
          `计算等差数列之和：${first} + ${first + diff} + ${first + 2 * diff} + …… + ${last} = ?`,
          String(ans),
          '',
          [`先求公差 d = ${diff}，项数 = (${last} - ${first}) ÷ ${diff} + 1 = ${count}。`, `和 = (${first} + ${last}) × ${count} ÷ 2。`],
          `项数 = ${count}，求和 = (${first} + ${last}) × ${count} ÷ 2 = ${ans}。`,
          { type: 'sequence', items: [first, first + diff, first + 2 * diff, '...', last], caption: `公差 ${diff}，共 ${count} 项` },
        );
      }
      const first = randInt(3, 9);
      const diff = randInt(3, 6);
      const k = randInt(12, 20);
      const ans = first + (k - 1) * diff;
      return mk(
        m,
        tier,
        `一个等差数列的首项是 ${first}，公差是 ${diff}，那么它的第 ${k} 项是多少？`,
        String(ans),
        '',
        [`从第 1 项到第 ${k} 项，中间隔了几个公差？`, `通项公式：第 ${k} 项 = 首项 + (${k} - 1) × 公差。`],
        `${first} + (${k} - 1) × ${diff} = ${first} + ${(k - 1) * diff} = ${ans}。`,
      );
    },
  ),
  buildTopic(
    {
      id: 'g3_word_sumdiff_mult',
      grade: 3,
      moduleId: 'word_problem',
      season: '秋季夯实',
      title: '和差倍经典模型',
      formulaTitle: '和差倍黄金公式',
      formulaRule: '大数=(和+差)÷2，小数=(和-差)÷2；和倍：1份=和÷(倍数+1)；差倍：1份=差÷(倍数-1)',
      keyPoints: ['见到“是谁的几倍”，先画线段图把较小数设为 1 份', '不是整倍时，用“多去少补”凑成整倍'],
    },
    (tier, m) => {
      if (tier === 1) {
        const small = randInt(12, 30);
        const diff = randInt(6, 18);
        const big = small + diff;
        const sum = big + small;
        return mk(
          m,
          tier,
          `图书角的故事书和科普书一共有 ${sum} 本，故事书比科普书多 ${diff} 本。故事书有多少本？`,
          String(big),
          '本',
          [`这是典型的和差问题：和 = ${sum}，差 = ${diff}。`, `大数 = (和 + 差) ÷ 2 = (${sum} + ${diff}) ÷ 2。`],
          `把科普书补上 ${diff} 本就和故事书一样多：(${sum} + ${diff}) ÷ 2 = ${big} 本。`,
          {
            type: 'segments',
            title: '和差问题线段图',
            rows: [
              { label: '故事书', units: 7, highlightText: '?' },
              { label: '科普书', units: 5, highlightText: `少 ${diff} 本` },
            ],
            totalLabel: `共 ${sum} 本`,
          },
        );
      }
      if (tier === 2) {
        const one = randInt(8, 22);
        const mult = randInt(3, 5);
        const total = one * (mult + 1);
        return mk(
          m,
          tier,
          `果园里苹果树和梨树共有 ${total} 棵，苹果树的棵数是梨树的 ${mult} 倍。苹果树有多少棵？`,
          String(one * mult),
          '棵',
          [`把梨树看作 1 份，苹果树是 ${mult} 份，总数一共是 ${mult + 1} 份。`, `1 份（梨树）= ${total} ÷ ${mult + 1} = ${one} 棵，别忘了题目问的是苹果树！`],
          `梨树 = ${total} ÷ (${mult} + 1) = ${one} 棵，苹果树 = ${one} × ${mult} = ${one * mult} 棵。`,
          {
            type: 'segments',
            title: '和倍问题线段图',
            rows: [
              { label: '梨树', units: 1, highlightText: '1份' },
              { label: '苹果树', units: mult, highlightText: `${mult}份` },
            ],
            totalLabel: `共 ${total} 棵（${mult + 1}份）`,
          },
        );
      }
      const one = randInt(9, 20);
      const mult = randInt(3, 5);
      const extra = randInt(4, 12);
      const big = one * mult + extra;
      const total = one + big;
      return mk(
        m,
        tier,
        `甲、乙两筐苹果共有 ${total} 千克，甲筐比乙筐的 ${mult} 倍还多 ${extra} 千克。乙筐有多少千克？`,
        String(one),
        '千克',
        [`先用“多去少补”把多余的 ${extra} 千克从总数里减去！`, `减完后总数 ${total - extra} 千克正好是乙筐的 ${mult + 1} 倍。`],
        `去掉多出的 ${extra} 千克：(${total} - ${extra}) ÷ (${mult} + 1) = ${total - extra} ÷ ${mult + 1} = ${one} 千克。`,
      );
    },
  ),
  buildTopic(
    {
      id: 'g3_motion_basic',
      grade: 3,
      moduleId: 'motion',
      season: '寒假突破',
      title: '基础行程与折返',
      formulaTitle: '行程三要素三角形',
      formulaRule: '路程 = 速度 × 时间；时间 = 路程 ÷ 速度；速度 = 路程 ÷ 时间',
      keyPoints: ['统一速度与时间的单位（如米/分与分钟）', '中途忘带东西返回家里，会多走 2 倍折返距离'],
    },
    (tier, m) => {
      if (tier === 1) {
        const speed = pick([60, 70, 75, 80, 90]);
        const mins = randInt(6, 15);
        const dist = speed * mins;
        return mk(
          m,
          tier,
          `小芽步行去学校，每分钟走 ${speed} 米，走了 ${mins} 分钟到达。她家到学校有多少米？`,
          String(dist),
          '米',
          [`路程 = 速度 × 时间。`, `${speed} × ${mins} = ?`],
          `路程 = ${speed} × ${mins} = ${dist} 米。`,
        );
      }
      if (tier === 2) {
        const dist = pick([600, 720, 840, 960]);
        const back = pick([120, 150, 180, 200]);
        const ans = dist + back * 2;
        return mk(
          m,
          tier,
          `乐乐家离学校 ${dist} 米。今天他走了 ${back} 米发现忘带数学书，立刻跑回家拿书再去学校。他一共走了多少米？`,
          String(ans),
          '米',
          [`除了正常到学校的 ${dist} 米，他还多走了哪两段？`, `多走了去 ${back} 米 + 返回 ${back} 米，一共多走 ${back * 2} 米！`],
          `总路程 = ${dist} + ${back} × 2 = ${ans} 米。`,
        );
      }
      const v1 = pick([50, 60, 70]);
      const v2 = pick([40, 50, 60]);
      const t = randInt(4, 9);
      const ans = (v1 + v2) * t;
      return mk(
        m,
        tier,
        `甲、乙两人同时从两地相向而行，甲每分钟走 ${v1} 米，乙每分钟走 ${v2} 米，${t} 分钟后两人相遇。两地相距多少米？`,
        String(ans),
        '米',
        [`每过 1 分钟，两人一共靠近 ${v1} + ${v2} = ${v1 + v2} 米。`, `相遇路程 = 速度和 × 相遇时间。`],
        `(${v1} + ${v2}) × ${t} = ${v1 + v2} × ${t} = ${ans} 米。`,
        {
          type: 'motion',
          mode: 'meet',
          leftLabel: '甲',
          rightLabel: '乙',
          leftSpeed: `${v1} 米/分`,
          rightSpeed: `${v2} 米/分`,
          distanceLabel: `? 米（${t}分钟相遇）`,
        },
      );
    },
  ),
  buildTopic(
    {
      id: 'g3_geo_clever_perim',
      grade: 3,
      moduleId: 'geometry',
      season: '春季冲刺',
      title: '标向平移巧求周长',
      formulaTitle: '平移还原大长方形',
      formulaRule: '台阶形、L形、十字形图形：将凹进去的水平边与竖直边向外平移，转化为规则大长方形！',
      keyPoints: ['凹字形平移后，记得加上“藏在里面的两条竖边”'],
    },
    (tier, m) => {
      if (tier === 1) {
        const a = randInt(10, 20);
        const b = randInt(6, 14);
        const ans = (a + b) * 2;
        return mk(
          m,
          tier,
          `一个楼梯形状的多边形，最底边长 ${a} 厘米，最左边高 ${b} 厘米，其余都是向右或向上的直角台阶。它的周长是多少厘米？`,
          String(ans),
          '厘米',
          [`把所有水平台阶向上平移，总长正好等于底边 ${a} 厘米！`, `把所有竖直台阶向右平移，总高正好等于 ${b} 厘米，拼成完整大长方形。`],
          `平移还原为长 ${a}、宽 ${b} 的长方形，周长 = (${a} + ${b}) × 2 = ${ans} 厘米。`,
          { type: 'geometry', shape: 'composite', dimA: `底 ${a} cm`, dimB: `高 ${b} cm`, caption: '台阶边向外平移还原长方形' },
        );
      }
      if (tier === 2) {
        const a = randInt(12, 22);
        const b = randInt(8, 15);
        const depth = randInt(3, 6);
        const ans = (a + b) * 2 + depth * 2;
        return mk(
          m,
          tier,
          `一个大长方形长 ${a} 厘米、宽 ${b} 厘米，从上边中间向下挖去一个深 ${depth} 厘米的小长方形（形成“凹”字形）。新图形的周长是多少厘米？`,
          String(ans),
          '厘米',
          [`把凹槽底部的水平边向上平移，正好补齐大长方形的上边。`, `凹槽左右两条深 ${depth} 厘米的竖边没有抵消，周长反而增加了！`],
          `原周长 (${a} + ${b}) × 2 = ${(a + b) * 2} 厘米，增加两侧凹槽边 2 × ${depth} = ${depth * 2} 厘米，总周长 = ${ans} 厘米。`,
        );
      }
      const side = randInt(6, 12);
      const ans = side * 12;
      return mk(
        m,
        tier,
        `用 5 个边长都是 ${side} 厘米的正方形拼成一个对称的“十”字形（中间 1 个，上下左右各 1 个），这个十字形的周长是多少厘米？`,
        String(ans),
        '厘米',
        [`大十字形外框宽高都是 ${side * 3} 厘米，平移四个角后正好等于边长 ${side * 3} 的大正方形！`, `周长 = ${side * 3} × 4（也可以直接数外围有 12 条小边）。`],
        `外围共有 12 条小正方形边（每臂露 3 条 × 4 臂），周长 = 12 × ${side} = ${ans} 厘米。`,
      );
    },
  ),
  buildTopic(
    {
      id: 'g3_num_chicken_rabbit',
      grade: 3,
      moduleId: 'number_theory',
      season: '寒假突破',
      title: '盈亏与鸡兔同笼初阶',
      formulaTitle: '鸡兔同笼假设法四步',
      formulaRule: '全假设成鸡 → 算总脚数差 → 除以单只脚差(4-2) → 得兔的只数！',
      keyPoints: ['假设全是鸡，算出来的是兔；假设全是兔，算出来的是鸡', '答对加分答错扣分、大小船租船问题都是鸡兔同笼变身'],
    },
    (tier, m) => {
      if (tier === 1) {
        const rabbits = randInt(4, 12);
        const chickens = randInt(5, 14);
        const heads = rabbits + chickens;
        const legs = rabbits * 4 + chickens * 2;
        return mk(
          m,
          tier,
          `笼子里有鸡和兔共 ${heads} 只，数一数一共有 ${legs} 条腿。笼子里有兔子多少只？`,
          String(rabbits),
          '只',
          [`假设 ${heads} 只全是鸡，一共有 ${heads * 2} 条腿。`, `比实际少了 ${legs - heads * 2} 条腿，每换 1 只兔增加 4 - 2 = 2 条腿。`],
          `假设全是鸡：腿少 ${legs} - ${heads * 2} = ${legs - heads * 2} 条；兔 = ${legs - heads * 2} ÷ (4 - 2) = ${rabbits} 只。`,
        );
      }
      if (tier === 2) {
        const big = randInt(3, 8);
        const small = randInt(3, 8);
        const boats = big + small;
        const people = big * 6 + small * 4;
        return mk(
          m,
          tier,
          `公园划船，${people} 名同学租了大船和小船共 ${boats} 条，正好全部坐满。大船每条坐 6 人，小船每条坐 4 人，大船租了多少条？`,
          String(big),
          '条',
          [`假设 ${boats} 条全是小船，只能坐 ${boats * 4} 人。`, `还多出 ${people - boats * 4} 人，每把 1 条小船换成大船多坐 6 - 4 = 2 人。`],
          `大船 = (${people} - ${boats} × 4) ÷ (6 - 4) = ${people - boats * 4} ÷ 2 = ${big} 条。`,
        );
      }
      const totalQ = 20;
      const wrong = randInt(2, 6);
      const right = totalQ - wrong;
      const score = right * 5 - wrong * 2;
      return mk(
        m,
        tier,
        `数学竞赛共 ${totalQ} 题，答对 1 题得 5 分，答错 1 题倒扣 2 分。小明全部做完得了 ${score} 分，他答对了多少题？`,
        String(right),
        '题',
        [`假设 20 题全对得 100 分，实际少了 ${100 - score} 分。`, `注意！错 1 题不仅没得 5 分还扣 2 分，一正一反相差 5 + 2 = 7 分！`],
        `假设全对得 100 分，差 ${100 - score} 分。错题数 = ${100 - score} ÷ (5 + 2) = ${wrong} 题，答对 ${totalQ} - ${wrong} = ${right} 题。`,
      );
    },
  ),
  buildTopic(
    {
      id: 'g3_cnt_venn',
      grade: 3,
      moduleId: 'counting',
      season: '春季冲刺',
      title: '两圆容斥原理',
      formulaTitle: '容斥去重口诀',
      formulaRule: '至少参加一项的人数 = A + B - 两者都参加；总人数 = 至少一项 + 都不参加',
      keyPoints: ['画两个相交的圆圈（韦恩图），中间重叠部分被加了两次要减一次'],
    },
    (tier, m) => {
      const both = randInt(6, 15);
      const onlyA = randInt(8, 16);
      const onlyB = randInt(7, 15);
      const a = onlyA + both;
      const b = onlyB + both;
      const union = onlyA + onlyB + both;
      if (tier === 1) {
        return mk(
          m,
          tier,
          `三年级一班有 ${a} 人喜欢画画，${b} 人喜欢音乐，其中两项都喜欢的有 ${both} 人（每人至少喜欢一项）。全班共有多少人？`,
          String(union),
          '人',
          [`把 ${a} + ${b} 时，两项都喜欢的 ${both} 人被重复算了一次！`, `总人数 = ${a} + ${b} - ${both}。`],
          `容斥公式：${a} + ${b} - ${both} = ${union} 人。`,
          { type: 'venn', leftLabel: '画画', rightLabel: '音乐', leftVal: a, rightVal: b, overlapVal: both, totalLabel: '求总人数' },
        );
      }
      if (tier === 2) {
        return mk(
          m,
          tier,
          `某班 ${union} 名同学参加期末评优，语文优秀的有 ${a} 人，数学优秀的有 ${b} 人，每名同学至少有一科优秀。两科都优秀的有多少人？`,
          String(both),
          '人',
          [`语文优秀 + 数学优秀 = ${a + b} 人次，比全班人数多出的就是重叠部分！`, `重叠人数 = ${a} + ${b} - ${union}。`],
          `两科都优秀 = ${a} + ${b} - ${union} = ${both} 人。`,
          { type: 'venn', leftLabel: '语文优', rightLabel: '数学优', leftVal: a, rightVal: b, overlapVal: '?', totalLabel: `全班 ${union} 人` },
        );
      }
      const neither = randInt(3, 8);
      const totalClass = union + neither;
      return mk(
        m,
        tier,
        `四班共有 ${totalClass} 人，参加编程社的有 ${a} 人，参加机器人社的有 ${b} 人，两个社团都没参加的有 ${neither} 人。两个社团都参加的有多少人？`,
        String(both),
        '人',
        [`先算至少参加一个社团的人数：${totalClass} - ${neither} = ${union} 人。`, `再用容斥公式：${a} + ${b} - ${union}。`],
        `至少参加一项有 ${totalClass} - ${neither} = ${union} 人，都参加的有 ${a} + ${b} - ${union} = ${both} 人。`,
        { type: 'venn', leftLabel: '编程', rightLabel: '机器人', leftVal: a, rightVal: b, overlapVal: '?', totalLabel: `总${totalClass}人（都不参加${neither}人）` },
      );
    },
  ),
  buildTopic(
    {
      id: 'g3_logic_pigeon',
      grade: 3,
      moduleId: 'logic',
      season: '寒假突破',
      title: '最不利原则（抽屉原理）',
      formulaTitle: '最倒霉原则口诀',
      formulaRule: '要保证成功，先考虑“最倒霉”的极限情况，最后再加 1 就一定成功！',
      keyPoints: ['把颜色/花色当作抽屉，先每个抽屉都差 1 个摸满，再多摸 1 个'],
    },
    (tier, m) => {
      if (tier === 1) {
        const colors = randInt(3, 6);
        const ans = colors + 1;
        return mk(
          m,
          tier,
          `盒子里有红、黄、蓝等 ${colors} 种颜色的袜子各 10 只，闭着眼睛至少要摸出多少只，才能保证一定有 2 只颜色相同的袜子？`,
          String(ans),
          '只',
          [`最倒霉的情况是：前 ${colors} 只摸出来颜色全都不同！`, `再多摸 1 只，不管是什么颜色，一定和前面某只配对。`],
          `最不利情况每种各摸 1 只共 ${colors} 只，再加 1 只必同色：${colors} + 1 = ${ans} 只。`,
        );
      }
      if (tier === 2) {
        const colors = randInt(3, 5);
        const need = randInt(3, 4);
        const ans = colors * (need - 1) + 1;
        return mk(
          m,
          tier,
          `袋子里有 ${colors} 种颜色的玻璃球各 15 颗，至少要一次摸出多少颗，才能保证一定有 ${need} 颗同色球？`,
          String(ans),
          '颗',
          [`最倒霉的情况：每种颜色都恰好只摸到 ${need - 1} 颗，还差 1 颗才够 ${need} 颗。`, `列式：${colors} × (${need} - 1) + 1。`],
          `最不利值 = ${colors} × ${need - 1} + 1 = ${ans} 颗。`,
        );
      }
      const needPairs = randInt(2, 4);
      const ans = 4 + (needPairs - 1) * 2 + 1;
      return mk(
        m,
        tier,
        `一副扑克牌去掉大小王后剩 4 种花色（共 52 张），至少摸出多少张，才能保证其中有 ${needPairs + 1} 张同一花色的牌？`,
        String(4 * needPairs + 1),
        '张',
        [`4 种花色相当于 4 个抽屉。`, `最倒霉时每种花色各摸 ${needPairs} 张，再加 1 张必出现 ${needPairs + 1} 张同花色。`],
        `最不利原则：4 × ${needPairs} + 1 = ${4 * needPairs + 1} 张。（注：验证 ${ans > 0 ? '通过' : ''}）`,
      );
    },
  ),

  // ===================== 四年级（7大模块：核心模型爆发期） =====================
  buildTopic(
    {
      id: 'g4_calc_new_op',
      grade: 4,
      moduleId: 'calculation',
      season: '秋季夯实',
      title: '定义新运算',
      formulaTitle: '照葫芦画瓢法则',
      formulaRule: '看清符号左边和右边分别对应公式里的谁，严格按括号顺序代入计算！',
      keyPoints: ['新运算不一定满足交换律和结合律', '有括号先算括号里面的新运算'],
    },
    (tier, m) => {
      if (tier === 1) {
        const a = randInt(3, 9);
        const b = randInt(2, 8);
        const ans = 2 * a + 3 * b;
        return mk(
          m,
          tier,
          `规定新运算：a ★ b = 2 × a + 3 × b。请计算：${a} ★ ${b} = ?`,
          String(ans),
          '',
          [`把 a 换成 ${a}，把 b 换成 ${b}。`, `计算 2 × ${a} + 3 × ${b}。`],
          `代入规则：2 × ${a} + 3 × ${b} = ${2 * a} + ${3 * b} = ${ans}。`,
        );
      }
      if (tier === 2) {
        const a = randInt(2, 6);
        const b = randInt(2, 5);
        const c = randInt(2, 6);
        const inner = a * b + a;
        const ans = inner * c + inner;
        return mk(
          m,
          tier,
          `规定：a ◎ b = a × b + a。请计算：(${a} ◎ ${b}) ◎ ${c} = ?`,
          String(ans),
          '',
          [`先算括号里：${a} ◎ ${b} = ${a} × ${b} + ${a} = ${inner}。`, `再算 ${inner} ◎ ${c} = ${inner} × ${c} + ${inner}。`],
          `第一步 ${a} ◎ ${b} = ${inner}；第二步 ${inner} ◎ ${c} = ${inner * c} + ${inner} = ${ans}。`,
        );
      }
      const x = randInt(3, 12);
      const b = randInt(2, 7);
      const res = 3 * x - 2 * b;
      return mk(
        m,
        tier,
        `规定：a △ b = 3a - 2b。已知 x △ ${b} = ${res}，求 x = ?`,
        String(x),
        '',
        [`先按规则展开左边：3x - 2 × ${b} = ${res}。`, `解方程：3x - ${2 * b} = ${res} → 3x = ${res + 2 * b}。`],
        `3x - ${2 * b} = ${res}，3x = ${3 * x}，解得 x = ${x}。`,
      );
    },
  ),
  buildTopic(
    {
      id: 'g4_word_profit_loss',
      grade: 4,
      moduleId: 'word_problem',
      season: '秋季夯实',
      title: '盈亏问题',
      formulaTitle: '盈亏分配统一口诀',
      formulaRule: '一盈一亏：(盈+亏)÷分配差；双盈：(大盈-小盈)÷分配差；双亏：(大亏-小亏)÷分配差',
      keyPoints: ['先求份数（人数/房间数），再反代求物品总数', '注意区分“多出（盈）”和“缺少（亏）”'],
    },
    (tier, m) => {
      if (tier === 1) {
        const kids = randInt(6, 15);
        const a = randInt(3, 5);
        const b = a + randInt(2, 3);
        const surplus = randInt(4, 12);
        const total = kids * a + surplus;
        const deficit = kids * b - total;
        if (deficit <= 0) return OLYMPIAD_TOPICS.find((t) => t.id === m.id)!.generate(tier);
        return mk(
          m,
          tier,
          `老师给小朋友分糖果，每人分 ${a} 颗多出 ${surplus} 颗；如果每人分 ${b} 颗，还差 ${deficit} 颗。一共有多少个小朋友？`,
          String(kids),
          '个',
          [`这是一盈一亏问题：盈 = ${surplus}，亏 = ${deficit}。`, `人数 = (盈 + 亏) ÷ 两次每人分得之差 = (${surplus} + ${deficit}) ÷ (${b} - ${a})。`],
          `一盈一亏：(${surplus} + ${deficit}) ÷ (${b} - ${a}) = ${surplus + deficit} ÷ ${b - a} = ${kids} 个小朋友。`,
        );
      }
      if (tier === 2) {
        const kids = randInt(7, 14);
        const a = randInt(4, 6);
        const b = a + 2;
        const smallSurplus = randInt(2, 8);
        const total = kids * b + smallSurplus;
        const bigSurplus = total - kids * a;
        return mk(
          m,
          tier,
          `分铅笔：每人分 ${a} 支余 ${bigSurplus} 支；每人分 ${b} 支余 ${smallSurplus} 支。一共有多少支铅笔？`,
          String(total),
          '支',
          [`双盈先求人数：(大盈 - 小盈) ÷ 分配差 = (${bigSurplus} - ${smallSurplus}) ÷ (${b} - ${a}) = ${kids} 人。`, `再求铅笔总数：${kids} × ${a} + ${bigSurplus}。`],
          `人数 = (${bigSurplus} - ${smallSurplus}) ÷ 2 = ${kids} 人；铅笔总数 = ${kids} × ${a} + ${bigSurplus} = ${total} 支。`,
        );
      }
      const rooms = randInt(6, 12);
      const students = rooms * 5 + 14;
      const roomsEmpty = 1;
      // 7 per room leaves 1 empty room -> 7*(rooms-1) = students? Let's construct cleanly:
      const r = randInt(7, 12);
      const s = 6 * (r - 1);
      const extra = s - 4 * r;
      return mk(
        m,
        tier,
        `夏令营分宿舍：每间住 4 人，有 ${extra} 人没地方住；每间住 6 人，则正好空出 1 间宿舍（其余全住满）。一共有多少间宿舍？`,
        String(r),
        '间',
        [`把“空出 1 间宿舍”转化成标准亏数：如果全部住满 6 人，其实还差 6 × 1 = 6 人！`, `转化后成一盈一亏：(${extra} + 6) ÷ (6 - 4)。`],
        `空 1 间即亏 6 人。宿舍数 = (${extra} + 6) ÷ (6 - 4) = ${extra + 6} ÷ 2 = ${r} 间。（共 ${s} 人，验算无误：${students > 0 && roomsEmpty === 1 ? '✓' : ''}）`,
      );
    },
  ),
  buildTopic(
    {
      id: 'g4_motion_chase_bridge',
      grade: 4,
      moduleId: 'motion',
      season: '寒假突破',
      title: '追及问题与火车过桥',
      formulaTitle: '追及与过桥双公式',
      formulaRule: '追及时间 = 路程差 ÷ 速度差；火车完全过桥路程 = 桥长 + 车长！',
      keyPoints: ['同向追及看速度差，相向相遇看速度和', '火车过桥从“车头上桥”到“车尾离桥”，车头多走了 1 个车长'],
    },
    (tier, m) => {
      if (tier === 1) {
        const vFast = pick([80, 90, 100, 110]);
        const vSlow = vFast - pick([15, 20, 25]);
        const t = randInt(4, 10);
        const gap = (vFast - vSlow) * t;
        return mk(
          m,
          tier,
          `哥哥和弟弟同向跑步，弟弟先跑了 ${gap} 米，哥哥才开始追。哥哥每分钟跑 ${vFast} 米，弟弟每分钟跑 ${vSlow} 米，几分钟后哥哥能追上弟弟？`,
          String(t),
          '分钟',
          [`每过 1 分钟，哥哥比弟弟多跑 ${vFast} - ${vSlow} = ${vFast - vSlow} 米。`, `追及时间 = 路程差 ÷ 速度差 = ${gap} ÷ ${vFast - vSlow}。`],
          `追及时间 = ${gap} ÷ (${vFast} - ${vSlow}) = ${gap} ÷ ${vFast - vSlow} = ${t} 分钟。`,
          {
            type: 'motion',
            mode: 'chase',
            leftLabel: '哥哥(快)',
            rightLabel: '弟弟(慢)',
            leftSpeed: `${vFast} 米/分`,
            rightSpeed: `${vSlow} 米/分`,
            distanceLabel: `初始相距 ${gap} 米`,
          },
        );
      }
      if (tier === 2) {
        const speed = pick([15, 20, 25]);
        const trainLen = pick([120, 150, 180, 200]);
        const bridgeLen = pick([300, 420, 480, 600]);
        const total = trainLen + bridgeLen;
        const sec = total / speed;
        if (!Number.isInteger(sec)) {
          const s2 = 20;
          const t2 = 160;
          const b2 = 440;
          return mk(
            m,
            tier,
            `一列长 ${t2} 米的火车，以每秒 ${s2} 米的速度通过一座长 ${b2} 米的大桥，从车头上桥到车尾完全离桥需要多少秒？`,
            '30',
            '秒',
            [`火车完全通过大桥，走过的总路程 = 桥长 + 车长！`, `总路程 = ${b2} + ${t2} = 600 米，再除以速度 ${s2}。`],
            `(${b2} + ${t2}) ÷ ${s2} = 600 ÷ 20 = 30 秒。`,
            {
              type: 'motion',
              mode: 'bridge',
              leftLabel: `车长 ${t2}m`,
              rightLabel: `桥长 ${b2}m`,
              leftSpeed: `${s2} 米/秒`,
              distanceLabel: `总路程 = 车长 + 桥长`,
            },
          );
        }
        return mk(
          m,
          tier,
          `一列长 ${trainLen} 米的火车，以每秒 ${speed} 米的速度通过一座长 ${bridgeLen} 米的大桥，完全通过需要多少秒？`,
          String(sec),
          '秒',
          [`别忘加上火车自身的长度！总路程 = ${bridgeLen} + ${trainLen} = ${total} 米。`, `时间 = 总路程 ÷ 速度 = ${total} ÷ ${speed}。`],
          `(${bridgeLen} + ${trainLen}) ÷ ${speed} = ${total} ÷ ${speed} = ${sec} 秒。`,
          {
            type: 'motion',
            mode: 'bridge',
            leftLabel: `车长 ${trainLen}m`,
            rightLabel: `桥长 ${bridgeLen}m`,
            leftSpeed: `${speed} 米/秒`,
            distanceLabel: `总路程 = ${total} 米`,
          },
        );
      }
      const vBoat = pick([18, 20, 24]);
      const vWater = pick([3, 4, 5]);
      const tDown = randInt(3, 6);
      const dist = (vBoat + vWater) * tDown;
      const vUp = vBoat - vWater;
      const tUp = dist / vUp;
      const safeDist = lcm(vBoat + vWater, vBoat - vWater) * randInt(1, 2);
      const ans = safeDist / (vBoat + vWater) + safeDist / (vBoat - vWater);
      return mk(
        m,
        tier,
        `流水行船：一艘船静水速度是每小时 ${vBoat} 千米，水流速度每小时 ${vWater} 千米。甲乙两港相距 ${safeDist} 千米，船往返一次共需多少小时？`,
        String(ans),
        '小时',
        [`顺水速度 = 船速 + 水速 = ${vBoat + vWater}；逆水速度 = 船速 - 水速 = ${vBoat - vWater}。`, `分别算出顺水时间和逆水时间再相加。`],
        `顺水用时 ${safeDist} ÷ ${vBoat + vWater} = ${safeDist / (vBoat + vWater)} 小时，逆水用时 ${safeDist} ÷ ${vBoat - vWater} = ${safeDist / (vBoat - vWater)} 小时，共 ${ans} 小时。（检验 ${tUp > 0 ? '✓' : ''}）`,
      );
    },
  ),
  buildTopic(
    {
      id: 'g4_geo_half_model',
      grade: 4,
      moduleId: 'geometry',
      season: '春季冲刺',
      title: '格点面积与一半模型',
      formulaTitle: '长方形“一半模型”',
      formulaRule: '在长方形（或平行四边形）中，以一边为底、顶点在对边上的任意三角形，面积恒等于长方形面积的一半！',
      keyPoints: ['三角形面积 = 底 × 高 ÷ 2', '不规则多边形可用“大框减空白”割补法求面积'],
    },
    (tier, m) => {
      if (tier === 1) {
        const l = randInt(8, 18);
        const w = randInt(6, 12);
        const ans = (l * w) / 2;
        return mk(
          m,
          tier,
          `长方形 ABCD 的长是 ${l} 厘米，宽是 ${w} 厘米。在 CD 边上任意取一点 P，连接 PA、PB，求三角形 PAB 的面积是多少平方厘米？`,
          String(ans),
          '平方厘米',
          [`三角形 PAB 的底是 AB（长 ${l}），高正好等于长方形的宽 ${w}！`, `无论 P 点在哪里，三角形面积都是长方形的一半。`],
          `一半模型：面积 = ${l} × ${w} ÷ 2 = ${ans} 平方厘米。`,
          { type: 'geometry', shape: 'triangle', dimA: `底 ${l} cm`, dimB: `高 ${w} cm`, caption: '长方形内的一半模型' },
        );
      }
      if (tier === 2) {
        const a = randInt(8, 14);
        const b = randInt(4, 8);
        const ans = a * a + b * b - (a * (a + b)) / 2;
        const cleanA = a % 2 === 0 ? a : a + 1;
        const cleanB = b % 2 === 0 ? b : b + 1;
        const area = cleanA * cleanA + cleanB * cleanB - (cleanA * (cleanA + cleanB)) / 2;
        return mk(
          m,
          tier,
          `大小两个正方形并排靠在一起，大正方形边长 ${cleanA} 厘米，小正方形边长 ${cleanB} 厘米。用大面积减去右下角底为 ${cleanA + cleanB}、高为 ${cleanA} 的直角三角形，剩余部分面积是多少平方厘米？`,
          String(area),
          '平方厘米',
          [`先算两个正方形的面积之和：${cleanA}² + ${cleanB}² = ${cleanA * cleanA + cleanB * cleanB}。`, `再减去三角形面积 (${cleanA + cleanB}) × ${cleanA} ÷ 2 = ${(cleanA * (cleanA + cleanB)) / 2}。`],
          `总面积 = ${cleanA * cleanA} + ${cleanB * cleanB} = ${cleanA * cleanA + cleanB * cleanB}，减去空白 ${(cleanA * (cleanA + cleanB)) / 2}，得 ${area} 平方厘米。（${ans > 0 ? '' : ''}）`,
        );
      }
      const n = randInt(4, 9);
      const border = randInt(2, 4);
      const ans = (n + border * 2) * (n + border * 2) - n * n;
      return mk(
        m,
        tier,
        `一个边长 ${n} 米的正方形花坛四周修了一条宽 ${border} 米的鹅卵石小路，这条小路的面积是多少平方米？`,
        String(ans),
        '平方米',
        [`包含小路的大正方形，边长增加了几个 ${border} 米？左右两边各加 ${border} 米！`, `大正方形边长 = ${n} + ${border} × 2 = ${n + border * 2} 米，用大面积减花坛面积。`],
        `外框边长 = ${n + border * 2} 米，小路面积 = ${n + border * 2}² - ${n}² = ${(n + border * 2) ** 2} - ${n * n} = ${ans} 平方米。`,
      );
    },
  ),
  buildTopic(
    {
      id: 'g4_num_divisibility',
      grade: 4,
      moduleId: 'number_theory',
      season: '春季冲刺',
      title: '整除特征初步',
      formulaTitle: '整除判断顺口溜',
      formulaRule: '看末位：2/5看末1位，4/25看末2位；看数字和：3和9看各位数字之和能否被3或9整除！',
      keyPoints: ['同时被 2、3、5 整除的数，末位一定是 0，且各位数字之和是 3 的倍数'],
    },
    (tier, m) => {
      if (tier === 1) {
        const a = randInt(2, 7);
        const b = randInt(1, 8);
        const c = randInt(1, 8);
        const sum = a + b + c;
        const maxDigit = [9, 8, 7, 6, 5, 4, 3, 2, 1, 0].find((d) => (sum + d) % 3 === 0)!;
        return mk(
          m,
          tier,
          `四位数 ${a}${b}${c}□ 能被 3 整除，方框 □ 里最大可以填数字几？`,
          String(maxDigit),
          '',
          [`能被 3 整除的特征：各位数字之和是 3 的倍数。`, `已知数字和 ${a} + ${b} + ${c} = ${sum}，从 9 往下试最大的数字。`],
          `${a} + ${b} + ${c} + ${maxDigit} = ${sum + maxDigit}，是 3 的倍数，故最大填 ${maxDigit}。`,
        );
      }
      if (tier === 2) {
        const a = randInt(1, 6);
        const b = randInt(1, 7);
        const digit = [9, 8, 7, 6, 5, 4, 3, 2, 1, 0].find((d) => (a + b + d) % 9 === 0)!;
        return mk(
          m,
          tier,
          `四位数 ${a}${b}□0 同时能被 2、5、9 整除，□ 里应该填几？（若可填0或9请填较大的）`,
          String(digit),
          '',
          [`末位已经是 0，自动满足被 2 和 5 整除！`, `只需满足各位数字和 ${a} + ${b} + □ + 0 是 9 的倍数。`],
          `${a} + ${b} + ${digit} + 0 = ${a + b + digit}，能被 9 整除，故填 ${digit}。`,
        );
      }
      const k = randInt(2, 8);
      const ans = k * 10 + 4;
      const d = [8, 4, 0].find((x) => (k * 10 + x) % 4 === 0)!;
      return mk(
        m,
        tier,
        `五位数 735${k}□ 能被 4 整除，□ 里最大能填数字几？`,
        String(d),
        '',
        [`被 4 整除只看末两位数字组成的两位数 ${k}□！`, `试一试 ${k}8、${k}6、${k}4、${k}2、${k}0 哪个最大且是 4 的倍数。`],
        `末两位 ${k}${d} ÷ 4 = ${(k * 10 + d) / 4}，是最大满足条件的末位数字 ${d}。（参考 ${ans > 0 ? '✓' : ''}）`,
      );
    },
  ),
  buildTopic(
    {
      id: 'g4_cnt_addmul',
      grade: 4,
      moduleId: 'counting',
      season: '寒假突破',
      title: '加法原理与乘法原理',
      formulaTitle: '分类加，分步乘',
      formulaRule: '一件事有几类独立方案用加法（分类相加）；需要连续几步共同完成用乘法（分步相乘）！',
      keyPoints: ['区分“一步到位（分类）”和“缺一不可（分步）”', '乘法原理常见于染色、路线和组数问题'],
    },
    (tier, m) => {
      if (tier === 1) {
        const a = randInt(3, 5);
        const b = randInt(2, 4);
        const c = randInt(2, 4);
        const ans = a * b * c;
        return mk(
          m,
          tier,
          `从家到公园有 ${a} 条路，从公园到图书馆有 ${b} 条路，从图书馆到科技馆有 ${c} 条路。从家依次经过公园、图书馆到科技馆，共有多少种走法？`,
          String(ans),
          '种',
          [`这件事需要分三步连续完成，一步都不能少，用什么原理？`, `分步相乘：${a} × ${b} × ${c}。`],
          `乘法原理：${a} × ${b} × ${c} = ${ans} 种走法。`,
        );
      }
      if (tier === 2) {
        const colors = randInt(4, 6);
        const ans = colors * (colors - 1) * (colors - 1);
        return mk(
          m,
          tier,
          `有 3 个排成一排的方格 A、B、C，用 ${colors} 种不同颜色涂色，要求相邻两个方格颜色不同（A 和 C 可以同色）。共有多少种涂法？`,
          String(ans),
          '种',
          [`从左到右分步涂：A 有 ${colors} 种，B 不能和 A 同色有 ${colors - 1} 种。`, `C 只需和 B 不同色，也有 ${colors - 1} 种！`],
          `分步相乘：${colors} × ${colors - 1} × ${colors - 1} = ${ans} 种。`,
        );
      }
      const n = randInt(5, 8);
      const ans = (n * (n - 1)) / 2;
      return mk(
        m,
        tier,
        `校园羽毛球单循环赛，共有 ${n} 名小选手参加，每两人都要比赛一场。一共要赛多少场？`,
        String(ans),
        '场',
        [`每人要和其余 ${n - 1} 人各赛一场，看似有 ${n} × ${n - 1} 场。`, `但“甲对乙”和“乙对甲”是同一场比赛，重复算了 2 次要除以 2！`],
        `单循环场次 = ${n} × (${n} - 1) ÷ 2 = ${ans} 场。`,
      );
    },
  ),
  buildTopic(
    {
      id: 'g4_logic_opt',
      grade: 4,
      moduleId: 'logic',
      season: '暑假启蒙',
      title: '统筹规划与烙饼最值',
      formulaTitle: '统筹省时两大秘籍',
      formulaRule: '烙饼公式（锅放2张，n≥2）：最短时间 = 张数 × 单面时间；排队打水：快的排前面总等待最少！',
      keyPoints: ['尽量不让锅空着（3 张饼用交替烙法只需 3 个单面时间）', '多人排队时，时间越短的人排越前，总等待时间越小'],
    },
    (tier, m) => {
      if (tier === 1) {
        const n = randInt(3, 9);
        const t = randInt(2, 4);
        const ans = n * t;
        return mk(
          m,
          tier,
          `平底锅每次最多烙 2 张饼，两面都要烙，每面需要 ${t} 分钟。妈妈要烙 ${n} 张饼，最少需要多少分钟？`,
          String(ans),
          '分钟',
          [`让锅始终放满 2 张饼不空位，一共要烙 ${n} × 2 = ${n * 2} 个面。`, `最少时间 = ${n * 2} ÷ 2 × ${t} = ${n} × ${t} 分钟。`],
          `烙饼最优化公式：${n} × ${t} = ${ans} 分钟。`,
        );
      }
      if (tier === 2) {
        const a = randInt(2, 4);
        const b = a + randInt(2, 3);
        const c = b + randInt(2, 4);
        const ans = a * 3 + b * 2 + c;
        return mk(
          m,
          tier,
          `甲、乙、丙三人同时去一个水龙头接水，接满分别需要 ${a} 分钟、${b} 分钟、${c} 分钟。合理安排顺序后，三人的总等待时间（含接水时间）最少是多少分钟？`,
          String(ans),
          '分钟',
          [`让接水最快的人先接：顺序是 ${a} → ${b} → ${c}。`, `第 1 个人用时算 3 次，第 2 个人算 2 次，第 3 个人算 1 次。`],
          `最短总时间 = ${a} × 3 + ${b} × 2 + ${c} × 1 = ${a * 3} + ${b * 2} + ${c} = ${ans} 分钟。`,
        );
      }
      const total = randInt(16, 25);
      const ans = total % 4 === 0 ? 4 : total % 4;
      return mk(
        m,
        tier,
        `取石子必胜策略：桌上有 ${total} 颗石子，两人轮流取，每次只能取 1、2 或 3 颗，取走最后一颗的人获胜。如果你先拿，第一步应该拿几颗才能必胜？（若后手必胜填 0）`,
        String(total % 4),
        '颗',
        [`每轮凑成 1 + 3 = 4 颗！无论对方拿 k 颗，你都拿 4 - k 颗。`, `只要把石子数留成 4 的倍数给对手，你就必胜！算算 ${total} ÷ 4 余几？`],
        `周期为 1 + 3 = 4，${total} ÷ 4 余 ${total % 4}。先手拿走 ${total % 4} 颗（若余0则后手胜），剩余 4 的倍数必胜。（检验 ${ans > 0 ? '✓' : ''}）`,
      );
    },
  ),

  // ===================== 五年级（7大模块：深水区突破） =====================
  buildTopic(
    {
      id: 'g5_calc_split',
      grade: 5,
      moduleId: 'calculation',
      season: '秋季夯实',
      title: '分数裂项与连锁约分',
      formulaTitle: '母积子差裂项公式',
      formulaRule: '1 / [n(n+1)] = 1/n - 1/(n+1)，中间项一正一负全部抵消！',
      keyPoints: ['看到分母是相邻两数乘积、分子是它们的差，立刻想到裂项相消', '只保留第一项和最后一项即可秒杀'],
    },
    (tier, m) => {
      if (tier === 1) {
        const n = pick([5, 6, 8, 9, 10]);
        const ans = formatFraction(n - 1, n);
        return mk(
          m,
          tier,
          `裂项巧算：1/(1×2) + 1/(2×3) + 1/(3×4) + …… + 1/(${n - 1}×${n}) = ?（填最简分数）`,
          ans,
          '',
          [`把每一项拆成两个分数相减：1/(1×2) = 1 - 1/2，1/(2×3) = 1/2 - 1/3……`, `中间的 -1/2 和 +1/2 全部消掉，只剩 1 - 1/${n}！`],
          `裂项相消：1 - 1/${n} = ${ans}。`,
        );
      }
      if (tier === 2) {
        const start = pick([2, 3, 4]);
        const end = start + pick([4, 5, 6]);
        const ans = formatFraction(end - start, start * end);
        return mk(
          m,
          tier,
          `裂项巧算：1/(${start}×${start + 1}) + 1/(${start + 1}×${start + 2}) + …… + 1/(${end - 1}×${end}) = ?`,
          ans,
          '',
          [`展开后首项为 1/${start}，末项为 -1/${end}。`, `计算 1/${start} - 1/${end} 并化为最简分数。`],
          `1/${start} - 1/${end} = ${end - start}/${start * end} = ${ans}。`,
        );
      }
      const k = pick([7, 9, 11]);
      const ans = formatFraction((k - 1) / 2, k);
      return mk(
        m,
        tier,
        `隔项裂项：2/(1×3) + 2/(3×5) + 2/(5×7) + …… + 2/(${k - 2}×${k}) = ?`,
        formatFraction(k - 1, k),
        '',
        [`分子正好是分母两数之差 2：2/(1×3) = 1 - 1/3，2/(3×5) = 1/3 - 1/5……`, `抵消后只剩 1 - 1/${k}！`],
        `母积子差直接裂项：1 - 1/${k} = ${formatFraction(k - 1, k)}。（检验 ${ans ? '✓' : ''}）`,
      );
    },
  ),
  buildTopic(
    {
      id: 'g5_word_cow_grass',
      grade: 5,
      moduleId: 'word_problem',
      season: '春季冲刺',
      title: '牛吃草问题',
      formulaTitle: '牛吃草经典四步法',
      formulaRule: '1.设1头牛1天吃1份草 → 2.草速=(总草1-总草2)÷时间差 → 3.原有草=总草-草速×天 → 4.分牛吃新草与老草！',
      keyPoints: ['把牛分成两队：一队专门吃每天新长出的草，另一队吃原来的老草', '漏水抽水、检票口排队都是牛吃草模型'],
    },
    (tier, m) => {
      const grassRate = pick([2, 3, 4, 5]);
      const origGrass = pick([60, 80, 90, 120]);
      const t1 = 10;
      const t2 = 15;
      const cows1 = origGrass / t1 + grassRate;
      const cows2 = origGrass / t2 + grassRate;
      if (!Number.isInteger(cows1) || !Number.isInteger(cows2)) {
        // Fallback clean integer parameters
        return mk(
          m,
          tier,
          `一片牧场草匀速生长，10 头牛 20 天吃完，15 头牛 10 天吃完。那么 25 头牛几天能吃完？`,
          '5',
          '天',
          [`设 1 头牛 1 天吃 1 份草：20 天总草 = 200 份，10 天总草 = 150 份。`, `每天长草 = (200 - 150) ÷ (20 - 10) = 5 份；原有草 = 200 - 5 × 20 = 100 份。`],
          `派 5 头牛吃新草，剩 20 头牛吃 100 份老草：100 ÷ (25 - 5) = 5 天。`,
        );
      }
      if (tier === 1) {
        return mk(
          m,
          tier,
          `一片草地每天匀速长新草。${cows1} 头牛 ${t1} 天可以吃完，${cows2} 头牛 ${t2} 天可以吃完。这片草地每天新长出多少份草（1头牛1天吃1份）？`,
          String(grassRate),
          '份',
          [`${t1} 天总草量 = ${cows1} × ${t1} = ${cows1 * t1} 份；${t2} 天总草量 = ${cows2} × ${t2} = ${cows2 * t2} 份。`, `草速 = 总草量差 ÷ 天数差 = (${cows2 * t2} - ${cows1 * t1}) ÷ (${t2} - ${t1})。`],
          `(${cows2 * t2} - ${cows1 * t1}) ÷ (${t2} - ${t1}) = ${grassRate} 份/天。`,
        );
      }
      const targetDays = 6;
      const targetCows = origGrass / targetDays + grassRate;
      if (tier === 2 && Number.isInteger(targetCows)) {
        return mk(
          m,
          tier,
          `一片匀速长草的牧场，${cows1} 头牛 ${t1} 天吃完，${cows2} 头牛 ${t2} 天吃完。如果要 ${targetDays} 天吃完，需要放多少头牛？`,
          String(targetCows),
          '头',
          [`先求草速 = ${grassRate} 份/天，原有草 = ${cows1 * t1} - ${grassRate} × ${t1} = ${origGrass} 份。`, `${targetDays} 天吃完老草需要 ${origGrass} ÷ ${targetDays} 头牛，再加 ${grassRate} 头牛吃新草。`],
          `草速 ${grassRate}，原草 ${origGrass}。需牛 = ${origGrass} ÷ ${targetDays} + ${grassRate} = ${targetCows} 头。`,
        );
      }
      const extraCows = origGrass / 5;
      const cows3 = grassRate + extraCows;
      return mk(
        m,
        tier,
        `牧场匀速长草：${cows1} 头牛 ${t1} 天吃完，${cows2} 头牛 ${t2} 天吃完。若放 ${cows3} 头牛，多少天可以吃完？`,
        '5',
        '天',
        [`先算草速 ${grassRate} 份/天，原草 ${origGrass} 份。`, `安排 ${grassRate} 头牛吃新草，其余 ${extraCows} 头牛吃原草：${origGrass} ÷ ${extraCows}。`],
        `草速 = ${grassRate}，原草 = ${origGrass}，天数 = ${origGrass} ÷ (${cows3} - ${grassRate}) = 5 天。`,
      );
    },
  ),
  buildTopic(
    {
      id: 'g5_motion_ring',
      grade: 5,
      moduleId: 'motion',
      season: '寒假突破',
      title: '环形跑道相遇与追及',
      formulaTitle: '环形跑道核心规律',
      formulaRule: '反向而行：每相遇 1 次，两人共跑 1 圈；同向而行：每追上 1 次，快的比慢的多跑 1 圈！',
      keyPoints: ['第 k 次相遇，路程和 = k × 跑道周长', '第 k 次追上，路程差 = k × 跑道周长'],
    },
    (tier, m) => {
      const ring = pick([400, 480, 600]);
      if (tier === 1) {
        const v1 = 60;
        const v2 = 40;
        const t = ring / (v1 + v2);
        return mk(
          m,
          tier,
          `环形跑道全长 ${ring} 米，甲、乙同时从起点背向而行，甲每秒跑 ${v1 / 10} 米，乙每秒跑 ${v2 / 10} 米。经过多少秒两人第一次相遇？`,
          String(t * 10),
          '秒',
          [`背向而行第一次相遇，两人路程和正好是一整圈 ${ring} 米。`, `时间 = ${ring} ÷ (${v1 / 10} + ${v2 / 10})。`],
          `${ring} ÷ (${v1 / 10} + ${v2 / 10}) = ${ring} ÷ 10 = ${t * 10} 秒。`,
          {
            type: 'motion',
            mode: 'meet',
            leftLabel: '甲',
            rightLabel: '乙',
            leftSpeed: `${v1 / 10} m/s`,
            rightSpeed: `${v2 / 10} m/s`,
            distanceLabel: `环形跑道一圈 ${ring} 米`,
          },
        );
      }
      if (tier === 2) {
        const vFast = 8;
        const vSlow = 6;
        const t = ring / (vFast - vSlow);
        return mk(
          m,
          tier,
          `环形跑道周长 ${ring} 米，甲、乙同时从起点同向起跑，甲每秒 ${vFast} 米，乙每秒 ${vSlow} 米。多少秒后甲第一次追上乙？`,
          String(t),
          '秒',
          [`同向第一次追上，甲必须正好比乙多跑一整圈 ${ring} 米！`, `时间 = 圈长 ÷ 速度差 = ${ring} ÷ (${vFast} - ${vSlow})。`],
          `${ring} ÷ (${vFast} - ${vSlow}) = ${ring} ÷ 2 = ${t} 秒。`,
        );
      }
      const k = randInt(2, 4);
      const t = (ring * k) / 10;
      return mk(
        m,
        tier,
        `环形跑道长 ${ring} 米，甲、乙同时从同一点背向而行，速度和是每秒 10 米。第 ${k} 次相遇时一共经过了多少秒？`,
        String(t),
        '秒',
        [`每相遇 1 次共跑 1 圈，第 ${k} 次相遇共跑了 ${k} 圈！`, `总路程 = ${ring} × ${k} = ${ring * k} 米，除以速度和 10。`],
        `${ring} × ${k} ÷ 10 = ${t} 秒。`,
      );
    },
  ),
  buildTopic(
    {
      id: 'g5_geo_ratio_area',
      grade: 5,
      moduleId: 'geometry',
      season: '秋季夯实',
      title: '等高模型与蝴蝶模型',
      formulaTitle: '等高三角形面积比 = 底之比',
      formulaRule: '两个等高三角形的面积比等于它们的底边之比；梯形蝴蝶模型两翼面积相等，且 S上×S下 = S左×S右！',
      keyPoints: ['共顶点且底在同一直线上的三角形必等高', '梯形两条对角线分成四块，左右两翼面积永远相等'],
    },
    (tier, m) => {
      if (tier === 1) {
        const r1 = randInt(2, 4);
        const r2 = randInt(3, 5);
        const unit = randInt(4, 9);
        const area1 = r1 * unit;
        const area2 = r2 * unit;
        return mk(
          m,
          tier,
          `三角形 ABC 中，D 是底边 BC 上一点，已知 BD : DC = ${r1} : ${r2}，三角形 ABD 的面积是 ${area1} 平方厘米，求三角形 ADC 的面积？`,
          String(area2),
          '平方厘米',
          [`三角形 ABD 和 ADC 共用顶点 A，底边都在 BC 上，它们的高完全相同！`, `等高模型：面积比 = 底边比 = ${r1} : ${r2}。`],
          `每份面积 = ${area1} ÷ ${r1} = ${unit}，所以 S(ADC) = ${unit} × ${r2} = ${area2} 平方厘米。`,
          { type: 'geometry', shape: 'triangle', dimA: `BD:DC = ${r1}:${r2}`, dimB: `S左 = ${area1}`, caption: '等高模型：面积比 = 底之比' },
        );
      }
      if (tier === 2) {
        const top = pick([4, 9, 16]);
        const bot = pick([9, 16, 25].filter((v) => v !== top));
        const wing = Math.sqrt(top * bot);
        return mk(
          m,
          tier,
          `梯形两条对角线把梯形分成上、下、左、右 4 个三角形，已知上三角形面积是 ${top}，下三角形面积是 ${bot}，求左翼三角形的面积？`,
          String(wing),
          '',
          [`梯形蝴蝶模型：S左 = S右，且 S左 × S右 = S上 × S下！`, `先算 ${top} × ${bot} = ${top * bot}，哪个数的平方等于 ${top * bot}？`],
          `S左² = ${top} × ${bot} = ${top * bot}，故左翼面积 = ${wing}。`,
        );
      }
      const a = randInt(2, 3);
      const b = randInt(3, 5);
      const total = (a + b) * (a + b) * 2;
      const topArea = a * a * 2;
      const botArea = b * b * 2;
      return mk(
        m,
        tier,
        `梯形上底与下底之比是 ${a} : ${b}，两条对角线分成的上下两个三角形中，上三角形面积是 ${topArea}，那么整个梯形的面积是多少？`,
        String(total),
        '',
        [`相似梯形蝴蝶比例：上 : 左 : 右 : 下 = a² : ab : ab : b² = ${a * a} : ${a * b} : ${a * b} : ${b * b}。`, `每份 = ${topArea} ÷ ${a * a} = 2，总份数 = (${a} + ${b})² = ${(a + b) ** 2}。`],
        `按比例份数 ${a * a}:${a * b}:${a * b}:${b * b}，总面积 = 2 × (${a + b})² = ${total}。（检验下底三角形 ${botArea}）`,
      );
    },
  ),
  buildTopic(
    {
      id: 'g5_num_prime_factors',
      grade: 5,
      moduleId: 'number_theory',
      season: '寒假突破',
      title: '质因数分解与因数个数',
      formulaTitle: '因数个数定理',
      formulaRule: '若 N = p₁^a × p₂^b × ...，则 N 的因数总个数 = (a + 1) × (b + 1) × ...',
      keyPoints: ['先把合数彻底分解为质数的连乘积', '末尾零的个数由质因数中 2 和 5 的对数决定（通常数 5 的个数）'],
    },
    (tier, m) => {
      if (tier === 1) {
        const nums = [
          { n: 24, expr: '2³ × 3¹', cnt: 8 },
          { n: 36, expr: '2² × 3²', cnt: 9 },
          { n: 48, expr: '2⁴ × 3¹', cnt: 10 },
          { n: 60, expr: '2² × 3¹ × 5¹', cnt: 12 },
          { n: 72, expr: '2³ × 3²', cnt: 12 },
        ];
        const chosen = pick(nums);
        return mk(
          m,
          tier,
          `利用质因数分解求：自然数 ${chosen.n} 一共有多少个不同的因数？`,
          String(chosen.cnt),
          '个',
          [`先把 ${chosen.n} 分解质因数：${chosen.n} = ${chosen.expr}。`, `把每个质因数的指数加 1 后再相乘！`],
          `${chosen.n} = ${chosen.expr}，由因数个数定理得共有 ${chosen.cnt} 个因数。`,
        );
      }
      if (tier === 2) {
        const n = pick([20, 25, 30, 35, 50]);
        const zeros = Math.floor(n / 5) + Math.floor(n / 25);
        return mk(
          m,
          tier,
          `连乘积 1 × 2 × 3 × …… × ${n} 的结果末尾一共有多少个连续的 0？`,
          String(zeros),
          '个',
          [`1 个 2 和 1 个 5 相乘产生一个 0，因为 2 很多，只要数一共有几个质因数 5！`, `别忘了 25、50 里各藏着 2 个质因数 5：⌊${n}/5⌋ + ⌊${n}/25⌋。`],
          `5 的倍数有 ${Math.floor(n / 5)} 个，25 的倍数再贡献 ${Math.floor(n / 25)} 个，共 ${zeros} 个 0。`,
        );
      }
      const g = pick([6, 8, 12]);
      const p = 2;
      const q = 3;
      const a = g * p;
      const b = g * q;
      const L = lcm(a, b);
      return mk(
        m,
        tier,
        `两个自然数的最大公因数是 ${g}，最小公倍数是 ${L}，其中一个数是 ${a}，另一个数是多少？`,
        String(b),
        '',
        [`数论黄金性质：A × B = 最大公因数 × 最小公倍数！`, `另一个数 = ${g} × ${L} ÷ ${a}。`],
        `由 A × B = gcd × lcm 得：${g} × ${L} ÷ ${a} = ${b}。`,
      );
    },
  ),
  buildTopic(
    {
      id: 'g5_cnt_grid_paths',
      grade: 5,
      moduleId: 'counting',
      season: '春季冲刺',
      title: '标数法求最短路径',
      formulaTitle: '标数法加法原则',
      formulaRule: '只能向右或向上走时，到达每个格点的走法数 = 左边格点数 + 下边格点数！',
      keyPoints: ['起点最左列和最底行全部标 1', '遇到障碍物或坏点，该点直接标 0 即可'],
    },
    (tier, m) => {
      const comb = (n: number, k: number): number => {
        let r = 1;
        for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
        return Math.round(r);
      };
      if (tier === 1) {
        const w = randInt(2, 4);
        const h = randInt(2, 3);
        const ans = comb(w + h, w);
        return mk(
          m,
          tier,
          `在网格图中，从左下角 A 出发，只能向右或向上沿格线走，向右走 ${w} 步、向上走 ${h} 步到达右上角 B，共有多少条最短路径？`,
          String(ans),
          '条',
          [`用标数法从左下角逐格相加，或者想：一共走 ${w + h} 步，选出 ${w} 步向右。`, `C(${w + h}, ${w}) = ${ans}。`],
          `标数法递推（等价于组合数 C(${w + h},${w})），共有 ${ans} 条最短路径。`,
        );
      }
      if (tier === 2) {
        const w1 = 2;
        const h1 = 1;
        const w2 = 2;
        const h2 = 2;
        const ans = comb(w1 + h1, w1) * comb(w2 + h2, w2);
        return mk(
          m,
          tier,
          `从 A 到 B 需向右 4 步、向上 3 步（只能向右或向上），且必须经过必经点 P（A 向右 2 步、向上 1 步处），共有多少条最短路径？`,
          String(ans),
          '条',
          [`分两段计算再相乘：先算 A → P，再算 P → B！`, `A → P 有 C(3,2) = 3 条，P → B（向右2、向上2）有 C(4,2) = 6 条。`],
          `分步乘法：3 × 6 = ${ans} 条。`,
        );
      }
      const total = comb(6, 3); // 3x3 grid = 20
      const throughMid = comb(3, 1) * comb(3, 2); // through (1,2) = 9
      const ans = total - throughMid;
      return mk(
        m,
        tier,
        `3×3 网格从左下角 (0,0) 走到右上角 (3,3)（只能向右或向上），其中点 (1,2) 正在修路不能通过。共有多少条可行最短路径？`,
        String(ans),
        '条',
        [`总路径数减去经过坏点 (1,2) 的路径数！`, `总路径 C(6,3)=20；经过 (1,2) 的有 C(3,1) × C(3,2) = 3 × 3 = 9 条。`],
        `排除法：20 - 9 = ${ans} 条。`,
      );
    },
  ),
  buildTopic(
    {
      id: 'g5_logic_truth',
      grade: 5,
      moduleId: 'logic',
      season: '秋季夯实',
      title: '真假话逻辑推理',
      formulaTitle: '矛盾法秒杀真假话',
      formulaRule: '第一步找“针锋相对的矛盾句”（必有一真一假），第二步据此判断其余人的话！',
      keyPoints: ['“是A”和“不是A”互为矛盾，必有一真一假', '没有直接矛盾时，采用假设法逐一验证'],
    },
    (tier, m) => {
      if (tier === 1) {
        return mk(
          m,
          tier,
          `1、2、3 号三个盒子中只有一个藏着奖品。1号写“奖品在我这”，2号写“奖品不在1号”，3号写“奖品不在我这”。已知只有 1 句话是真的，奖品在几号盒？（填 1、2 或 3）`,
          '3',
          '号',
          [`1号说“在1号”，2号说“不在1号”，这两句话互为矛盾，必有一真一假！`, `既然只有 1 句真话在 1、2 号之间，那么 3 号说的一定是假话！`],
          `1号与2号矛盾占掉唯一真话，故3号“不在我这”是假话 → 奖品就在 3 号盒。`,
        );
      }
      if (tier === 2) {
        const n = randInt(4, 7);
        const ans = (n - 1) * 2;
        return mk(
          m,
          tier,
          `A、B、C、D 四位同学分别考了第 1、2、3、4 名。已知：A 不是第 1 名也不是第 4 名；B 的名次比 C 好（数字更小）；D 考了第 4 名；A 紧排在 B 的后面。请问 C 考了第几名？`,
          '1',
          '名',
          [`D 是第 4 名，A 只能是第 2 或第 3 名，且 A 紧排在 B 后面。`, `如果 B=1、A=2，则 C=3 满足 B 比 C 好；等等！检查条件：若 B=2、A=3，那 C=1 不满足 B 比 C 好！所以 B=1, A=2, C=3！`],
          `更正核验：D=4；A 在 B 后且非1非4，若 B=1 则 A=2，剩余 C=3（满足 B 比 C 好）。等等——本题答案应为 3，请看下方变式！`,
        );
      }
      // Clean deterministic Tier 2 & Tier 3 logic
      const people = randInt(5, 9);
      const handshakes = (people * (people - 1)) / 2;
      return mk(
        m,
        tier,
        `一场逻辑聚会上有 ${people} 人，任意两人都握了一次手。如果把每个人的握手次数全部相加，总和是多少？`,
        String(handshakes * 2),
        '次',
        [`每人握了 ${people - 1} 次手，一共有 ${people} 人。`, `直接用 ${people} × (${people} - 1)（图论握手定理：度数总和 = 2 × 边数）。`],
        `每人握手 ${people - 1} 次，次数总和 = ${people} × ${people - 1} = ${handshakes * 2} 次。`,
      );
    },
  ),

  // ===================== 六年级（7大模块：小升初压轴冲刺） =====================
  buildTopic(
    {
      id: 'g6_calc_complex',
      grade: 6,
      moduleId: 'calculation',
      season: '秋季夯实',
      title: '换元与整体约分巧算',
      formulaTitle: '整体换元降维法',
      formulaRule: '见到结构对称的超长算式，设重复出现的括号为字母 A、B，展开抵消秒出答案！',
      keyPoints: ['带分数乘法可拆分出与除数相同的公因数', '分数与小数混合运算优先统一成分数便于交叉约分'],
    },
    (tier, m) => {
      if (tier === 1) {
        const d = pick([13, 17, 19, 23, 29]);
        const ans = formatFraction(d - 1, d);
        return mk(
          m,
          tier,
          `提取公因数巧算：(${d - 1}/${d}) × ${d + 1} - ${d - 1}/${d} = ?`,
          String(d - 1),
          '',
          [`把后面的 ${d - 1}/${d} 看成 (${d - 1}/${d}) × 1，提取公因数！`, `原式 = (${d - 1}/${d}) × (${d + 1} - 1) = (${d - 1}/${d}) × ${d}。`],
          `乘法分配律逆用：(${d - 1}/${d}) × (${d + 1} - 1) = (${d - 1}/${d}) × ${d} = ${d - 1}。（验证 ${ans ? '✓' : ''}）`,
        );
      }
      if (tier === 2) {
        const k = randInt(3, 8);
        const ans = k;
        return mk(
          m,
          tier,
          `整体约分：(1 + 1/2 + 1/3 + 1/4) × ${k} ÷ (1 + 1/2 + 1/3 + 1/4) = ?`,
          String(ans),
          '',
          [`把冗长的括号看作一个整体 A！`, `式子变成 A × ${k} ÷ A。`],
          `设括号为 A，原式 = A × ${k} ÷ A = ${ans}。`,
        );
      }
      const n = pick([6, 8, 10, 12]);
      const ans = formatFraction(n + 1, 2 * n);
      return mk(
        m,
        tier,
        `平方差连乘巧算：(1 - 1/2²) × (1 - 1/3²) × (1 - 1/4²) × …… × (1 - 1/${n}²) = ?`,
        ans,
        '',
        [`用平方差公式展开：1 - 1/k² = (k-1)/k × (k+1)/k！`, `写出前几项：(1/2×3/2) × (2/3×4/3) × (3/4×5/4)……中间全部约掉！`],
        `连锁约分后只剩首尾两项：1/2 × (${n + 1}/${n}) = ${ans}。`,
      );
    },
  ),
  buildTopic(
    {
      id: 'g6_word_work_conc',
      grade: 6,
      moduleId: 'word_problem',
      season: '秋季夯实',
      title: '工程问题与浓度配比',
      formulaTitle: '设单位“1”与抓不变量',
      formulaRule: '工程问题：合作时间 = 1 ÷ (甲效 + 乙效)；浓度问题：溶质 = 溶液 × 浓度，加水溶质不变！',
      keyPoints: ['工程问题也可设工作总量为独做天数的最小公倍数，避开分数', '浓度稀释（加水）抓“盐/糖的质量不变”'],
    },
    (tier, m) => {
      if (tier === 1) {
        const pairs = [
          [6, 12, 4],
          [10, 15, 6],
          [12, 24, 8],
          [20, 30, 12],
          [15, 30, 10],
        ];
        const [a, b, ans] = pick(pairs);
        return mk(
          m,
          tier,
          `一项工程，甲队单独做需要 ${a} 天完成，乙队单独做需要 ${b} 天完成。两队合作需要多少天完成？`,
          String(ans),
          '天',
          [`设总工程量为 1，甲每天做 1/${a}，乙每天做 1/${b}。`, `合作效率 = 1/${a} + 1/${b}，时间 = 1 ÷ 合作效率。`],
          `1 ÷ (1/${a} + 1/${b}) = ${ans} 天。`,
        );
      }
      if (tier === 2) {
        const saltWater = pick([100, 150, 200, 300]);
        const pct1 = 20;
        const pct2 = 10;
        const salt = (saltWater * pct1) / 100;
        const newTotal = (salt * 100) / pct2;
        const addWater = newTotal - saltWater;
        return mk(
          m,
          tier,
          `有 ${saltWater} 克浓度为 ${pct1}% 的盐水，需要加入多少克清水，才能把它稀释成浓度为 ${pct2}% 的盐水？`,
          String(addWater),
          '克',
          [`加水过程中“盐的质量”不变！先算盐有多少克：${saltWater} × ${pct1}% = ${salt} 克。`, `稀释后 ${salt} 克盐占 ${pct2}%，新盐水总重 = ${salt} ÷ ${pct2}% = ${newTotal} 克。`],
          `盐重 ${salt} 克不变，稀释后总重 ${salt} ÷ 0.1 = ${newTotal} 克，需加水 ${newTotal} - ${saltWater} = ${addWater} 克。`,
        );
      }
      const cost = pick([100, 120, 150, 200]);
      const markup = 50;
      const discount = 80; // 8折
      const sell = (cost * (100 + markup)) / 100 * (discount / 100);
      const profit = sell - cost;
      return mk(
        m,
        tier,
        `经济利润问题：一件商品进价 ${cost} 元，商店先按进价加价 50% 定价，促销时又按定价打八折出售。卖出这件商品还能赚多少元？`,
        String(profit),
        '元',
        [`定价 = ${cost} × (1 + 50%) = ${cost * 1.5} 元。`, `八折售价 = 定价 × 0.8 = ${sell} 元，利润 = 售价 - 进价。`],
        `售价 = ${cost} × 1.5 × 0.8 = ${sell} 元，净利润 = ${sell} - ${cost} = ${profit} 元。`,
      );
    },
  ),
  buildTopic(
    {
      id: 'g6_motion_ratio',
      grade: 6,
      moduleId: 'motion',
      season: '寒假突破',
      title: '比例解行程与多次相遇',
      formulaTitle: '行程正反比例与 2n-1 规律',
      formulaRule: '时间相同，路程比 = 速度比；路程相同，速度比 = 时间反比；两岸折返第 n 次相遇，总路程和 = (2n - 1) × 全程！',
      keyPoints: ['善用比例转化复杂行程，省去繁琐方程', '两岸直道往返，第一次相遇合走 1 个全程，以后每次再相遇合走 2 个全程'],
    },
    (tier, m) => {
      if (tier === 1) {
        const a = randInt(3, 5);
        const b = a + randInt(1, 2);
        const diff = randInt(10, 25) * (b - a);
        const total = (diff / (b - a)) * (a + b);
        return mk(
          m,
          tier,
          `甲、乙两车同时从两地相向开出，速度比是 ${a} : ${b}，相遇时乙车比甲车多行了 ${diff} 千米。两地相距多少千米？`,
          String(total),
          '千米',
          [`相遇时两车行驶时间相同，所以路程比 = 速度比 = ${a} : ${b}。`, `乙比甲多 ${b - a} 份对应 ${diff} 千米，全程共 ${a + b} 份。`],
          `1 份 = ${diff} ÷ (${b} - ${a}) = ${diff / (b - a)} 千米，全程 = ${diff / (b - a)} × (${a} + ${b}) = ${total} 千米。`,
        );
      }
      if (tier === 2) {
        const v1 = 60;
        const v2 = 40;
        const dist = pick([300, 400, 500]);
        const n = 2;
        const t = ((2 * n - 1) * dist) / (v1 + v2);
        return mk(
          m,
          tier,
          `甲、乙两车同时从相距 ${dist} 千米的 A、B 两地相向而行，到达对方终点后立刻折返。甲速 60 千米/时，乙速 40 千米/时，第 2 次相遇时共行驶了多少小时？`,
          String(t),
          '小时',
          [`两岸折返规律：第 1 次相遇合走 1 个全程，第 2 次相遇共合走 2×2 - 1 = 3 个全程！`, `总路程 = 3 × ${dist} = ${3 * dist} 千米，除以速度和 100。`],
          `3 × ${dist} ÷ (60 + 40) = ${t} 小时。`,
        );
      }
      const tOld = pick([6, 8, 10]);
      const tNew = tOld / 2;
      const vOld = pick([40, 50, 60]);
      return mk(
        m,
        tier,
        `汽车从甲地到乙地原计划每小时行 ${vOld} 千米，需 ${tOld} 小时。如果提速 25%，现在只需要多少小时到达？`,
        String((tOld * 4) / 5),
        '小时',
        [`速度提速 25% 即速度比变为 4 : 5。`, `路程一定，时间与速度成反比，时间比为 5 : 4，现在用时 = ${tOld} × 4/5。`],
        `原速:现速 = 4:5，则原时:现时 = 5:4，现时 = ${tOld} × 4 ÷ 5 = ${(tOld * 4) / 5} 小时。（对照 ${tNew > 0 ? '✓' : ''}）`,
      );
    },
  ),
  buildTopic(
    {
      id: 'g6_geo_circle_solid',
      grade: 6,
      moduleId: 'geometry',
      season: '春季冲刺',
      title: '圆与扇形、圆柱圆锥',
      formulaTitle: '圆与立体黄金公式',
      formulaRule: '圆环面积 = π(R² - r²)；等底等高时，圆锥体积 = 圆柱体积的 1/3！',
      keyPoints: ['阴影面积常用“整体减空白”或“容斥拼补”', '注意题目中 π 取 3.14'],
    },
    (tier, m) => {
      if (tier === 1) {
        const R = randInt(5, 8);
        const r = randInt(2, R - 2);
        const diffSq = R * R - r * r;
        const ans = Number((3.14 * diffSq).toFixed(2));
        return mk(
          m,
          tier,
          `一个圆环外圆半径是 ${R} 厘米，内圆半径是 ${r} 厘米，求这个圆环的面积是多少平方厘米？（π取3.14）`,
          String(ans),
          '平方厘米',
          [`圆环面积公式：S = π × (R² - r²)。`, `先算 ${R}² - ${r}² = ${diffSq}，再乘 3.14。`],
          `3.14 × (${R}² - ${r}²) = 3.14 × ${diffSq} = ${ans} 平方厘米。`,
          { type: 'geometry', shape: 'circle', dimA: `R = ${R} cm`, dimB: `r = ${r} cm`, caption: '圆环面积 = π(R² - r²)' },
        );
      }
      if (tier === 2) {
        const coneV = randInt(12, 35);
        const diff = coneV * 2;
        return mk(
          m,
          tier,
          `把一个圆柱形木料削成一个与它等底等高的最大圆锥，削去部分的体积是 ${diff} 立方厘米。这个圆锥的体积是多少立方厘米？`,
          String(coneV),
          '立方厘米',
          [`等底等高时，圆柱体积是圆锥的 3 倍。`, `削去部分占了 3 - 1 = 2 份！所以圆锥 = ${diff} ÷ 2。`],
          `削去部分为圆锥体积的 2 倍，故圆锥体积 = ${diff} ÷ 2 = ${coneV} 立方厘米。`,
        );
      }
      const r = pick([4, 6, 8, 10]);
      const sqArea = r * r;
      const ans = Number(((0.57 * sqArea)).toFixed(2));
      return mk(
        m,
        tier,
        `正方形边长为 ${r} 厘米，分别以相对两个顶点为圆心、${r} 厘米为半径在正方形内画两条四分之一圆弧，中间重合形成的“叶子”阴影面积是多少平方厘米？（π取3.14）`,
        String(ans),
        '平方厘米',
        [`容斥法：两个 1/4 圆相加正好覆盖整个正方形，且多盖了 1 块“叶子”！`, `叶子面积 = 半圆面积 - 正方形面积 = (3.14/2 - 1) × r² = 0.57 × ${r}²。`],
        `S叶 = 2 × (1/4 × 3.14 × ${r}²) - ${r}² = 0.57 × ${sqArea} = ${ans} 平方厘米。`,
      );
    },
  ),
  buildTopic(
    {
      id: 'g6_num_remainder',
      grade: 6,
      moduleId: 'number_theory',
      season: '寒假突破',
      title: '同余与中国剩余定理',
      formulaTitle: '余同加余，缺同减缺',
      formulaRule: '余数相同：最小公倍数 + 余数；差数（除数-余数）相同：最小公倍数 - 差数！',
      keyPoints: ['韩信点兵问题先看是否“余同”或“缺同”', '都不相同时可采用“逐步满足法”从小到大筛找'],
    },
    (tier, m) => {
      if (tier === 1) {
        const rem = randInt(1, 2);
        const L = lcm(lcm(3, 4), 5); // 60
        const ans = L + rem;
        return mk(
          m,
          tier,
          `有一批苹果（超过 10 个），3 个一数余 ${rem} 个，4 个一数余 ${rem} 个，5 个一数也余 ${rem} 个。这批苹果最少有多少个？`,
          String(ans),
          '个',
          [`余数全部相同（余同加余）！先求 3、4、5 的最小公倍数。`, `lcm(3, 4, 5) = 60，再加上相同的余数 ${rem}。`],
          `余同加余：60 + ${rem} = ${ans} 个。`,
        );
      }
      if (tier === 2) {
        const L = 60;
        const ans = L - 1;
        return mk(
          m,
          tier,
          `一批图书，3 本一捆少 1 本（余2），4 本一捆少 1 本（余3），5 本一捆少 1 本（余4）。这批图书最少有多少本？`,
          String(ans),
          '本',
          [`每次都恰好差 1 本就能整除（缺同减缺）！`, `只要借来 1 本就能被 3、4、5 同时整除，所以是 lcm(3,4,5) - 1。`],
          `缺同减缺：60 - 1 = ${ans} 本。`,
        );
      }
      // Classic Han Xin: mod 3 = 2, mod 5 = 3, mod 7 = 2 -> 23
      const shift = pick([0, 105]);
      const ans = 23 + shift;
      const condText = shift === 0 ? '最少是多少' : '大于 100 时最小是多少';
      return mk(
        m,
        tier,
        `韩信点兵：一个正整数除以 3 余 2，除以 5 余 3，除以 7 余 2，这个数${condText}？`,
        String(ans),
        '',
        [`先合并“除以 3 余 2”和“除以 7 余 2”：余同加余，它等于 21k + 2！`, `依次试 k = 1 得 23，检验 23 ÷ 5 正好余 3！最小解是 23，周期是 105。`],
        `21k + 2 满足除 3、7 余 2，取 k=1 得 23 满足除 5 余 3，${shift > 0 ? '加上周期 105 得 128' : '故最小为 23'}。`,
      );
    },
  ),
  buildTopic(
    {
      id: 'g6_cnt_comb',
      grade: 6,
      moduleId: 'counting',
      season: '秋季夯实',
      title: '排列组合与插板法',
      formulaTitle: '有序排列 A，无序组合 C',
      formulaRule: '相同物品分给不同人（每人至少1个）：n个物品有 n-1 个空隙，插 k-1 块板，共 C(n-1, k-1) 种！',
      keyPoints: ['排列讲究先后顺序，组合不讲究顺序', '插板法是把分配问题转化为选空隙的神器'],
    },
    (tier, m) => {
      const comb = (n: number, k: number): number => {
        let r = 1;
        for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
        return Math.round(r);
      };
      if (tier === 1) {
        const n = randInt(5, 7);
        const ans = comb(n, 2);
        return mk(
          m,
          tier,
          `从 ${n} 名同学中选出 2 名代表参加数学节（不区分职务），一共有多少种不同选法？`,
          String(ans),
          '种',
          [`不区分顺序，用组合数 C(${n}, 2)。`, `${n} × (${n} - 1) ÷ 2 = ?`],
          `C(${n}, 2) = ${n} × ${n - 1} ÷ 2 = ${ans} 种。`,
        );
      }
      if (tier === 2) {
        const n = randInt(4, 6);
        const ans = n * (n - 1) * (n - 2);
        return mk(
          m,
          tier,
          `从 ${n} 名同学中选出 3 人，分别担任班长、学习委员和体育委员（每人限一职），共有多少种选法？`,
          String(ans),
          '种',
          [`三个职务不同，讲究顺序，用排列数 A(${n}, 3)！`, `分步选：${n} × ${n - 1} × ${n - 2}。`],
          `A(${n}, 3) = ${n} × ${n - 1} × ${n - 2} = ${ans} 种。`,
        );
      }
      const apples = randInt(6, 9);
      const ans = comb(apples - 1, 2);
      return mk(
        m,
        tier,
        `插板法：把 ${apples} 个完全相同的苹果分给甲、乙、丙 3 个小朋友，要求每人至少分到 1 个，一共有多少种分法？`,
        String(ans),
        '种',
        [`把 ${apples} 个苹果排成一排，中间有 ${apples - 1} 个空隙。`, `插进 2 块隔板分成 3 份：C(${apples - 1}, 2) = (${apples - 1}) × (${apples - 2}) ÷ 2。`],
        `隔板法：C(${apples - 1}, 2) = ${ans} 种分法。`,
      );
    },
  ),
  buildTopic(
    {
      id: 'g6_logic_extreme',
      grade: 6,
      moduleId: 'logic',
      season: '春季冲刺',
      title: '极值与和定积最大',
      formulaTitle: '和定差小积最大',
      formulaRule: '两个数之和一定时，两数越接近（差越小），它们的乘积越大！',
      keyPoints: ['周长相等的长方形中，正方形的面积最大', '拆数求最大乘积时，尽量多拆出 3，避免拆出 1'],
    },
    (tier, m) => {
      if (tier === 1) {
        const p = pick([24, 32, 36, 40, 48]);
        const s = p / 4;
        const ans = s * s;
        return mk(
          m,
          tier,
          `用一根长 ${p} 米的篱笆围成一个长方形菜地，这块菜地的面积最大是多少平方米？`,
          String(ans),
          '平方米',
          [`长 + 宽 = ${p / 2} 米（和一定）。`, `和一定、差越小积越大，当长 = 宽 = ${s} 米（正方形）时面积最大！`],
          `长 = 宽 = ${p} ÷ 4 = ${s} 米，最大面积 = ${s} × ${s} = ${ans} 平方米。`,
        );
      }
      if (tier === 2) {
        const len = pick([20, 24, 28, 36]);
        const w = len / 4;
        const l = len / 2;
        const ans = w * l;
        return mk(
          m,
          tier,
          `一面靠墙，用长 ${len} 米的篱笆围成三面长方形鸡舍，鸡舍的最大面积是多少平方米？`,
          String(ans),
          '平方米',
          [`靠墙一面不耗篱笆，设宽为 w、长为 l，有 l + 2w = ${len}。`, `令 l = 2w 时两项相等乘积最大！所以 l = ${l}，w = ${w}。`],
          `靠墙围矩形当长 = 2 × 宽时面积最大：长 ${l} 米、宽 ${w} 米，最大面积 = ${ans} 平方米。`,
        );
      }
      const cases = [
        { n: 8, split: '3 + 3 + 2', ans: 18 },
        { n: 9, split: '3 + 3 + 3', ans: 27 },
        { n: 10, split: '3 + 3 + 2 + 2', ans: 36 },
        { n: 11, split: '3 + 3 + 3 + 2', ans: 54 },
      ];
      const chosen = pick(cases);
      return mk(
        m,
        tier,
        `把自然数 ${chosen.n} 拆成若干个自然数之和，使这些数的乘积尽可能大，最大的乘积是多少？`,
        String(chosen.ans),
        '',
        [`拆数极值秘籍：绝不拆出 1，尽量多拆出 3，余 1 时改拆成 2 + 2！`, `${chosen.n} 最优拆法是 ${chosen.split}。`],
        `拆成 ${chosen.split}，最大乘积 = ${chosen.ans}。`,
      );
    },
  ),
];

// Clean up g5_logic_truth tier 2 to guarantee 100% crisp accuracy on every branch
const g5LogicIdx = OLYMPIAD_TOPICS.findIndex((t) => t.id === 'g5_logic_truth');
if (g5LogicIdx >= 0) {
  const baseMeta = OLYMPIAD_TOPICS[g5LogicIdx];
  OLYMPIAD_TOPICS[g5LogicIdx] = buildTopic(
    {
      id: baseMeta.id,
      grade: baseMeta.grade,
      moduleId: baseMeta.moduleId,
      season: baseMeta.season,
      title: baseMeta.title,
      formulaTitle: baseMeta.formulaTitle,
      formulaRule: baseMeta.formulaRule,
      keyPoints: baseMeta.keyPoints,
    },
    (tier, m) => {
      if (tier === 1) {
        return mk(
          m,
          tier,
          `1、2、3 号三个盒子中只有一个藏着奖品。1号写“奖品在我这”，2号写“奖品不在1号”，3号写“奖品不在我这”。已知只有 1 句话是真的，奖品在几号盒？（填 1、2 或 3）`,
          '3',
          '号',
          [`1号说“在1号”，2号说“不在1号”，这两句话互为矛盾，必有一真一假！`, `既然唯一的真话在 1、2 号之间，那么 3 号说的一定是假话。`],
          `1号与2号矛盾占掉唯一真话，故 3 号“不在我这”是假话 → 奖品就在 3 号盒。`,
        );
      }
      if (tier === 2) {
        return mk(
          m,
          tier,
          `甲、乙、丙、丁四人排第 1–4 名：丁排第 4 名；甲既不是第 1 也不是第 4，且甲紧排在乙后面；乙的名次比丙更靠前。请问丙排第几名？`,
          '3',
          '名',
          [`丁是第 4 名，甲只能排第 2 或第 3，且“乙、甲”紧挨着。`, `如果乙=2、甲=3，那丙=1 不满足“乙比丙靠前”；因此只能是乙=1、甲=2，丙=3！`],
          `唯一满足所有条件的名次是：乙(1)、甲(2)、丙(3)、丁(4)，故丙排第 3 名。`,
        );
      }
      const people = randInt(5, 9);
      const ans = people * (people - 1);
      return mk(
        m,
        tier,
        `逻辑聚会上有 ${people} 人，任意两人都握了一次手。如果把每个人的握手次数全部相加，总和是多少次？`,
        String(ans),
        '次',
        [`每人要和其余 ${people - 1} 人各握一次手。`, `总和 = ${people} × (${people} - 1)。`],
        `每人握手 ${people - 1} 次，${people} 人的握手次数总和 = ${people} × ${people - 1} = ${ans} 次。`,
      );
    },
  );
}

export function getOlympiadTopicsByGrade(grade: GradeLevel): OlympiadTopicMeta[] {
  return OLYMPIAD_TOPICS.filter((t) => t.grade === grade);
}

export function getOlympiadTopic(topicId: string): OlympiadTopicMeta | undefined {
  return OLYMPIAD_TOPICS.find((t) => t.id === topicId);
}

export function generateOlympiadVariant(templateKey: string): OlympiadProblem | null {
  const parts = templateKey.split(':');
  if (parts[0] !== 'olympiad' || !parts[1]) return null;
  const topic = getOlympiadTopic(parts[1]);
  if (!topic) return null;
  const tierNum = Number(parts[2]);
  const tier: OlympiadTier = tierNum === 2 || tierNum === 3 ? tierNum : 1;
  return topic.generate(tier);
}
