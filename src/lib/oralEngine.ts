import type { CalculationStage, GradeLevel, OralProblem, OralTopic } from '../types';
import { formatDecimal, formatFraction, gcd, lcm, pick, randInt, uid } from './mathUtils';

export const STAGE_META: Record<
  CalculationStage,
  { badge: string; name: string; fullTitle: string; note: string; count: number }
> = {
  explore: {
    badge: '第一关',
    name: '初探秘境',
    fullTitle: '第一关 · 初探秘境（口算）',
    note: '快速心算直出答案，稳准优先',
    count: 12,
  },
  sail: {
    badge: '第二关',
    name: '轻舟破浪',
    fullTitle: '第二关 · 轻舟破浪（竖式计算）',
    note: '请在草稿纸上列竖式演算，页面只填最终答案',
    count: 4,
  },
  canyon: {
    badge: '第三关',
    name: '飞跃峡谷',
    fullTitle: '第三关 · 飞跃峡谷（脱式巧算）',
    note: '先观察运算顺序与凑整技巧，草稿纸分步算后填答案',
    count: 2,
  },
};

export const ORAL_TOPICS: OralTopic[] = [
  // 一年级
  { id: 'g1_mix', grade: 1, title: '一年级综合口算', subtitle: '20以内加减、整十数与连加连减混合', answerHint: '输入整数', stage: 'explore' },
  { id: 'g1_add10', grade: 1, title: '10以内加减法', subtitle: '夯实10以内数的分合与口算反射', answerHint: '输入整数', stage: 'explore' },
  { id: 'g1_add20', grade: 1, title: '20以内进位加与退位减', subtitle: '凑十法与破十法专项训练', answerHint: '输入整数', stage: 'explore' },
  { id: 'g1_add100_tens', grade: 1, title: '100以内整十数与一位数', subtitle: '两位数加减一位数及整十数', answerHint: '输入整数', stage: 'explore' },
  { id: 'g1_vertical', grade: 1, title: '100以内竖式加减', subtitle: '两位数进位加与退位减（草稿纸列竖式）', answerHint: '输入整数', stage: 'sail' },
  { id: 'g1_chain20', grade: 1, title: '连加连减与小括号脱式', subtitle: '两步连续运算与含括号顺序训练', answerHint: '输入整数', stage: 'canyon' },

  // 二年级
  { id: 'g2_mix', grade: 2, title: '二年级综合口算', subtitle: '100以内加减、表内乘除与乘加乘减', answerHint: '输入整数', stage: 'explore' },
  { id: 'g2_addsub100', grade: 2, title: '100以内两位数加减', subtitle: '含进位加法与退位减法口算', answerHint: '输入整数', stage: 'explore' },
  { id: 'g2_mul99', grade: 2, title: '表内乘法（九九口诀）', subtitle: '2–9 乘法口诀熟练度冲刺', answerHint: '输入整数', stage: 'explore' },
  { id: 'g2_div99', grade: 2, title: '表内除法', subtitle: '由乘法口诀逆推商数', answerHint: '输入整数', stage: 'explore' },
  { id: 'g2_vertical', grade: 2, title: '百以内/三位数竖式笔算', subtitle: '进退位加减与两位数乘一位数竖式', answerHint: '输入整数', stage: 'sail' },
  { id: 'g2_mul_add', grade: 2, title: '乘加乘减与括号脱式', subtitle: '先乘除后加减、有括号先算括号内', answerHint: '输入整数', stage: 'canyon' },

  // 三年级
  { id: 'g3_mix', grade: 3, title: '三年级综合口算', subtitle: '三位数加减、两三位数乘除一位数口算', answerHint: '输入整数', stage: 'explore' },
  { id: 'g3_addsub1000', grade: 3, title: '万以内三位数加减', subtitle: '三位数加减法心算与凑整', answerHint: '输入整数', stage: 'explore' },
  { id: 'g3_mul_1d', grade: 3, title: '多位数乘一位数', subtitle: '两三位数乘一位数拆位口算', answerHint: '输入整数', stage: 'explore' },
  { id: 'g3_div_1d', grade: 3, title: '两三位数除以一位数', subtitle: '整十整百及无余数除法口算', answerHint: '输入整数', stage: 'explore' },
  { id: 'g3_vertical', grade: 3, title: '两位数乘两位数与除法竖式', subtitle: '草稿纸列竖式演算，页面填最终答案', answerHint: '输入整数', stage: 'sail' },
  { id: 'g3_mixed', grade: 3, title: '四则混合脱式计算', subtitle: '含小括号与两级运算综合脱式', answerHint: '输入整数', stage: 'canyon' },
  { id: 'g3_div_rem', grade: 3, title: '带余数除法专项', subtitle: '结果格式如 7余2 或 7...2', answerHint: '如 7余2 或 7...2', stage: 'sail' },

  // 四年级
  { id: 'g4_mix', grade: 4, title: '四年级综合口算', subtitle: '小数加减、凑整巧算与两位数除口算', answerHint: '整数或小数', stage: 'explore' },
  { id: 'g4_dec_addsub', grade: 4, title: '小数加减法口算', subtitle: '一位与两位小数对齐加减，末尾化简', answerHint: '如 3.45', stage: 'explore' },
  { id: 'g4_clever', grade: 4, title: '运算律凑整口算', subtitle: '25×4、125×8 与拆分凑整速算', answerHint: '输入整数', stage: 'explore' },
  { id: 'g4_div_2d', grade: 4, title: '除数是两位数的口算', subtitle: '商不变性质与估算试商', answerHint: '输入整数', stage: 'explore' },
  { id: 'g4_vertical', grade: 4, title: '三位数乘除两位数竖式', subtitle: '三位数×两位数与三位数÷两位数笔算', answerHint: '输入整数', stage: 'sail' },
  { id: 'g4_mixed', grade: 4, title: '运算律脱式巧算', subtitle: '乘法分配律、结合律与括号混合巧算', answerHint: '输入整数', stage: 'canyon' },

  // 五年级（对齐学而思《数感小超市·10月》标准难度）
  { id: 'g5_mix', grade: 5, title: '五年级综合口算（数感标准）', subtitle: '小数加减、小数乘整数、小数/整数除整数', answerHint: '整数或小数', stage: 'explore' },
  { id: 'g5_dec_addsub', grade: 5, title: '小数加减口算（1–2位小数）', subtitle: '如 0.75+1.23、97.8-17.2、5.75+4.25', answerHint: '如 1.98', stage: 'explore' },
  { id: 'g5_dec_mul_int', grade: 5, title: '小数乘一位整数口算', subtitle: '如 0.12×3、10.8×5、15.4×2、7.7×6', answerHint: '如 30.8', stage: 'explore' },
  { id: 'g5_dec_div_int', grade: 5, title: '小数/整数除整数口算', subtitle: '如 50.22÷9、20÷8、18÷5、49.5÷10', answerHint: '如 5.58', stage: 'explore' },
  { id: 'g5_vertical', grade: 5, title: '小数乘除竖式计算', subtitle: '如 2.1×8.5、8.05÷2.3、1.1÷0.25（草稿纸演算）', answerHint: '整数或小数', stage: 'sail' },
  { id: 'g5_mixed', grade: 5, title: '小数与括号脱式巧算', subtitle: '如 310÷25×(6-1)、3.3÷1.1+0.4×2.5', answerHint: '整数或小数', stage: 'canyon' },
  { id: 'g5_equation', grade: 5, title: '简易方程求 x', subtitle: '一步与两步一元一次方程', answerHint: '输入 x 的值', stage: 'sail' },
  { id: 'g5_frac_addsub', grade: 5, title: '异分母分数加减', subtitle: '通分计算并化为最简分数（如 3/4）', answerHint: '最简分数如 3/4', stage: 'explore' },
  { id: 'g5_factor_mult', grade: 5, title: '公因数与公倍数', subtitle: '快速求最大公因数或最小公倍数', answerHint: '输入整数', stage: 'explore' },

  // 六年级
  { id: 'g6_mix', grade: 6, title: '六年级综合口算', subtitle: '分数乘除、百分数与 π 常用倍数速算', answerHint: '分数/小数/整数', stage: 'explore' },
  { id: 'g6_frac_muldiv', grade: 6, title: '分数乘除法口算', subtitle: '交叉约分后再相乘，结果化最简', answerHint: '如 2/3 或整数', stage: 'explore' },
  { id: 'g6_percent', grade: 6, title: '百分数与小数速算', subtitle: '求一个数的百分之几与折扣速算', answerHint: '整数或小数', stage: 'explore' },
  { id: 'g6_circle_pi', grade: 6, title: '圆与 π 常用倍数', subtitle: 'π 取 3.14，熟记 1π–10π 及面积速算', answerHint: '输入小数', stage: 'explore' },
  { id: 'g6_vertical', grade: 6, title: '复杂小数竖式与解比例', subtitle: '小数乘除笔算与比例基本性质求 x', answerHint: '整数或小数', stage: 'sail' },
  { id: 'g6_mixed', grade: 6, title: '分小百四则混合巧算', subtitle: '小数、分数、百分数混合凑整脱式', answerHint: '整数或小数', stage: 'canyon' },
];

export function getOralTopicsByGrade(grade: GradeLevel): OralTopic[] {
  return ORAL_TOPICS.filter((t) => t.grade === grade);
}

/** Exact decimal string from an integer divided by 10^scale (zero floating-point drift). */
function fmtScaled(intVal: number, scale: number): string {
  const neg = intVal < 0 ? '-' : '';
  const abs = Math.abs(Math.round(intVal));
  if (scale <= 0) return `${neg}${abs}`;
  const str = String(abs).padStart(scale + 1, '0');
  const intPart = str.slice(0, str.length - scale);
  const fracPart = str.slice(str.length - scale).replace(/0+$/, '');
  return fracPart ? `${neg}${intPart}.${fracPart}` : `${neg}${intPart}`;
}

/** Format operand preserving intended decimal places when clean (e.g. 0.75, 97.8, 10.8). */
function fmtOperand(intVal: number, scale: number): string {
  return fmtScaled(intVal, scale);
}

function makeProblem(
  grade: GradeLevel,
  topicId: string,
  questionText: string,
  correctAnswer: string,
  explanation: string,
  stageOverride?: CalculationStage,
  answerHintOverride?: string,
): OralProblem {
  const meta = ORAL_TOPICS.find((t) => t.id === topicId);
  const stage = stageOverride ?? meta?.stage ?? 'explore';
  const stageInfo = STAGE_META[stage];
  return {
    id: uid('oral'),
    grade,
    topicId,
    topicTitle: meta?.title ?? `${grade}年级计算`,
    questionText,
    correctAnswer,
    answerHint: answerHintOverride ?? meta?.answerHint ?? '整数或小数',
    explanation,
    templateKey: `oral:${topicId}`,
    stage,
    stageLabel: stageInfo.fullTitle,
    stageNote: stageInfo.note,
  };
}

// ===== 五年级 · 数感小超市精准生成器（对齐10月练习19 & 练习31） =====

function genG5DecAddSub(preferTwoDecimals?: boolean): OralProblem {
  const useTwoDec = preferTwoDecimals ?? Math.random() < 0.45;
  if (useTwoDec) {
    // e.g. 0.75 + 1.23, 5.75 + 4.25, 8.64 - 2.38
    const isAdd = Math.random() < 0.65;
    if (isAdd) {
      // 35% chance of neat complement ending in .25/.75 or .35/.65 like 5.75 + 4.25
      if (Math.random() < 0.35) {
        const f1 = pick([15, 25, 35, 45, 55, 65, 75, 85]);
        const f2 = 100 - f1;
        const i1 = randInt(0, 12);
        const i2 = randInt(1, 12);
        const a = i1 * 100 + f1;
        const b = i2 * 100 + f2;
        const ans = fmtScaled(a + b, 2);
        return makeProblem(
          5,
          'g5_dec_addsub',
          `${fmtOperand(a, 2)} + ${fmtOperand(b, 2)} = ?`,
          ans,
          `小数部分 0.${String(f1).padStart(2, '0')} + 0.${String(f2).padStart(2, '0')} = 1，整数部分 ${i1} + ${i2} + 1 = ${ans}。`,
          'explore',
        );
      }
      const a = randInt(12, 985);
      const b = randInt(15, 965);
      const ans = fmtScaled(a + b, 2);
      return makeProblem(
        5,
        'g5_dec_addsub',
        `${fmtOperand(a, 2)} + ${fmtOperand(b, 2)} = ?`,
        ans,
        `小数点对齐，从百分位加起：${fmtOperand(a, 2)} + ${fmtOperand(b, 2)} = ${ans}。`,
        'explore',
      );
    }
    const big = randInt(320, 1890);
    const small = randInt(45, big - 25);
    const ans = fmtScaled(big - small, 2);
    return makeProblem(
      5,
      'g5_dec_addsub',
      `${fmtOperand(big, 2)} - ${fmtOperand(small, 2)} = ?`,
      ans,
      `小数点对齐，逐位相减：${fmtOperand(big, 2)} - ${fmtOperand(small, 2)} = ${ans}。`,
      'explore',
    );
  }

  // Two-digit with 1 decimal place: e.g. 97.8 - 17.2, 13.5 + 45.1, 98.1 + 57.2, 43.4 - 13.3
  const isAdd = Math.random() < 0.5;
  if (isAdd) {
    const a = randInt(111, 989);
    const b = randInt(111, 789);
    const ans = fmtScaled(a + b, 1);
    return makeProblem(
      5,
      'g5_dec_addsub',
      `${fmtOperand(a, 1)} + ${fmtOperand(b, 1)} = ?`,
      ans,
      `十分位与整数部分分别对齐相加：${fmtOperand(a, 1)} + ${fmtOperand(b, 1)} = ${ans}。`,
      'explore',
    );
  }
  const big = randInt(352, 998);
  const small = randInt(111, big - 51);
  const ans = fmtScaled(big - small, 1);
  return makeProblem(
    5,
    'g5_dec_addsub',
    `${fmtOperand(big, 1)} - ${fmtOperand(small, 1)} = ?`,
    ans,
    `十分位与整数部分分别对齐相减：${fmtOperand(big, 1)} - ${fmtOperand(small, 1)} = ${ans}。`,
    'explore',
  );
}

function genG5DecMulInt(variant?: 'two_dec' | 'one_dec'): OralProblem {
  const kind = variant ?? (Math.random() < 0.4 ? 'two_dec' : 'one_dec');
  if (kind === 'two_dec') {
    // e.g. 0.12 × 3, 0.19 × 7, 0.24 × 4
    const aInt = randInt(11, 49);
    const b = randInt(2, 9);
    const ans = fmtScaled(aInt * b, 2);
    return makeProblem(
      5,
      'g5_dec_mul_int',
      `${fmtOperand(aInt, 2)} × ${b} = ?`,
      ans,
      `先算整数 ${aInt} × ${b} = ${aInt * b}，因数共 2 位小数，向左点两位得 ${ans}。`,
      'explore',
    );
  }
  // e.g. 10.8 × 5, 15.4 × 2, 16.3 × 3, 7.7 × 6, 9.9 × 7, 0.8 × 4
  const b = randInt(2, 9);
  const aInt =
    b <= 4
      ? randInt(62, 198) // like 15.4 × 2, 16.3 × 3
      : b === 5
        ? randInt(16, 128) // like 10.8 × 5
        : randInt(12, 99); // like 7.7 × 6, 9.9 × 7
  // Avoid trailing 0 integer so it's truly a decimal
  const cleanA = aInt % 10 === 0 ? aInt + randInt(1, 9) : aInt;
  const ans = fmtScaled(cleanA * b, 1);
  return makeProblem(
    5,
    'g5_dec_mul_int',
    `${fmtOperand(cleanA, 1)} × ${b} = ?`,
    ans,
    `拆位口算：${Math.floor(cleanA / 10)} × ${b} = ${Math.floor(cleanA / 10) * b}，0.${cleanA % 10} × ${b} = ${fmtScaled((cleanA % 10) * b, 1)}，合起来得 ${ans}。`,
    'explore',
  );
}

function genG5DecDivInt(patternIndex?: number): OralProblem {
  const pat = patternIndex ?? randInt(1, 4);
  if (pat === 1) {
    // Decimal ÷ 10 or ÷ 100 (e.g. 49.5 ÷ 10 = 4.95)
    const div = Math.random() < 0.75 ? 10 : 100;
    const aInt = randInt(125, 985);
    const cleanA = aInt % 10 === 0 ? aInt + randInt(1, 9) : aInt;
    const scale = div === 10 ? 2 : 3;
    const ans = fmtScaled(cleanA, scale);
    return makeProblem(
      5,
      'g5_dec_div_int',
      `${fmtOperand(cleanA, 1)} ÷ ${div} = ?`,
      ans,
      `除以 ${div}，小数点向左移动 ${div === 10 ? 1 : 2} 位，得 ${ans}。`,
      'explore',
    );
  }
  if (pat === 2) {
    // 1-decimal ÷ 1-digit int (e.g. 30.6 ÷ 6 = 5.1, 12.3 ÷ 3 = 4.1)
    const b = randInt(2, 9);
    const qInt = randInt(11, 89); // 1.1 to 8.9
    const cleanQ = qInt % 10 === 0 ? qInt + randInt(1, 9) : qInt;
    const dividendInt = cleanQ * b;
    const ans = fmtScaled(cleanQ, 1);
    return makeProblem(
      5,
      'g5_dec_div_int',
      `${fmtOperand(dividendInt, 1)} ÷ ${b} = ?`,
      ans,
      `按整数除法算 ${dividendInt} ÷ ${b} = ${cleanQ}，商的小数点与被除数对齐，得 ${ans}。`,
      'explore',
    );
  }
  if (pat === 3) {
    // Integer ÷ 2/4/5/8 yielding terminating decimal (e.g. 20 ÷ 8 = 2.5, 18 ÷ 5 = 3.6)
    const div = pick([4, 5, 8]);
    let dividend: number;
    let ans: string;
    if (div === 5) {
      const k = randInt(1, 9);
      const rem = pick([1, 2, 3, 4]);
      dividend = k * 5 + rem;
      ans = fmtScaled(dividend * 2, 1);
    } else if (div === 4) {
      const k = randInt(2, 12);
      const rem = pick([1, 2, 3]);
      dividend = k * 4 + rem;
      ans = fmtScaled(dividend * 25, 2);
    } else {
      // ÷ 8 with .5 or .25 or .75 (even dividend not divisible by 8, like 20 ÷ 8 = 2.5, 22 ÷ 8 = 2.75)
      const qScaled = pick([15, 25, 35, 45, 55, 65, 125, 175, 225, 275, 325, 375]);
      const isTwoDec = qScaled >= 100;
      dividend = isTwoDec ? (qScaled * 8) / 100 : (qScaled * 8) / 10;
      ans = fmtScaled(qScaled, isTwoDec ? 2 : 1);
    }
    return makeProblem(
      5,
      'g5_dec_div_int',
      `${dividend} ÷ ${div} = ?`,
      ans,
      `除到个位有余数时，添小数点补 0 继续除：${dividend} ÷ ${div} = ${ans}。`,
      'explore',
    );
  }
  // 2-decimal ÷ 1-digit int (e.g. 50.22 ÷ 9 = 5.58, 16.32 ÷ 3 = 5.44, 9.99 ÷ 9 = 1.11)
  const b = randInt(2, 9);
  const qInt = randInt(111, 789);
  const cleanQ = qInt % 10 === 0 ? qInt + randInt(1, 9) : qInt;
  const dividendInt = cleanQ * b;
  const ans = fmtScaled(cleanQ, 2);
  return makeProblem(
    5,
    'g5_dec_div_int',
    `${fmtOperand(dividendInt, 2)} ÷ ${b} = ?`,
    ans,
    `按整数除法算 ${dividendInt} ÷ ${b} = ${cleanQ}，商保留对应小数位数，得 ${ans}。`,
    'explore',
  );
}

function genG5Vertical(kind?: 'mul_small' | 'mul_full' | 'div_dec2' | 'div_dec1'): OralProblem {
  const mode = kind ?? pick(['mul_small', 'mul_full', 'div_dec2', 'div_dec1'] as const);
  if (mode === 'mul_small') {
    // e.g. 2.3 × 0.2, 6.4 × 0.6, 7.8 × 0.4
    const aInt = randInt(14, 96);
    const cleanA = aInt % 10 === 0 ? aInt + randInt(1, 9) : aInt;
    const bInt = randInt(2, 9);
    const ans = fmtScaled(cleanA * bInt, 2);
    return makeProblem(
      5,
      'g5_vertical',
      `${fmtOperand(cleanA, 1)} × 0.${bInt} = ?`,
      ans,
      `竖式按整数算 ${cleanA} × ${bInt} = ${cleanA * bInt}，两个因数共有 2 位小数，点小数点得 ${ans}。`,
      'sail',
    );
  }
  if (mode === 'mul_full') {
    // e.g. 2.1 × 8.5, 4.4 × 6.5, 3.6 × 4.5
    const aInt = randInt(13, 89);
    const bInt = randInt(14, 89);
    const cleanA = aInt % 10 === 0 ? aInt + randInt(1, 9) : aInt;
    const cleanB = bInt % 10 === 0 ? bInt + randInt(1, 9) : bInt;
    const ans = fmtScaled(cleanA * cleanB, 2);
    return makeProblem(
      5,
      'g5_vertical',
      `${fmtOperand(cleanA, 1)} × ${fmtOperand(cleanB, 1)} = ?`,
      ans,
      `竖式计算 ${cleanA} × ${cleanB} = ${cleanA * cleanB}，两个因数共 2 位小数，化简末尾 0 得 ${ans}。`,
      'sail',
    );
  }
  if (mode === 'div_dec2') {
    // e.g. 1.1 ÷ 0.25 (=4.4), 42 ÷ 8.4 (=5), 2.7 ÷ 0.15 (=18)
    if (Math.random() < 0.5) {
      const bInt = pick([15, 25, 35, 45, 12, 16, 24, 32]); // 0.15 .. 0.45 (scale 2)
      const qInt = pick([14, 16, 18, 22, 24, 25, 26, 28, 32, 34, 35, 36, 44, 45, 48, 52, 64]); // 1.4 .. 6.4 (scale 1)
      const prod = bInt * qInt; // scale 3
      const ans = fmtScaled(qInt, 1);
      return makeProblem(
        5,
        'g5_vertical',
        `${fmtOperand(prod, 3)} ÷ ${fmtOperand(bInt, 2)} = ?`,
        ans,
        `被除数与除数同时扩大 100 倍化为 ${fmtOperand(prod, 1)} ÷ ${bInt}，列竖式得 ${ans}。`,
        'sail',
      );
    }
    // Integer ÷ 1-decimal yielding clean integer (e.g. 42 ÷ 8.4 = 5, 36 ÷ 4.5 = 8)
    const bInt = pick([12, 14, 15, 16, 18, 24, 25, 28, 32, 35, 36, 42, 45, 48, 64, 72, 84]);
    const validQs = [5, 10, 15, 20, 25].filter((q) => (bInt * q) % 10 === 0);
    const q = pick(validQs.length ? validQs : [5]);
    const dividend = (bInt * q) / 10;
    return makeProblem(
      5,
      'g5_vertical',
      `${dividend} ÷ ${fmtOperand(bInt, 1)} = ?`,
      String(q),
      `除数扩大 10 倍变为 ${bInt}，被除数同步扩大 10 倍为 ${dividend * 10}，${dividend * 10} ÷ ${bInt} = ${q}。`,
      'sail',
    );
  }
  // e.g. 8.05 ÷ 2.3 (=3.5), 7.2 ÷ 3.6 (=2), 9.36 ÷ 2.6 (=3.6)
  const bInt = randInt(12, 48);
  const cleanB = bInt % 10 === 0 ? bInt + randInt(1, 9) : bInt;
  const qInt = pick([14, 15, 16, 18, 20, 22, 24, 25, 26, 28, 30, 32, 35, 36, 38, 42, 45, 48]); // scale 1
  const dividendInt = cleanB * qInt; // scale 2
  const ans = fmtScaled(qInt, 1);
  return makeProblem(
    5,
    'g5_vertical',
    `${fmtOperand(dividendInt, 2)} ÷ ${fmtOperand(cleanB, 1)} = ?`,
    ans,
    `被除数与除数同时扩大 10 倍，化为 ${fmtOperand(dividendInt, 1)} ÷ ${cleanB} = ${ans}。`,
    'sail',
  );
}

function genG5Mixed(kind?: 'int_bracket' | 'dec_clever'): OralProblem {
  const mode = kind ?? (Math.random() < 0.5 ? 'int_bracket' : 'dec_clever');
  if (mode === 'int_bracket') {
    const sub = randInt(1, 3);
    if (sub === 1) {
      // Aligns with: 310 ÷ 25 × (6 - 1) = 62
      const factor = pick([4, 5, 6, 8]);
      const k = pick([4, 5, 6, 8]);
      const divisor = factor * k;
      const ans = randInt(18, 75);
      const a = ans * k;
      const subRight = randInt(1, 4);
      const subLeft = factor + subRight;
      return makeProblem(
        5,
        'g5_mixed',
        `${a} ÷ ${divisor} × (${subLeft} - ${subRight}) = ?`,
        String(ans),
        `先算括号内 ${subLeft} - ${subRight} = ${factor}，再巧算 ${a} ÷ ${divisor} × ${factor} = ${a} ÷ (${divisor} ÷ ${factor}) = ${a} ÷ ${k} = ${ans}。`,
        'canyon',
      );
    }
    if (sub === 2) {
      // Aligns with: (42 ÷ 6 + 5) × 3 - 7 = 29
      const b = randInt(3, 9);
      const q = randInt(4, 12);
      const a = b * q;
      const c = randInt(3, 12);
      const d = randInt(2, 6);
      const prod = (q + c) * d;
      const e = randInt(5, Math.min(25, prod - 6));
      const ans = prod - e;
      return makeProblem(
        5,
        'g5_mixed',
        `(${a} ÷ ${b} + ${c}) × ${d} - ${e} = ?`,
        String(ans),
        `先算括号内除法 ${a} ÷ ${b} = ${q}，再加 ${c} 得 ${q + c}；接着乘 ${d} 得 ${prod}，最后减 ${e} 得 ${ans}。`,
        'canyon',
      );
    }
    // Distribute/clever integer: a × (b + c) - d or a × m + a × n
    const m = randInt(14, 48);
    const x = randInt(18, 82);
    const y = 100 - x;
    return makeProblem(
      5,
      'g5_mixed',
      `${m} × ${x} + ${m} × ${y} = ?`,
      String(m * 100),
      `提取公因数 ${m}：${m} × (${x} + ${y}) = ${m} × 100 = ${m * 100}。`,
      'canyon',
    );
  }

  // Decimal mixed / clever arithmetic
  const sub = randInt(1, 3);
  if (sub === 1) {
    // Aligns with: 3.3 ÷ 1.1 + 0.4 × 2.5 = 4
    const pair = pick([
      { expr: '0.4 × 2.5', val: 1 },
      { expr: '0.8 × 1.25', val: 1 },
      { expr: '0.25 × 4', val: 1 },
      { expr: '0.8 × 2.5', val: 2 },
      { expr: '1.25 × 1.6', val: 2 },
      { expr: '2.5 × 1.2', val: 3 },
    ]);
    const bInt = pick([11, 12, 13, 14, 15, 16, 18, 21, 24]); // scale 1
    const q = randInt(2, 6);
    const aInt = bInt * q;
    const ans = q + pair.val;
    return makeProblem(
      5,
      'g5_mixed',
      `${fmtOperand(aInt, 1)} ÷ ${fmtOperand(bInt, 1)} + ${pair.expr} = ?`,
      String(ans),
      `先算乘除：${fmtOperand(aInt, 1)} ÷ ${fmtOperand(bInt, 1)} = ${q}，${pair.expr} = ${pair.val}，相加得 ${ans}。`,
      'canyon',
    );
  }
  if (sub === 2) {
    // Aligns with: 0.5 + 1.7 - 0.8 × 2.5 = 0.2
    const pair = pick([
      { expr: '0.8 × 2.5', val10: 20 },
      { expr: '0.4 × 2.5', val10: 10 },
      { expr: '0.5 × 3.6', val10: 18 },
      { expr: '1.25 × 0.8', val10: 10 },
      { expr: '0.6 × 2.5', val10: 15 },
    ]);
    const target10 = randInt(2, 24);
    const sum10 = pair.val10 + target10;
    const x10 = randInt(4, sum10 - 4);
    const y10 = sum10 - x10;
    const ans = fmtScaled(target10, 1);
    return makeProblem(
      5,
      'g5_mixed',
      `${fmtOperand(x10, 1)} + ${fmtOperand(y10, 1)} - ${pair.expr} = ?`,
      ans,
      `先算乘法 ${pair.expr} = ${fmtScaled(pair.val10, 1)}，再从左到右算 ${fmtOperand(x10, 1)} + ${fmtOperand(y10, 1)} = ${fmtScaled(sum10, 1)}，相减得 ${ans}。`,
      'canyon',
    );
  }
  // Decimal distributive property: 2.7 × 3.6 + 2.7 × 6.4 = 27
  const kInt = randInt(13, 68);
  const cleanK = kInt % 10 === 0 ? kInt + randInt(1, 9) : kInt;
  const xInt = randInt(14, 86);
  const yInt = 100 - xInt;
  const ans = fmtScaled(cleanK * 10, 1); // cleanK/10 * 10 = cleanK
  return makeProblem(
    5,
    'g5_mixed',
    `${fmtOperand(cleanK, 1)} × ${fmtOperand(xInt, 1)} + ${fmtOperand(cleanK, 1)} × ${fmtOperand(yInt, 1)} = ?`,
    ans,
    `提取公因数 ${fmtOperand(cleanK, 1)}：${fmtOperand(cleanK, 1)} × (${fmtOperand(xInt, 1)} + ${fmtOperand(yInt, 1)}) = ${fmtOperand(cleanK, 1)} × 10 = ${ans}。`,
    'canyon',
  );
}

// ===== 通用单题生成函数 =====

export function generateOralProblem(topicId: string): OralProblem {
  // Backward compatibility for legacy mistake keys
  if (topicId === 'g5_dec_muldiv') {
    return Math.random() < 0.5 ? genG5DecMulInt() : genG5DecDivInt();
  }
  if (topicId === 'g3_mul_2d') {
    return generateOralProblem('g3_vertical');
  }
  if (topicId === 'g4_mul_3x2') {
    return generateOralProblem('g4_vertical');
  }
  if (topicId === 'g6_ratio') {
    return generateOralProblem('g6_vertical');
  }

  // Handle mixed topics by delegating to grade-appropriate explore topics
  const mixMatch = topicId.match(/^g([1-6])_mix$/);
  if (mixMatch) {
    const grade = Number(mixMatch[1]) as GradeLevel;
    const exploreTopics = ORAL_TOPICS.filter(
      (t) =>
        t.grade === grade &&
        !t.id.endsWith('_mix') &&
        t.stage === 'explore' &&
        t.id !== 'g5_frac_addsub' &&
        t.id !== 'g5_factor_mult',
    );
    return generateOralProblem(pick(exploreTopics).id);
  }

  switch (topicId) {
    // ===== 一年级 =====
    case 'g1_add10': {
      if (Math.random() < 0.55) {
        const a = randInt(1, 9);
        const b = randInt(1, 10 - a);
        return makeProblem(1, topicId, `${a} + ${b} = ?`, String(a + b), `${a} 和 ${b} 合成 ${a + b}。`);
      }
      const a = randInt(3, 10);
      const b = randInt(1, a - 1);
      return makeProblem(1, topicId, `${a} - ${b} = ?`, String(a - b), `想加算减：${b} + ${a - b} = ${a}，所以结果是 ${a - b}。`);
    }
    case 'g1_add20': {
      if (Math.random() < 0.5) {
        const a = randInt(5, 9);
        const b = randInt(11 - a, 9);
        const need = 10 - a;
        return makeProblem(
          1,
          topicId,
          `${a} + ${b} = ?`,
          String(a + b),
          `凑十法：把 ${b} 分成 ${need} 和 ${b - need}，先算 ${a} + ${need} = 10，再算 10 + ${b - need} = ${a + b}。`,
        );
      }
      const a = randInt(11, 18);
      const units = a - 10;
      const b = randInt(units + 1, 9);
      return makeProblem(
        1,
        topicId,
        `${a} - ${b} = ?`,
        String(a - b),
        `破十法：把 ${a} 分成 10 和 ${units}，先算 10 - ${b} = ${10 - b}，再算 ${10 - b} + ${units} = ${a - b}。`,
      );
    }
    case 'g1_add100_tens': {
      const mode = randInt(1, 3);
      if (mode === 1) {
        const a = randInt(1, 7) * 10;
        const b = randInt(1, 9 - a / 10) * 10;
        return makeProblem(1, topicId, `${a} + ${b} = ?`, String(a + b), `${a / 10}个十加${b / 10}个十等于${(a + b) / 10}个十，即 ${a + b}。`);
      }
      if (mode === 2) {
        const a = randInt(12, 88);
        const b = randInt(1, Math.min(9, 99 - a));
        return makeProblem(1, topicId, `${a} + ${b} = ?`, String(a + b), `先算个位 ${a % 10} + ${b} = ${(a % 10) + b}，再加十位 ${Math.floor(a / 10) * 10}，得 ${a + b}。`);
      }
      const a = randInt(25, 95);
      const b = randInt(1, 9);
      return makeProblem(1, topicId, `${a} - ${b} = ?`, String(a - b), `直接口算：${a} - ${b} = ${a - b}。`);
    }
    case 'g1_vertical': {
      if (Math.random() < 0.5) {
        const a1 = randInt(1, 5);
        const a0 = randInt(4, 9);
        const b1 = randInt(1, 8 - a1);
        const b0 = randInt(10 - a0, 9);
        const a = a1 * 10 + a0;
        const b = b1 * 10 + b0;
        return makeProblem(
          1,
          topicId,
          `${a} + ${b} = ?`,
          String(a + b),
          `列竖式个位对齐：${a0} + ${b0} = ${a0 + b0} 满十进一，十位 ${a1} + ${b1} + 1 = ${a1 + b1 + 1}，得 ${a + b}。`,
          'sail',
        );
      }
      const a1 = randInt(4, 9);
      const a0 = randInt(1, 6);
      const b1 = randInt(1, a1 - 2);
      const b0 = randInt(a0 + 1, 9);
      const a = a1 * 10 + a0;
      const b = b1 * 10 + b0;
      return makeProblem(
        1,
        topicId,
        `${a} - ${b} = ?`,
        String(a - b),
        `列竖式退位减：个位不够减向十位借 1 当 10，${10 + a0} - ${b0} = ${10 + a0 - b0}，十位 ${a1 - 1} - ${b1} = ${a1 - 1 - b1}，得 ${a - b}。`,
        'sail',
      );
    }
    case 'g1_chain20': {
      if (Math.random() < 0.5) {
        const b = randInt(11, 18);
        const c = randInt(3, 9);
        const a = randInt(12, 35);
        return makeProblem(
          1,
          topicId,
          `${a} + (${b} - ${c}) = ?`,
          String(a + (b - c)),
          `先算小括号内 ${b} - ${c} = ${b - c}，再算 ${a} + ${b - c} = ${a + (b - c)}。`,
          'canyon',
        );
      }
      const a = randInt(22, 45);
      const b = randInt(6, 14);
      const c = randInt(4, 12);
      return makeProblem(
        1,
        topicId,
        `${a} - ${b} + ${c} = ?`,
        String(a - b + c),
        `同级运算从左往右：先算 ${a} - ${b} = ${a - b}，再加 ${c} 得 ${a - b + c}。`,
        'canyon',
      );
    }

    // ===== 二年级 =====
    case 'g2_addsub100': {
      if (Math.random() < 0.5) {
        const a = randInt(15, 68);
        const b = randInt(14, 99 - a);
        return makeProblem(
          2,
          topicId,
          `${a} + ${b} = ?`,
          String(a + b),
          `拆分法：${a} + ${Math.floor(b / 10) * 10} = ${a + Math.floor(b / 10) * 10}，再加 ${b % 10} 得 ${a + b}。`,
        );
      }
      const a = randInt(35, 98);
      const b = randInt(12, a - 5);
      return makeProblem(
        2,
        topicId,
        `${a} - ${b} = ?`,
        String(a - b),
        `拆分法：${a} - ${Math.floor(b / 10) * 10} = ${a - Math.floor(b / 10) * 10}，再减 ${b % 10} 得 ${a - b}。`,
      );
    }
    case 'g2_mul99': {
      const a = randInt(2, 9);
      const b = randInt(2, 9);
      return makeProblem(2, topicId, `${a} × ${b} = ?`, String(a * b), `背诵乘法口诀：${Math.min(a, b)} × ${Math.max(a, b)} = ${a * b}。`);
    }
    case 'g2_div99': {
      const b = randInt(2, 9);
      const q = randInt(2, 9);
      const a = b * q;
      return makeProblem(2, topicId, `${a} ÷ ${b} = ?`, String(q), `想乘法口诀：${b} × ${q} = ${a}，所以 ${a} ÷ ${b} = ${q}。`);
    }
    case 'g2_vertical': {
      if (Math.random() < 0.55) {
        const a = randInt(128, 645);
        const b = randInt(135, 348);
        if (Math.random() < 0.5) {
          return makeProblem(
            2,
            topicId,
            `${a} + ${b} = ?`,
            String(a + b),
            `三位数竖式相加，相同数位对齐、满十进一，得 ${a + b}。`,
            'sail',
          );
        }
        const big = Math.max(a, b) + 120;
        const small = Math.min(a, b);
        return makeProblem(
          2,
          topicId,
          `${big} - ${small} = ?`,
          String(big - small),
          `三位数竖式相减，不够减向前一位借 1，得 ${big - small}。`,
          'sail',
        );
      }
      const a = randInt(14, 48);
      const b = randInt(3, 8);
      return makeProblem(
        2,
        topicId,
        `${a} × ${b} = ?`,
        String(a * b),
        `列竖式先用 ${b} 乘个位 ${a % 10}，再乘十位 ${Math.floor(a / 10)} 并加上进位，得 ${a * b}。`,
        'sail',
      );
    }
    case 'g2_mul_add': {
      const mode = randInt(1, 3);
      if (mode === 1) {
        const a = randInt(3, 9);
        const b = randInt(3, 9);
        const c = randInt(11, 29);
        return makeProblem(
          2,
          topicId,
          `${a} × ${b} + ${c} = ?`,
          String(a * b + c),
          `先算乘法 ${a} × ${b} = ${a * b}，再加 ${c} 得 ${a * b + c}。`,
          'canyon',
        );
      }
      if (mode === 2) {
        const d = randInt(3, 9);
        const q = randInt(4, 9);
        const sum = d * q;
        const x = randInt(8, sum - 8);
        const y = sum - x;
        return makeProblem(
          2,
          topicId,
          `(${x} + ${y}) ÷ ${d} = ?`,
          String(q),
          `先算括号内 ${x} + ${y} = ${sum}，再除以 ${d} 得 ${q}。`,
          'canyon',
        );
      }
      const a = randInt(4, 9);
      const b = randInt(4, 9);
      const sub = randInt(8, a * b - 5);
      return makeProblem(
        2,
        topicId,
        `${a} × ${b} - ${sub} = ?`,
        String(a * b - sub),
        `先算乘法 ${a} × ${b} = ${a * b}，再减 ${sub} 得 ${a * b - sub}。`,
        'canyon',
      );
    }

    // ===== 三年级 =====
    case 'g3_addsub1000': {
      if (Math.random() < 0.5) {
        const a = randInt(12, 68) * 10 + randInt(0, 9);
        const b = randInt(11, 30) * 10 + randInt(0, 9);
        return makeProblem(3, topicId, `${a} + ${b} = ?`, String(a + b), `百位、十位、个位对齐相加：${a} + ${b} = ${a + b}。`);
      }
      const a = randInt(350, 960);
      const b = randInt(120, a - 40);
      return makeProblem(3, topicId, `${a} - ${b} = ?`, String(a - b), `从高到低分步减或凑整法：${a} - ${b} = ${a - b}。`);
    }
    case 'g3_mul_1d': {
      const a = Math.random() < 0.6 ? randInt(14, 96) : randInt(110, 320);
      const b = randInt(2, 9);
      return makeProblem(
        3,
        topicId,
        `${a} × ${b} = ?`,
        String(a * b),
        `拆位法：${Math.floor(a / 10) * 10} × ${b} = ${Math.floor(a / 10) * 10 * b}，加上 ${(a % 10) * b} 得 ${a * b}。`,
      );
    }
    case 'g3_div_1d': {
      const b = randInt(2, 9);
      const q = Math.random() < 0.45 ? randInt(2, 9) * 10 : randInt(12, 48);
      const a = b * q;
      return makeProblem(
        3,
        topicId,
        `${a} ÷ ${b} = ?`,
        String(q),
        `高位试商：${b} × ${q} = ${a}，所以 ${a} ÷ ${b} = ${q}。`,
      );
    }
    case 'g3_vertical': {
      if (Math.random() < 0.55) {
        const a = randInt(16, 78);
        const b = randInt(14, 49);
        return makeProblem(
          3,
          topicId,
          `${a} × ${b} = ?`,
          String(a * b),
          `列竖式分两步：${a} × ${b % 10} = ${a * (b % 10)}，${a} × ${Math.floor(b / 10) * 10} = ${a * Math.floor(b / 10) * 10}，相加得 ${a * b}。`,
          'sail',
        );
      }
      const b = randInt(3, 9);
      const q = randInt(32, 128);
      const a = b * q;
      return makeProblem(
        3,
        topicId,
        `${a} ÷ ${b} = ?`,
        String(q),
        `三位数除以一位数竖式，从最高位除起，商为 ${q}。`,
        'sail',
      );
    }
    case 'g3_mixed': {
      if (Math.random() < 0.5) {
        const d = randInt(3, 8);
        const q = randInt(12, 35);
        const sum = d * q;
        const x = randInt(25, sum - 25);
        const y = sum - x;
        const m = randInt(2, 5);
        return makeProblem(
          3,
          topicId,
          `(${x} + ${y}) ÷ ${d} × ${m} = ?`,
          String(q * m),
          `先算括号内 ${x} + ${y} = ${sum}，再除以 ${d} 得 ${q}，最后乘 ${m} 得 ${q * m}。`,
          'canyon',
        );
      }
      const b = randInt(3, 8);
      const q = randInt(52, 95);
      const a = b * q;
      const c = randInt(11, 20);
      const maxD = Math.min(4, Math.floor((q - 8) / c));
      const d = randInt(2, Math.max(2, maxD));
      const ans = q - c * d;
      return makeProblem(
        3,
        topicId,
        `${a} ÷ ${b} - ${c} × ${d} = ?`,
        String(ans),
        `先同时算乘除：${a} ÷ ${b} = ${q}，${c} × ${d} = ${c * d}，再相减得 ${ans}。`,
        'canyon',
      );
    }
    case 'g3_div_rem': {
      const b = randInt(3, 9);
      const q = randInt(4, 15);
      const r = randInt(1, b - 1);
      const a = b * q + r;
      return makeProblem(
        3,
        topicId,
        `${a} ÷ ${b} = ?（写商和余数）`,
        `${q}余${r}`,
        `因为 ${b} × ${q} = ${b * q}，${a} - ${b * q} = ${r}（余数小于除数 ${b}），所以商 ${q} 余 ${r}。`,
        'sail',
      );
    }

    // ===== 四年级 =====
    case 'g4_dec_addsub': {
      const useTwo = Math.random() < 0.45;
      if (useTwo) {
        const a = randInt(112, 985);
        const b = randInt(105, 650);
        if (Math.random() < 0.55) {
          const ans = fmtScaled(a + b, 2);
          return makeProblem(4, topicId, `${fmtOperand(a, 2)} + ${fmtOperand(b, 2)} = ?`, ans, `小数点对齐相加：${fmtOperand(a, 2)} + ${fmtOperand(b, 2)} = ${ans}。`);
        }
        const big = Math.max(a, b) + 150;
        const small = Math.min(a, b);
        const ans = fmtScaled(big - small, 2);
        return makeProblem(4, topicId, `${fmtOperand(big, 2)} - ${fmtOperand(small, 2)} = ?`, ans, `小数点对齐相减：${fmtOperand(big, 2)} - ${fmtOperand(small, 2)} = ${ans}。`);
      }
      const a = randInt(12, 185);
      const b = randInt(11, 95);
      if (Math.random() < 0.55) {
        const ans = fmtScaled(a + b, 1);
        return makeProblem(4, topicId, `${fmtOperand(a, 1)} + ${fmtOperand(b, 1)} = ?`, ans, `小数点对齐相加：${fmtOperand(a, 1)} + ${fmtOperand(b, 1)} = ${ans}。`);
      }
      const big = Math.max(a, b) + 15;
      const small = Math.min(a, b);
      const ans = fmtScaled(big - small, 1);
      return makeProblem(4, topicId, `${fmtOperand(big, 1)} - ${fmtOperand(small, 1)} = ?`, ans, `小数点对齐相减：${fmtOperand(big, 1)} - ${fmtOperand(small, 1)} = ${ans}。`);
    }
    case 'g4_clever': {
      const pattern = randInt(1, 3);
      if (pattern === 1) {
        const k = randInt(2, 12);
        return makeProblem(
          4,
          topicId,
          `25 × ${4 * k} = ?`,
          String(100 * k),
          `好朋友凑整：25 × 4 = 100，把 ${4 * k} 拆成 4 × ${k}，结果 = 100 × ${k} = ${100 * k}。`,
        );
      }
      if (pattern === 2) {
        const k = randInt(2, 9);
        return makeProblem(
          4,
          topicId,
          `125 × ${8 * k} = ?`,
          String(1000 * k),
          `好朋友凑整：125 × 8 = 1000，把 ${8 * k} 拆成 8 × ${k}，结果 = 1000 × ${k} = ${1000 * k}。`,
        );
      }
      const base = randInt(2, 9) * 100;
      const delta = pick([-2, -1, 1, 2]);
      const factor = randInt(4, 15);
      const num = base + delta;
      const ans = num * factor;
      return makeProblem(
        4,
        topicId,
        `${num} × ${factor} = ?`,
        String(ans),
        `拆整巧算：(${base} ${delta > 0 ? '+' : '-'} ${Math.abs(delta)}) × ${factor} = ${ans}。`,
      );
    }
    case 'g4_div_2d': {
      const divisor = pick([12, 15, 16, 18, 20, 24, 25, 30, 32, 36, 40, 45]);
      const q = randInt(4, 18);
      const dividend = divisor * q;
      return makeProblem(
        4,
        topicId,
        `${dividend} ÷ ${divisor} = ?`,
        String(q),
        `试商校验：${divisor} × ${q} = ${dividend}，故商为 ${q}。`,
      );
    }
    case 'g4_vertical': {
      if (Math.random() < 0.5) {
        const a = randInt(124, 486);
        const b = randInt(16, 58);
        return makeProblem(
          4,
          topicId,
          `${a} × ${b} = ?`,
          String(a * b),
          `三位数乘两位数列竖式：${a} × ${b % 10} + ${a} × ${Math.floor(b / 10) * 10} = ${a * b}。`,
          'sail',
        );
      }
      const divisor = randInt(14, 48);
      const q = randInt(12, 36);
      const dividend = divisor * q;
      return makeProblem(
        4,
        topicId,
        `${dividend} ÷ ${divisor} = ?`,
        String(q),
        `三位数除以两位数竖式试商：${divisor} × ${q} = ${dividend}，商为 ${q}。`,
        'sail',
      );
    }
    case 'g4_mixed': {
      const sub = randInt(1, 3);
      if (sub === 1) {
        const m = randInt(16, 68);
        const a = randInt(18, 82);
        const b = 100 - a;
        return makeProblem(
          4,
          topicId,
          `${m} × ${a} + ${m} × ${b} = ?`,
          String(m * 100),
          `乘法分配律提取公因数：${m} × (${a} + ${b}) = ${m} × 100 = ${m * 100}。`,
          'canyon',
        );
      }
      if (sub === 2) {
        const k = randInt(2, 9);
        return makeProblem(
          4,
          topicId,
          `125 × ${8 * k} ÷ 25 × 5 = ?`,
          String(200 * k),
          `巧算分组：125 × ${8 * k} = ${1000 * k}，÷ 25 × 5 等价于 ÷ 5，结果 = ${200 * k}。`,
          'canyon',
        );
      }
      const d = pick([12, 15, 16, 18, 24]);
      const q = randInt(8, 24);
      const diff = d * q;
      const b = randInt(35, 95);
      const a = diff + b;
      const add = randInt(18, 65);
      return makeProblem(
        4,
        topicId,
        `(${a} - ${b}) ÷ ${d} + ${add} = ?`,
        String(q + add),
        `先算括号内 ${a} - ${b} = ${diff}，再除以 ${d} 得 ${q}，最后加 ${add} 得 ${q + add}。`,
        'canyon',
      );
    }

    // ===== 五年级 =====
    case 'g5_dec_addsub':
      return genG5DecAddSub();
    case 'g5_dec_mul_int':
      return genG5DecMulInt();
    case 'g5_dec_div_int':
      return genG5DecDivInt();
    case 'g5_vertical':
      return genG5Vertical();
    case 'g5_mixed':
      return genG5Mixed();
    case 'g5_equation': {
      const a = randInt(2, 9);
      const x = randInt(2, 15);
      const b = randInt(3, 25);
      if (Math.random() < 0.5) {
        const c = a * x + b;
        return makeProblem(
          5,
          topicId,
          `${a}x + ${b} = ${c}，求 x = ?`,
          String(x),
          `两边同时减 ${b} 得 ${a}x = ${c - b}，再除以 ${a} 得 x = ${x}。`,
          'sail',
        );
      }
      const c = a * x - b;
      return makeProblem(
        5,
        topicId,
        `${a}x - ${b} = ${c}，求 x = ?`,
        String(x),
        `两边同时加 ${b} 得 ${a}x = ${c + b}，再除以 ${a} 得 x = ${x}。`,
        'sail',
      );
    }
    case 'g5_frac_addsub': {
      const d1 = pick([2, 3, 4, 5, 6, 8]);
      const d2 = pick([2, 3, 4, 5, 6, 8].filter((d) => d !== d1));
      const n1 = randInt(1, d1 - 1);
      const n2 = randInt(1, d2 - 1);
      const common = lcm(d1, d2);
      const m1 = (n1 * common) / d1;
      const m2 = (n2 * common) / d2;
      if (Math.random() < 0.55 || m1 === m2) {
        const ans = formatFraction(m1 + m2, common);
        return makeProblem(
          5,
          topicId,
          `${n1}/${d1} + ${n2}/${d2} = ?`,
          ans,
          `通分到分母 ${common}：${m1}/${common} + ${m2}/${common} = ${m1 + m2}/${common}，约分得 ${ans}。`,
        );
      }
      const [bigN, bigD, smallN, smallD, bm, sm] =
        m1 > m2 ? [n1, d1, n2, d2, m1, m2] : [n2, d2, n1, d1, m2, m1];
      const ans = formatFraction(bm - sm, common);
      return makeProblem(
        5,
        topicId,
        `${bigN}/${bigD} - ${smallN}/${smallD} = ?`,
        ans,
        `通分到分母 ${common}：${bm}/${common} - ${sm}/${common} = ${bm - sm}/${common}，约分得 ${ans}。`,
      );
    }
    case 'g5_factor_mult': {
      const base = pick([2, 3, 4, 5, 6, 8, 9, 12]);
      const p = pick([2, 3, 4, 5]);
      const q = pick([3, 5, 7].filter((v) => v !== p));
      const a = base * p;
      const b = base * q;
      if (Math.random() < 0.5) {
        const ans = gcd(a, b);
        return makeProblem(5, topicId, `${a} 和 ${b} 的最大公因数 = ?`, String(ans), `短除法分解公因数，最大公因数为 ${ans}。`);
      }
      const ans = lcm(a, b);
      return makeProblem(5, topicId, `${a} 和 ${b} 的最小公倍数 = ?`, String(ans), `最小公倍数 = (${a} × ${b}) ÷ 最大公因数(${gcd(a, b)}) = ${ans}。`);
    }

    // ===== 六年级 =====
    case 'g6_frac_muldiv': {
      const d1 = pick([3, 4, 5, 6, 8, 9, 10]);
      const n1 = randInt(1, d1 - 1);
      const d2 = pick([2, 3, 4, 5, 6, 8]);
      const n2 = randInt(1, d2 - 1);
      if (Math.random() < 0.55) {
        const ans = formatFraction(n1 * n2, d1 * d2);
        return makeProblem(
          6,
          topicId,
          `${n1}/${d1} × ${n2}/${d2} = ?`,
          ans,
          `分子乘分子、分母乘分母并交叉约分：(${n1}×${n2})/(${d1}×${d2}) = ${ans}。`,
        );
      }
      const ans = formatFraction(n1 * d2, d1 * n2);
      return makeProblem(
        6,
        topicId,
        `${n1}/${d1} ÷ ${n2}/${d2} = ?`,
        ans,
        `除以一个分数等于乘它的倒数：${n1}/${d1} × ${d2}/${n2} = ${ans}。`,
      );
    }
    case 'g6_percent': {
      const pct = pick([10, 15, 20, 25, 30, 40, 50, 60, 75, 80]);
      const base = pick([40, 60, 80, 100, 120, 160, 200, 240, 300, 400]);
      const ans = formatDecimal((base * pct) / 100, 2);
      return makeProblem(
        6,
        topicId,
        `${base} × ${pct}% = ?`,
        ans,
        `把 ${pct}% 化为小数 ${pct / 100}（或分数），计算 ${base} × ${pct / 100} = ${ans}。`,
      );
    }
    case 'g6_circle_pi': {
      const n = randInt(2, 10);
      if (Math.random() < 0.6) {
        const ans = fmtScaled(314 * n, 2);
        return makeProblem(6, topicId, `3.14 × ${n} = ?`, ans, `熟记 π 常用倍数：${n}π ≈ ${ans}。`);
      }
      const rSmall = randInt(2, 6);
      const ans = fmtScaled(314 * rSmall * rSmall, 2);
      return makeProblem(
        6,
        topicId,
        `半径 ${rSmall} 的圆面积（π取3.14）= ?`,
        ans,
        `面积公式 S = πr² = 3.14 × ${rSmall * rSmall} = ${ans}。`,
      );
    }
    case 'g6_vertical': {
      const sub = randInt(1, 3);
      if (sub === 1) {
        // Harder decimal vertical multiplication
        const aInt = randInt(125, 385);
        const cleanA = aInt % 10 === 0 ? aInt + randInt(1, 9) : aInt;
        const bInt = pick([12, 15, 16, 24, 25, 32, 35, 45]);
        const ans = fmtScaled(cleanA * bInt, 3);
        return makeProblem(
          6,
          topicId,
          `${fmtOperand(cleanA, 1)} × ${fmtOperand(bInt, 2)} = ?`,
          ans,
          `竖式按整数算 ${cleanA} × ${bInt} = ${cleanA * bInt}，共 3 位小数，化简得 ${ans}。`,
          'sail',
        );
      }
      if (sub === 2) {
        // Decimal division vertical
        const bInt = pick([16, 18, 24, 25, 32, 36, 45]);
        const qInt = pick([24, 25, 28, 32, 35, 36, 42, 45, 48, 55, 64]);
        const prod = bInt * qInt;
        const ans = fmtScaled(qInt, 1);
        return makeProblem(
          6,
          topicId,
          `${fmtOperand(prod, 2)} ÷ ${fmtOperand(bInt, 1)} = ?`,
          ans,
          `同时扩大 10 倍变为 ${fmtOperand(prod, 1)} ÷ ${bInt} = ${ans}。`,
          'sail',
        );
      }
      // Proportion solve for x
      const a = randInt(2, 9);
      const b = randInt(2, 9);
      const k = pick([15, 20, 25, 30, 35, 40, 45]); // scale 1
      const c = fmtScaled(a * k, 1);
      const x = fmtScaled(b * k, 1);
      return makeProblem(
        6,
        topicId,
        `${a} : ${b} = ${c} : x，求 x = ?`,
        x,
        `内项积等于外项积：${a}x = ${b} × ${c}，解得 x = ${x}。`,
        'sail',
      );
    }
    case 'g6_mixed': {
      if (Math.random() < 0.5) {
        // Fraction/percent/decimal clever arithmetic: e.g. 3/4 × 1.6 + 25% × 4.8
        const aMult = pick([4, 8, 12, 16, 20, 24, 28, 32]); // tenths: 0.4 .. 3.2
        const bMult = pick([4, 8, 12, 16, 20, 24, 28]);
        // 3/4 * (aMult/10) + 25% * (bMult/10) = (3*aMult + bMult) / 40
        const num10 = (3 * aMult + bMult) / 4; // exact integer tenths!
        const ans = fmtScaled(num10, 1);
        return makeProblem(
          6,
          topicId,
          `3/4 × ${fmtOperand(aMult, 1)} + 25% × ${fmtOperand(bMult, 1)} = ?`,
          ans,
          `把 3/4 = 0.75、25% = 0.25 转化后计算：${fmtScaled((3 * aMult) / 4, 1)} + ${fmtScaled(bMult / 4, 1)} = ${ans}。`,
          'canyon',
        );
      }
      // Distributive decimal + percent: k × 35% + k × 0.65 = k
      const k = randInt(14, 96);
      const pct = pick([15, 25, 35, 45, 65, 75]);
      const rem = 100 - pct;
      return makeProblem(
        6,
        topicId,
        `${k} × ${pct}% + ${k} × 0.${rem} = ?`,
        String(k),
        `把 ${pct}% 化为 0.${pct}，提取公因数 ${k}：${k} × (0.${pct} + 0.${rem}) = ${k} × 1 = ${k}。`,
        'canyon',
      );
    }

    default:
      return generateOralProblem('g5_dec_addsub');
  }
}

function generateUniqueProblems(
  count: number,
  factory: (index: number) => OralProblem,
  seen: Set<string>,
): OralProblem[] {
  const out: OralProblem[] = [];
  for (let i = 0; i < count; i += 1) {
    let picked: OralProblem | null = null;
    for (let attempt = 0; attempt < 25; attempt += 1) {
      const candidate = factory(i);
      if (!seen.has(candidate.questionText)) {
        seen.add(candidate.questionText);
        picked = candidate;
        break;
      }
    }
    if (!picked) {
      picked = factory(i);
      seen.add(picked.questionText);
    }
    out.push(picked);
  }
  return out;
}

/**
 * Generates an authentic Xueersi 《数感小超市》 daily calculation sheet:
 * - 第一关 初探秘境（口算 12 题）
 * - 第二关 轻舟破浪（竖式计算 4 题）
 * - 第三关 飞跃峡谷（脱式巧算 2 题）
 * Total = 18 questions calibrated to each grade 1–6.
 */
export function generateNumberSenseDaily(grade: GradeLevel): OralProblem[] {
  const seen = new Set<string>();

  if (grade === 5) {
    // Exact 10月学而思数感小超市（练习19 & 练习31）structure:
    // 12 口算 = 4 小数加减 + 4 小数×整数 + 4 小数/整数÷整数
    const exploreAddSub = generateUniqueProblems(
      4,
      (i) => genG5DecAddSub(i % 2 === 0),
      seen,
    );
    const exploreMul = generateUniqueProblems(
      4,
      (i) => genG5DecMulInt(i % 2 === 0 ? 'two_dec' : 'one_dec'),
      seen,
    );
    const exploreDiv = generateUniqueProblems(
      4,
      (i) => genG5DecDivInt((i % 4) + 1),
      seen,
    );
    // 4 竖式 = 2 小数×小数 + 2 小数/整数÷小数
    const sail = generateUniqueProblems(
      4,
      (i) =>
        genG5Vertical(
          i === 0 ? 'mul_small' : i === 1 ? 'mul_full' : i === 2 ? 'div_dec2' : 'div_dec1',
        ),
      seen,
    );
    // 2 脱式 = 1 整数括号巧算 + 1 小数混合巧算
    const canyon = generateUniqueProblems(
      2,
      (i) => genG5Mixed(i === 0 ? 'int_bracket' : 'dec_clever'),
      seen,
    );
    return [...exploreAddSub, ...exploreMul, ...exploreDiv, ...sail, ...canyon];
  }

  if (grade === 1) {
    const explore = generateUniqueProblems(
      12,
      (i) => generateOralProblem(i < 4 ? 'g1_add10' : i < 8 ? 'g1_add20' : 'g1_add100_tens'),
      seen,
    );
    const sail = generateUniqueProblems(4, () => generateOralProblem('g1_vertical'), seen);
    const canyon = generateUniqueProblems(2, () => generateOralProblem('g1_chain20'), seen);
    return [...explore, ...sail, ...canyon];
  }

  if (grade === 2) {
    const explore = generateUniqueProblems(
      12,
      (i) => generateOralProblem(i < 4 ? 'g2_addsub100' : i < 8 ? 'g2_mul99' : 'g2_div99'),
      seen,
    );
    const sail = generateUniqueProblems(4, () => generateOralProblem('g2_vertical'), seen);
    const canyon = generateUniqueProblems(2, () => generateOralProblem('g2_mul_add'), seen);
    return [...explore, ...sail, ...canyon];
  }

  if (grade === 3) {
    const explore = generateUniqueProblems(
      12,
      (i) => generateOralProblem(i < 4 ? 'g3_addsub1000' : i < 8 ? 'g3_mul_1d' : 'g3_div_1d'),
      seen,
    );
    const sail = generateUniqueProblems(4, () => generateOralProblem('g3_vertical'), seen);
    const canyon = generateUniqueProblems(2, () => generateOralProblem('g3_mixed'), seen);
    return [...explore, ...sail, ...canyon];
  }

  if (grade === 4) {
    const explore = generateUniqueProblems(
      12,
      (i) => generateOralProblem(i < 4 ? 'g4_dec_addsub' : i < 8 ? 'g4_clever' : 'g4_div_2d'),
      seen,
    );
    const sail = generateUniqueProblems(4, () => generateOralProblem('g4_vertical'), seen);
    const canyon = generateUniqueProblems(2, () => generateOralProblem('g4_mixed'), seen);
    return [...explore, ...sail, ...canyon];
  }

  // Grade 6
  const explore = generateUniqueProblems(
    12,
    (i) => generateOralProblem(i < 4 ? 'g6_frac_muldiv' : i < 8 ? 'g6_percent' : 'g6_circle_pi'),
    seen,
  );
  const sail = generateUniqueProblems(4, () => generateOralProblem('g6_vertical'), seen);
  const canyon = generateUniqueProblems(2, () => generateOralProblem('g6_mixed'), seen);
  return [...explore, ...sail, ...canyon];
}

export function generateOralBatch(topicId: string, count: number): OralProblem[] {
  const seen = new Set<string>();
  return generateUniqueProblems(count, () => generateOralProblem(topicId), seen);
}

export function getDailyTitleReward(
  correctCount: number,
  totalCount: number,
  durationSec: number,
): { title: string; stars: number } {
  const ratio = totalCount > 0 ? correctCount / totalCount : 0;
  if (ratio === 1 && durationSec <= 600) {
    return { title: '神算小状元', stars: correctCount };
  }
  if (ratio >= 0.9) {
    return { title: '口算小达人', stars: correctCount };
  }
  if (ratio >= 0.75) {
    return { title: '数感小能手', stars: correctCount };
  }
  return { title: '潜力小芽', stars: correctCount };
}
