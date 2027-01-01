// src/index.ts
import { defineTool } from "@deepseek-ai/dsh-tools";

// src/lunar-core.ts
import lunarPkg from "lunar-javascript";

// src/dev-map.ts
var YI_MAP = {
  \u796D\u7940: "\u5199\u6587\u6863\u3001\u505A\u590D\u76D8",
  \u7948\u798F: "\u52A0\u76D1\u63A7\u3001\u505A\u5907\u4EFD",
  \u6C42\u55E3: "\u542F\u52A8\u65B0\u9879\u76EE",
  \u5F00\u5149: "\u521D\u59CB\u5316\u4ED3\u5E93",
  \u51FA\u884C: "\u8DD1 CI\u3001\u8DE8\u73AF\u5883\u9A8C\u8BC1",
  \u89E3\u9664: "\u6E05\u6280\u672F\u503A",
  \u52A8\u571F: "\u6539 schema\u3001\u505A\u6570\u636E\u8FC1\u79FB",
  \u4FEE\u9020: "\u91CD\u6784",
  \u8D77\u57FA: "\u642D\u811A\u624B\u67B6",
  \u7AD6\u67F1: "\u5B9A\u57FA\u7840\u67B6\u6784",
  \u4E0A\u6881: "\u5408\u5E76\u4E3B\u5E72",
  \u5B89\u95E8: "\u52A0\u6743\u9650\u63A7\u5236",
  \u4F5C\u7076: "\u914D\u6784\u5EFA\u811A\u672C",
  \u5F00\u5E02: "\u53D1\u7248\u4E0A\u7EBF",
  \u4EA4\u6613: "\u63D0 PR\u3001\u5408\u5E76",
  \u7ACB\u5238: "\u5B9A API \u5951\u7EA6",
  \u7EB3\u8D22: "\u62C9\u4F9D\u8D56\u3001\u7ED3\u9879",
  \u7EB3\u755C: "\u5F15\u5165\u65B0\u4F9D\u8D56",
  \u683D\u79CD: "\u5199\u6D4B\u8BD5",
  \u5AC1\u5A36: "\u5408\u5E76\u957F\u5206\u652F",
  \u7EB3\u91C7: "\u6280\u672F\u9009\u578B",
  \u8BA2\u76DF: "\u6572\u5B9A\u65B9\u6848",
  \u79FB\u5F99: "\u8FC1\u73AF\u5883\u3001\u642C\u4ED3\u5E93",
  \u5165\u5B85: "\u90E8\u7F72\u65B0\u73AF\u5883",
  \u5B89\u5E8A: "\u914D\u672C\u5730\u73AF\u5883",
  \u62C6\u5378: "\u62C6\u6A21\u5757\u3001\u89E3\u8026",
  \u5F00\u6C60: "\u5EFA\u6570\u636E\u7BA1\u9053",
  \u6398\u4E95: "\u57CB\u70B9",
  \u5E73\u6CBB\u9053\u6D82: "\u7406\u987A\u6784\u5EFA\u94FE\u8DEF",
  \u6C90\u6D74: "\u683C\u5F0F\u5316\u4EE3\u7801",
  \u5243\u5934: "\u6E05\u7F13\u5B58",
  \u626B\u820D: "\u6574\u7406\u76EE\u5F55",
  \u4F10\u6728: "\u5220\u5E9F\u5F03\u6A21\u5757",
  \u6355\u6349: "\u6293 bug",
  \u7ED3\u7F51: "\u8865\u6D4B\u8BD5\u7F51",
  \u585E\u7A74: "\u8865\u6F0F\u6D1E",
  \u8865\u57A3: "\u52A0\u56FA\u8FB9\u754C",
  \u7B51\u5824: "\u52A0\u9650\u6D41\u3001\u7194\u65AD",
  \u7ECF\u7EDC: "\u68B3\u7406\u8C03\u7528\u94FE",
  \u915D\u917F: "\u5199\u8BBE\u8BA1\u6587\u6863",
  \u51FA\u8D27\u8D22: "\u4EA4\u4ED8\u53D1\u5E03",
  \u6C42\u533B: "\u6392\u67E5\u6545\u969C",
  \u6CBB\u75C5: "\u4FEE bug",
  \u88C1\u8863: "\u88C1\u526A\u8303\u56F4",
  \u4F1A\u4EB2\u53CB: "code review",
  \u6302\u533E: "\u8865 README",
  \u9020\u4ED3: "\u5EFA\u4ED3\u5E93\u5F52\u6863",
  // 特殊日：宜"馀事勿取"表示当天只适合零碎收尾。
  \u9980\u4E8B\u52FF\u53D6: "\u53EA\u505A\u6536\u5C3E\u6742\u4E8B"
};
var JI_MAP = {
  \u52A8\u571F: "\u522B\u6539 schema\u3001\u522B\u505A\u8FC1\u79FB",
  \u7834\u571F: "\u522B\u5220\u6570\u636E",
  \u5F00\u5E02: "\u522B\u4E0A\u7EBF",
  \u4EA4\u6613: "\u522B\u5408\u5927 PR",
  \u51FA\u884C: "\u522B\u53D1\u7248",
  \u5AC1\u5A36: "\u522B\u505A\u5927\u5408\u5E76",
  \u4FEE\u9020: "\u522B\u91CD\u6784",
  \u62C6\u5378: "\u522B\u62C6\u6A21\u5757",
  \u79FB\u5F99: "\u522B\u8FC1\u73AF\u5883",
  \u5165\u5B85: "\u522B\u5207\u751F\u4EA7",
  \u5B89\u846C: "\u522B\u4E0B\u7EBF\u670D\u52A1",
  \u5F00\u5149: "\u522B\u5F00\u65B0\u4ED3\u5E93",
  \u7EB3\u8D22: "\u522B\u52A0\u4F9D\u8D56",
  \u4F10\u6728: "\u522B\u5220\u6A21\u5757",
  \u7834\u5C4B: "\u522B\u62C6\u57FA\u7840\u8BBE\u65BD",
  \u574F\u57A3: "\u522B\u62C6\u7F51\u5173",
  \u8BCD\u8BBC: "\u522B\u5728 review \u91CC\u5435",
  \u5B89\u5E8A: "\u522B\u52A8\u5F00\u53D1\u73AF\u5883",
  \u4F5C\u7076: "\u522B\u6539\u6784\u5EFA\u811A\u672C",
  \u7ACB\u5238: "\u522B\u4E34\u65F6\u6539\u5951\u7EA6",
  \u7ECF\u7EDC: "\u522B\u6539\u8C03\u7528\u94FE",
  \u585E\u7A74: "\u522B\u5C01\u57CB\u70B9",
  // 特殊日：忌"诸事不宜"不等于禁止一切，只提醒别强推大改。
  \u8BF8\u4E8B\u4E0D\u5B9C: "\u522B\u786C\u63A8\u5927\u6539\uFF0C\u5148\u4FEE\u5C0F\u95EE\u9898"
};
var MAX_PER_LIST = 4;
function translate(list, map) {
  const hints = [];
  for (const term of list) {
    const hint = map[term];
    if (hint === void 0) continue;
    hints.push({ term, hint });
    if (hints.length >= MAX_PER_LIST) break;
  }
  return hints;
}
function devHintsFor(yi, ji) {
  return { yi: translate(yi, YI_MAP), ji: translate(ji, JI_MAP) };
}

// src/festival-data.ts
var ANNOUNCED = {
  2026: {
    ranges: [
      // 元旦：1/1（周四）–1/3（周六），1/4（周日）上班
      { label: "\u5143\u65E6", start: "2026-01-01", end: "2026-01-03", workdays: ["2026-01-04"] },
      // 春节：2/15（周日）–2/23（周一），2/14、2/28 两个周六上班
      { label: "\u6625\u8282", start: "2026-02-15", end: "2026-02-23", workdays: ["2026-02-14", "2026-02-28"] },
      // 清明：4/4（周六）–4/6（周一），无调休
      { label: "\u6E05\u660E\u8282", start: "2026-04-04", end: "2026-04-06", workdays: [] },
      // 劳动节：5/1（周五）–5/5（周二），5/9（周六）上班
      { label: "\u52B3\u52A8\u8282", start: "2026-05-01", end: "2026-05-05", workdays: ["2026-05-09"] },
      // 端午：6/19（周五）–6/21（周日），无调休
      { label: "\u7AEF\u5348\u8282", start: "2026-06-19", end: "2026-06-21", workdays: [] },
      // 中秋：9/25（周五）–9/27（周日），无调休
      { label: "\u4E2D\u79CB\u8282", start: "2026-09-25", end: "2026-09-27", workdays: [] },
      // 国庆：10/1（周四）–10/7（周三），9/20（周日）、10/10（周六）上班
      { label: "\u56FD\u5E86\u8282", start: "2026-10-01", end: "2026-10-07", workdays: ["2026-09-20", "2026-10-10"] }
    ]
  },
  2027: {
    ranges: [
      // 元旦：1/1（周五）–1/3（周日）3 天，无调休
      { label: "\u5143\u65E6", start: "2027-01-01", end: "2027-01-03", workdays: [] },
      // 春节：2/5（除夕，周五）–2/13（正月初八，周六）9 天；1/31（周日）、2/14（周日）上班
      { label: "\u6625\u8282", start: "2027-02-05", end: "2027-02-13", workdays: ["2027-01-31", "2027-02-14"] },
      // 清明：4/3（周六）–4/5（周一）3 天，无调休
      { label: "\u6E05\u660E\u8282", start: "2027-04-03", end: "2027-04-05", workdays: [] },
      // 劳动节：5/1（周六）–5/5（周三）5 天；5/8（周六）上班
      { label: "\u52B3\u52A8\u8282", start: "2027-05-01", end: "2027-05-05", workdays: ["2027-05-08"] },
      // 端午：6/9（周三）仅 1 天，无调休
      { label: "\u7AEF\u5348\u8282", start: "2027-06-09", end: "2027-06-09", workdays: [] },
      // 中秋：9/15（周三）仅 1 天，无调休
      { label: "\u4E2D\u79CB\u8282", start: "2027-09-15", end: "2027-09-15", workdays: [] },
      // 国庆：10/1（周五）–10/7（周四）7 天；9/26（周日）、10/9（周六）上班
      { label: "\u56FD\u5E86\u8282", start: "2027-10-01", end: "2027-10-07", workdays: ["2027-09-26", "2027-10-09"] }
    ]
  }
};
function parseYmd(text) {
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
}
function dayDiff(a, b) {
  const pa = parseYmd(a);
  const pb = parseYmd(b);
  if (pa === null || pb === null) return Number.NaN;
  const msA = Date.UTC(pa.year, pa.month - 1, pa.day);
  const msB = Date.UTC(pb.year, pb.month - 1, pb.day);
  return Math.round((msB - msA) / 864e5);
}
function estimate(date) {
  const p = parseYmd(date);
  if (p === null) return void 0;
  if (p.month === 1 && p.day <= 3) {
    return { status: "\u4F11", label: "\u5143\u65E6", dayIndex: p.day, totalDays: 3, source: "estimated" };
  }
  if (p.month === 5 && p.day <= 5) {
    return { status: "\u4F11", label: "\u52B3\u52A8\u8282", dayIndex: p.day, totalDays: 5, source: "estimated" };
  }
  if (p.month === 10 && p.day <= 7) {
    return { status: "\u4F11", label: "\u56FD\u5E86\u8282", dayIndex: p.day, totalDays: 7, source: "estimated" };
  }
  return void 0;
}
function holidayOf(date) {
  const p = parseYmd(date);
  if (p === null) return void 0;
  const year = ANNOUNCED[p.year];
  if (year !== void 0) {
    for (const range of year.ranges) {
      if (range.workdays.includes(date)) {
        return { status: "\u73ED", label: range.label, source: "announced" };
      }
    }
    for (const range of year.ranges) {
      const offset = dayDiff(range.start, date);
      if (offset < 0) continue;
      const span = dayDiff(range.start, range.end);
      if (offset > span) continue;
      return {
        status: "\u4F11",
        label: range.label,
        dayIndex: offset + 1,
        totalDays: span + 1,
        source: "announced"
      };
    }
    return void 0;
  }
  return estimate(date);
}

// src/folk-festivals.ts
var CUSTOMS = {
  \u6625\u8282: "\u6B63\u6708\u521D\u4E00\uFF0C\u8D34\u6625\u8054\u3001\u62DC\u5E74\u3001\u7ED9\u538B\u5C81\u94B1\uFF0C\u8D70\u4EB2\u8BBF\u53CB\u8D3A\u65B0\u5C81\uFF1B\u7206\u7AF9\u6309\u5F53\u5730\u7981\u653E\u89C4\u5B9A",
  \u5143\u5BB5\u8282: '\u6B63\u6708\u5341\u4E94\uFF0C\u5403\u5143\u5BB5\u6216\u6C64\u5706\u3001\u8D4F\u82B1\u706F\u3001\u731C\u706F\u8C1C\uFF0C\u65E7\u79F0"\u4E0A\u5143\u8282"',
  \u9F99\u5934\u8282: '\u4E8C\u6708\u521D\u4E8C"\u9F99\u62AC\u5934"\uFF0C\u65E7\u4FD7\u8FD9\u5929\u7406\u53D1\uFF08"\u4E8C\u6708\u4E8C\u5243\u9F99\u5934"\uFF09\u3001\u5403\u9F99\u987B\u9762\uFF0C\u7948\u4E00\u5E74\u5F00\u4E2A\u597D\u5934',
  \u7AEF\u5348\u8282: "\u4E94\u6708\u521D\u4E94\uFF0C\u5403\u7CBD\u5B50\u3001\u8D5B\u9F99\u821F\uFF0C\u95E8\u524D\u6302\u827E\u8349\u83D6\u84B2\u3001\u4F69\u9999\u56CA\u3001\u7CFB\u4E94\u5F69\u7EF3",
  \u4E03\u5915\u8282: '\u4E03\u6708\u521D\u4E03\uFF0C\u65E7\u4FD7"\u4E5E\u5DE7"\u2014\u2014\u5973\u5B50\u7A7F\u9488\u5F15\u7EBF\u5411\u7EC7\u5973\u6C42\u5DE7\uFF1B\u4ECA\u591A\u4F5C"\u4E2D\u56FD\u60C5\u4EBA\u8282"',
  \u4E2D\u79CB\u8282: "\u516B\u6708\u5341\u4E94\uFF0C\u8D4F\u6708\u3001\u5403\u6708\u997C\u3001\u5BB6\u4EBA\u56E2\u5706\uFF0C\u65E7\u6709\u796D\u6708\u3001\u8D4F\u6842\u82B1\u3001\u996E\u6842\u82B1\u9152",
  \u91CD\u9633\u8282: '\u4E5D\u6708\u521D\u4E5D\uFF0C\u767B\u9AD8\u3001\u8D4F\u83CA\u3001\u63D2\u8331\u8438\uFF0C\u656C\u8001\uFF1B\u4ECA\u79F0"\u8001\u5E74\u8282"',
  \u814A\u516B\u8282: "\u814A\u6708\u521D\u516B\uFF0C\u559D\u814A\u516B\u7CA5\u3001\u6CE1\u814A\u516B\u849C\uFF0C\u5E74\u5473\u81EA\u6B64\u6E10\u8D77",
  \u9664\u5915: "\u814A\u6708\u6700\u540E\u4E00\u5929\uFF0C\u8D34\u5E74\u7EA2\u3001\u5403\u5E74\u591C\u996D\u3001\u5B88\u5C81\u3001\u7ED9\u538B\u5C81\u94B1\uFF0C\u8F9E\u65E7\u8FCE\u65B0",
  \u63A5\u795E\u65E5: "\u6B63\u6708\u521D\u56DB\u8FCE\u7076\u795E\u56DE\u5B85\uFF0C\u5546\u5BB6\u591A\u4E8E\u521D\u56DB\u63A5\u8D22\u795E",
  \u4EBA\u65E5: '\u6B63\u6708\u521D\u4E03"\u4EBA\u65E5\u5B50"\uFF0C\u65E7\u4FD7\u5403\u4E03\u5B9D\u7FB9\u3001\u526A\u5F69\u4E3A\u4EBA\u6234\u4E8E\u5934\u9B13',
  \u8C37\u65E5: "\u6B63\u6708\u521D\u516B\u8C37\u5B50\u751F\u65E5\uFF0C\u65E7\u4FD7\u89C2\u5F53\u65E5\u5929\u8272\u5360\u4E00\u5E74\u6536\u6210",
  \u987A\u661F\u8282: "\u6B63\u6708\u521D\u516B\u796D\u661F\uFF0C\u65E7\u4FD7\u70B9\u706F\u6563\u706F\u82B1\u3001\u4F9B\u661F\u541B",
  \u5929\u65E5: '\u6B63\u6708\u521D\u4E5D\u7389\u7687\u8BDE\uFF0C\u95FD\u53F0\u4E00\u5E26\u79F0"\u5929\u516C\u751F"\uFF0C\u9686\u91CD\u5E86\u8D3A',
  \u5730\u65E5: '\u6B63\u6708\u521D\u5341"\u77F3\u5934\u8282"\uFF0C\u65E7\u4FD7\u4E0D\u52A8\u77F3\u78E8\u77F3\u5668\uFF0C\u4E0E"\u5341"\u8C10\u97F3\u53D6\u7A33',
  \u5929\u7A7F\u8282: '\u6B63\u6708\u4E8C\u5341\uFF0C\u5BA2\u5BB6\u65E7\u4FD7\u714E\u997C"\u8865\u5929\u7A7F"\uFF0C\u7EAA\u5FF5\u5973\u5A32\u8865\u5929',
  \u586B\u4ED3\u8282: "\u6B63\u6708\u5EFF\u4E94\uFF0C\u65E7\u4FD7\u4EE5\u7070\u753B\u56E4\u3001\u586B\u7CAE\u4ED3\uFF0C\u7948\u4E94\u8C37\u4E30\u767B",
  \u4E2D\u548C\u8282: "\u4E8C\u6708\u521D\u4E00\uFF0C\u5510\u5FB7\u5B97\u65F6\u5B9A\uFF0C\u65E7\u4FD7\u8FDB\u519C\u4E66\u3001\u4E92\u8D60\u8C37\u56CA",
  \u4E0A\u5DF3\u8282: "\u4E09\u6708\u521D\u4E09\uFF0C\u65E7\u4FD7\u4E34\u6C34\u7953\u798A\u3001\u66F2\u6C34\u6D41\u89DE\uFF0C\u4ECA\u591A\u5730\u529E\u6B4C\u4F1A",
  \u5929\u8D36\u8282: "\u516D\u6708\u521D\u516D\uFF0C\u65E7\u4FD7\u6652\u4E66\u6652\u8863\u3001\u6D17\u6D74\uFF0C\u5BFA\u9662\u6652\u7ECF",
  \u89C2\u83B2\u8282: "\u516D\u6708\u5EFF\u56DB\u8377\u82B1\u751F\u65E5\uFF0C\u65E7\u4FD7\u8D4F\u8377\u3001\u653E\u8377\u82B1\u706F",
  \u4E2D\u5143\u8282: '\u4E03\u6708\u5341\u4E94\uFF0C\u796D\u7956\u3001\u653E\u6CB3\u706F\uFF0C\u4FD7\u79F0"\u4E03\u6708\u534A"',
  \u8D22\u795E\u8282: "\u4E03\u6708\u5EFF\u4E8C\uFF0C\u5546\u5BB6\u796D\u7940\u8D22\u795E\uFF0C\u97AD\u70AE\u58F0\u591A\u4E8E\u6625\u8282",
  \u5730\u85CF\u8282: "\u4E03\u6708\u5EFF\u4E5D\u6216\u4E09\u5341\uFF0C\u793C\u5730\u85CF\u83E9\u8428\uFF0C\u65E7\u4FD7\u70B9\u5730\u706F",
  \u5BD2\u8863\u8282: "\u5341\u6708\u521D\u4E00\uFF0C\u4E0A\u575F\u9001\u5BD2\u8863\u3001\u711A\u7EB8\u8863\uFF0C\u4E0E\u6E05\u660E\u3001\u4E2D\u5143\u5E76\u79F0\u4E09\u5927\u9B3C\u8282",
  \u4E0B\u5143\u8282: "\u5341\u6708\u5341\u4E94\uFF0C\u6C34\u5B98\u89E3\u5384\u4E4B\u65E5\uFF0C\u65E7\u4FD7\u658B\u91AE\u3001\u796D\u6C34\u5B98",
  \u5C3E\u7259: "\u814A\u6708\u5341\u516D\uFF0C\u5546\u5BB6\u5BB4\u8BF7\u4F19\u8BA1\u3001\u8C22\u571F\u5730\u516C\uFF0C\u4ECA\u591A\u4F5C\u5E74\u7EC8\u805A\u9910",
  \u796D\u7076\u65E5: '\u814A\u6708\u5EFF\u56DB\uFF0C\u9001\u7076\u795E\u4E0A\u5929\uFF0C\u4F9B\u7CD6\u74DC\u53D6"\u4E0A\u5929\u8A00\u597D\u4E8B"'
};
function folkFestivalsOf(names) {
  const result = [];
  const seen = /* @__PURE__ */ new Set();
  for (const name2 of names) {
    const custom = CUSTOMS[name2];
    if (custom !== void 0 && !seen.has(name2)) {
      seen.add(name2);
      result.push({ name: name2, custom });
    }
  }
  return result;
}
var FOLK_FESTIVAL_NAMES = Object.keys(CUSTOMS);

// src/ganzhi-utils.ts
var EARTH_BRANCHES = ["\u5B50", "\u4E11", "\u5BC5", "\u536F", "\u8FB0", "\u5DF3", "\u5348", "\u672A", "\u7533", "\u9149", "\u620C", "\u4EA5"];
function hourBranchOrdinal(hour) {
  return Math.floor((hour + 1) % 24 / 2) + 1;
}
function branchOfGanZhi(ganZhi) {
  return ganZhi.slice(-1);
}
var LIU_HE = [
  ["\u5B50", "\u4E11"],
  ["\u5BC5", "\u4EA5"],
  ["\u536F", "\u620C"],
  ["\u8FB0", "\u9149"],
  ["\u5DF3", "\u7533"],
  ["\u5348", "\u672A"]
];
var SAN_HE = [
  ["\u7533", "\u5B50", "\u8FB0"],
  ["\u4EA5", "\u536F", "\u672A"],
  ["\u5BC5", "\u5348", "\u620C"],
  ["\u5DF3", "\u9149", "\u4E11"]
];
var LIU_CHONG = [
  ["\u5B50", "\u5348"],
  ["\u4E11", "\u672A"],
  ["\u5BC5", "\u7533"],
  ["\u536F", "\u9149"],
  ["\u8FB0", "\u620C"],
  ["\u5DF3", "\u4EA5"]
];
var LIU_HAI = [
  ["\u5B50", "\u672A"],
  ["\u4E11", "\u5348"],
  ["\u5BC5", "\u5DF3"],
  ["\u536F", "\u8FB0"],
  ["\u7533", "\u4EA5"],
  ["\u9149", "\u620C"]
];
var XIANG_XING = [
  ["\u5B50", "\u536F"],
  ["\u5BC5", "\u5DF3", "\u7533"],
  ["\u4E11", "\u620C", "\u672A"]
];
var SELF_XING = ["\u8FB0", "\u5348", "\u9149", "\u4EA5"];
var LIU_PO = [
  ["\u5B50", "\u9149"],
  ["\u5348", "\u536F"],
  ["\u5BC5", "\u4EA5"],
  ["\u5DF3", "\u7533"],
  ["\u8FB0", "\u4E11"],
  ["\u620C", "\u672A"]
];
function hitsPair(a, b, pairs) {
  return pairs.some(([x, y]) => x === a && y === b || x === b && y === a);
}
function branchRelation(a, b) {
  if (hitsPair(a, b, LIU_HE)) return "\u516D\u5408";
  if (a !== b && SAN_HE.some((group) => group.includes(a) && group.includes(b))) return "\u4E09\u5408";
  if (hitsPair(a, b, LIU_CHONG)) return "\u516D\u51B2";
  if (hitsPair(a, b, LIU_HAI)) return "\u516D\u5BB3";
  if (a !== b && XIANG_XING.some((group) => group.includes(a) && group.includes(b))) return "\u76F8\u5211";
  if (a === b && SELF_XING.includes(a)) return "\u81EA\u5211";
  return void 0;
}
var RELATION_NOTES = {
  \u516D\u5408: "\u516D\u5408\uFF0C\u4F20\u7EDF\u89C6\u4E3A\u76F8\u5904\u878D\u6D3D\u3001\u5F7C\u6B64\u8865\u4F4D",
  \u4E09\u5408: "\u4E09\u5408\uFF0C\u4F20\u7EDF\u89C6\u4E3A\u5FD7\u8DA3\u76F8\u8FD1\u3001\u6613\u6210\u5408\u529B",
  \u516D\u51B2: "\u516D\u51B2\uFF0C\u4F20\u7EDF\u89C6\u4E3A\u8282\u594F\u76F8\u53CD\u3001\u9700\u591A\u8BA9\u4E00\u6B65",
  \u516D\u5BB3: "\u516D\u5BB3\uFF0C\u4F20\u7EDF\u89C6\u4E3A\u6613\u751F\u7EC6\u788E\u6469\u64E6",
  \u76F8\u5211: "\u76F8\u5211\uFF0C\u4F20\u7EDF\u89C6\u4E3A\u6613\u8D77\u53E3\u89D2\u4E89\u6267",
  \u81EA\u5211: "\u81EA\u5211\uFF08\u540C\u652F\uFF09\uFF0C\u4F20\u7EDF\u89C6\u4E3A\u81EA\u6211\u6D88\u8017\uFF0C\u4E0E\u5BF9\u65B9\u65E0\u76F4\u63A5\u51B2\u5408"
};
var TAI_SUI_RELATIONS = ["\u503C\u592A\u5C81", "\u51B2\u592A\u5C81", "\u5211\u592A\u5C81", "\u5BB3\u592A\u5C81", "\u7834\u592A\u5C81"];
function taiSuiRelations(personBranch, yearBranch) {
  if (personBranch === yearBranch) return ["\u503C\u592A\u5C81"];
  const out = [];
  if (hitsPair(personBranch, yearBranch, LIU_CHONG)) out.push("\u51B2\u592A\u5C81");
  if (XIANG_XING.some((group) => group.includes(personBranch) && group.includes(yearBranch))) out.push("\u5211\u592A\u5C81");
  if (hitsPair(personBranch, yearBranch, LIU_HAI)) out.push("\u5BB3\u592A\u5C81");
  if (hitsPair(personBranch, yearBranch, LIU_PO)) out.push("\u7834\u592A\u5C81");
  return out;
}
var TAI_SUI_NOTES = {
  \u503C\u592A\u5C81: "\u503C\u592A\u5C81\uFF08\u672C\u547D\u5E74\uFF09\uFF1A\u5E74\u652F\u4E0E\u6D41\u5E74\u5730\u652F\u76F8\u540C",
  \u51B2\u592A\u5C81: "\u51B2\u592A\u5C81\uFF1A\u5E74\u652F\u4E0E\u6D41\u5E74\u5730\u652F\u516D\u51B2",
  \u5211\u592A\u5C81: "\u5211\u592A\u5C81\uFF1A\u5E74\u652F\u4E0E\u6D41\u5E74\u5730\u652F\u76F8\u5211",
  \u5BB3\u592A\u5C81: "\u5BB3\u592A\u5C81\uFF1A\u5E74\u652F\u4E0E\u6D41\u5E74\u5730\u652F\u516D\u5BB3",
  \u7834\u592A\u5C81: "\u7834\u592A\u5C81\uFF1A\u5E74\u652F\u4E0E\u6D41\u5E74\u5730\u652F\u516D\u7834"
};

// src/bone-weight.ts
var YEAR_WEIGHTS = {
  \u7532\u5B50: 12,
  \u4E59\u4E11: 9,
  \u4E19\u5BC5: 6,
  \u4E01\u536F: 7,
  \u620A\u8FB0: 12,
  \u5DF1\u5DF3: 5,
  \u5E9A\u5348: 9,
  \u8F9B\u672A: 8,
  \u58EC\u7533: 7,
  \u7678\u9149: 8,
  \u7532\u620C: 15,
  \u4E59\u4EA5: 9,
  \u4E19\u5B50: 16,
  \u4E01\u4E11: 8,
  \u620A\u5BC5: 8,
  \u5DF1\u536F: 19,
  \u5E9A\u8FB0: 12,
  \u8F9B\u5DF3: 6,
  \u58EC\u5348: 8,
  \u7678\u672A: 7,
  \u7532\u7533: 5,
  \u4E59\u9149: 15,
  \u4E19\u620C: 6,
  \u4E01\u4EA5: 16,
  \u620A\u5B50: 15,
  \u5DF1\u4E11: 7,
  \u5E9A\u5BC5: 9,
  \u8F9B\u536F: 12,
  \u58EC\u8FB0: 10,
  \u7678\u5DF3: 7,
  \u7532\u5348: 15,
  \u4E59\u672A: 6,
  \u4E19\u7533: 5,
  \u4E01\u9149: 14,
  \u620A\u620C: 14,
  \u5DF1\u4EA5: 9,
  \u5E9A\u5B50: 7,
  \u8F9B\u4E11: 7,
  \u58EC\u5BC5: 9,
  \u7678\u536F: 12,
  \u7532\u8FB0: 8,
  \u4E59\u5DF3: 7,
  \u4E19\u5348: 13,
  \u4E01\u672A: 5,
  \u620A\u7533: 14,
  \u5DF1\u9149: 5,
  \u5E9A\u620C: 9,
  \u8F9B\u4EA5: 17,
  \u58EC\u5B50: 5,
  \u7678\u4E11: 7,
  \u7532\u5BC5: 12,
  \u4E59\u536F: 8,
  \u4E19\u8FB0: 8,
  \u4E01\u5DF3: 6,
  \u620A\u5348: 19,
  \u5DF1\u672A: 6,
  \u5E9A\u7533: 8,
  \u8F9B\u9149: 16,
  \u58EC\u620C: 10,
  \u7678\u4EA5: 6
};
var MONTH_WEIGHTS = [0, 6, 7, 18, 9, 5, 16, 9, 15, 18, 8, 9, 5];
var DAY_WEIGHTS = [
  0,
  5,
  10,
  8,
  15,
  16,
  15,
  8,
  16,
  8,
  16,
  9,
  17,
  8,
  17,
  10,
  8,
  9,
  18,
  5,
  15,
  10,
  9,
  8,
  9,
  15,
  18,
  7,
  8,
  16,
  6
];
var HOUR_WEIGHTS = [16, 6, 7, 10, 9, 16, 10, 8, 8, 9, 6, 6];
var HOUR_BRANCH_LABELS = ["\u5B50", "\u4E11", "\u5BC5", "\u536F", "\u8FB0", "\u5DF3", "\u5348", "\u672A", "\u7533", "\u9149", "\u620C", "\u4EA5"];
function qianToText(qian) {
  const liang = Math.floor(qian / 10);
  const rest = qian % 10;
  if (liang === 0) return `${rest}\u94B1`;
  if (rest === 0) return `${liang}\u4E24`;
  return `${liang}\u4E24${rest}\u94B1`;
}
var BONE_NOTE = "\u79F0\u9AA8\u6309\u901A\u884C\u672C\u91CD\u91CF\u8868\u9010\u9879\u76F8\u52A0\uFF1B\u9AA8\u91CD\u5BF9\u5E94\u7684\u6B4C\u8BC0\u56E0\u5404\u6284\u672C\u7528\u5B57\u5DEE\u5F02\u8F83\u5927\uFF0C\u672C\u5DE5\u5177\u4E0D\u5185\u7F6E\uFF0C\u8BF7\u5BF9\u7167\u4F60\u6240\u4FE1\u7248\u672C\u67E5\u5BF9\u3002";
function buildBoneWeight(yearGanZhi, lunarMonth, lunarDay, hour) {
  const yearQian = YEAR_WEIGHTS[yearGanZhi];
  if (yearQian === void 0) {
    throw new Error(`unknown year GanZhi for bone weight: ${yearGanZhi}`);
  }
  if (!Number.isInteger(lunarMonth) || lunarMonth < 1 || lunarMonth > 12) {
    throw new Error(`lunarMonth must be 1-12, got ${String(lunarMonth)}`);
  }
  if (!Number.isInteger(lunarDay) || lunarDay < 1 || lunarDay > 30) {
    throw new Error(`lunarDay must be 1-30, got ${String(lunarDay)}`);
  }
  const h = hour ?? 12;
  const hourIndex2 = hourBranchOrdinal(h) - 1;
  const monthQian = MONTH_WEIGHTS[lunarMonth];
  const dayQian = DAY_WEIGHTS[lunarDay];
  const hourQian = HOUR_WEIGHTS[hourIndex2];
  const items = [
    { label: "\u5E74", key: yearGanZhi, qian: yearQian, text: qianToText(yearQian) },
    { label: "\u6708", key: `${lunarMonth}\u6708`, qian: monthQian, text: qianToText(monthQian) },
    { label: "\u65E5", key: `${lunarDay}\u65E5`, qian: dayQian, text: qianToText(dayQian) },
    { label: "\u65F6", key: `${HOUR_BRANCH_LABELS[hourIndex2]}\u65F6`, qian: hourQian, text: qianToText(hourQian) }
  ];
  const totalQian = items.reduce((sum, item) => sum + item.qian, 0);
  return {
    items,
    totalQian,
    totalText: qianToText(totalQian),
    note: BONE_NOTE
  };
}

// src/compatibility.ts
var WU_XING = ["\u6728", "\u706B", "\u571F", "\u91D1", "\u6C34"];
function pairInfo(selfGanZhi, partnerGanZhi) {
  const selfBranch = branchOfGanZhi(selfGanZhi);
  const partnerBranch = branchOfGanZhi(partnerGanZhi);
  const relation = branchRelation(selfBranch, partnerBranch);
  return {
    self: selfBranch,
    partner: partnerBranch,
    ...relation === void 0 ? {} : { relation },
    note: relation === void 0 ? "\u4E24\u652F\u65E0\u51B2\u65E0\u5408" : RELATION_NOTES[relation]
  };
}
function complementOf(selfCounts, partnerCounts) {
  const items = [];
  const details = [];
  for (const wx of WU_XING) {
    const mine = selfCounts[wx] ?? 0;
    const theirs = partnerCounts[wx] ?? 0;
    if (mine === 0 && theirs >= 2) {
      items.push(wx);
      details.push(`\u672C\u65B9\u65E0${wx}\uFF0C\u5BF9\u65B9${wx}\u6709 ${theirs} \u4E2A`);
    } else if (theirs === 0 && mine >= 2) {
      items.push(wx);
      details.push(`\u5BF9\u65B9\u65E0${wx}\uFF0C\u672C\u65B9${wx}\u6709 ${mine} \u4E2A`);
    }
  }
  return { items, details };
}
function compareCompatibility(self, partner) {
  const { items, details } = complementOf(self.wuXingCounts, partner.wuXingCounts);
  const notes = [
    '\u5E74\u652F\u770B\u751F\u8096\u4F4D\uFF08\u4F20\u7EDF\u4E0A\u91CD"\u5408"\uFF09\uFF0C\u65E5\u652F\u770B\u914D\u5076\u5BAB\uFF08\u4F20\u7EDF\u4E0A\u91CD"\u51B2"\uFF09\uFF0C\u4E24\u8005\u7ED3\u8BBA\u53EF\u4EE5\u4E0D\u540C\uFF0C\u4E0D\u4EE3\u8868\u77DB\u76FE\u3002'
  ];
  if (details.length > 0) notes.push(...details);
  else notes.push('\u53CC\u65B9\u4E94\u884C\u5206\u5E03\u63A5\u8FD1\uFF0C\u6CA1\u6709"\u4E00\u65B9\u7F3A\u3001\u53E6\u4E00\u65B9\u65FA"\u7684\u660E\u663E\u4E92\u8865\u9879\u3002');
  return {
    partnerPillars: { year: partner.year, day: partner.day },
    yearBranches: pairInfo(self.year, partner.year),
    dayBranches: pairInfo(self.day, partner.day),
    wuXingComplement: items,
    wuXingNote: items.length === 0 ? "\u65E0\u660E\u663E\u4E94\u884C\u4E92\u8865" : `\u4E92\u8865\u4E94\u884C\uFF1A${items.join("\u3001")}`,
    notes
  };
}

// src/ziwei.ts
var PALACES = ["\u547D\u5BAB", "\u5144\u5F1F", "\u592B\u59BB", "\u5B50\u5973", "\u8D22\u5E1B", "\u75BE\u5384", "\u8FC1\u79FB", "\u4EA4\u53CB", "\u5B98\u7984", "\u7530\u5B85", "\u798F\u5FB7", "\u7236\u6BCD"];
var BRANCHES = ["\u5B50", "\u4E11", "\u5BC5", "\u536F", "\u8FB0", "\u5DF3", "\u5348", "\u672A", "\u7533", "\u9149", "\u620C", "\u4EA5"];
var STEMS = ["\u7532", "\u4E59", "\u4E19", "\u4E01", "\u620A", "\u5DF1", "\u5E9A", "\u8F9B", "\u58EC", "\u7678"];
var JU_BY_ELEMENT = {
  \u6C34: 2,
  \u6728: 3,
  \u91D1: 4,
  \u571F: 5,
  \u706B: 6
};
var JU_NAMES = {
  2: "\u6C34\u4E8C\u5C40",
  3: "\u6728\u4E09\u5C40",
  4: "\u91D1\u56DB\u5C40",
  5: "\u571F\u4E94\u5C40",
  6: "\u706B\u516D\u5C40"
};
var YIN_STEM_BY_YEAR = {
  \u7532: "\u4E19",
  \u5DF1: "\u4E19",
  \u4E59: "\u620A",
  \u5E9A: "\u620A",
  \u4E19: "\u5E9A",
  \u8F9B: "\u5E9A",
  \u4E01: "\u58EC",
  \u58EC: "\u58EC",
  \u620A: "\u7532",
  \u7678: "\u7532"
};
var KUI_YUE = {
  \u7532: ["\u4E11", "\u672A"],
  \u620A: ["\u4E11", "\u672A"],
  \u5E9A: ["\u4E11", "\u672A"],
  \u4E59: ["\u5B50", "\u7533"],
  \u5DF1: ["\u5B50", "\u7533"],
  \u4E19: ["\u4EA5", "\u9149"],
  \u4E01: ["\u4EA5", "\u9149"],
  \u8F9B: ["\u5348", "\u5BC5"],
  \u58EC: ["\u536F", "\u5DF3"],
  \u7678: ["\u536F", "\u5DF3"]
};
var LU_CUN = {
  \u7532: "\u5BC5",
  \u4E59: "\u536F",
  \u4E19: "\u5DF3",
  \u620A: "\u5DF3",
  \u4E01: "\u5348",
  \u5DF1: "\u5348",
  \u5E9A: "\u7533",
  \u8F9B: "\u9149",
  \u58EC: "\u4EA5",
  \u7678: "\u5B50"
};
var HUO_LING_START = {
  \u7533: ["\u5BC5", "\u620C"],
  \u5B50: ["\u5BC5", "\u620C"],
  \u8FB0: ["\u5BC5", "\u620C"],
  \u5BC5: ["\u4E11", "\u536F"],
  \u5348: ["\u4E11", "\u536F"],
  \u620C: ["\u4E11", "\u536F"],
  \u5DF3: ["\u536F", "\u620C"],
  \u9149: ["\u536F", "\u620C"],
  \u4E11: ["\u536F", "\u620C"],
  \u4EA5: ["\u9149", "\u620C"],
  \u536F: ["\u9149", "\u620C"],
  \u672A: ["\u9149", "\u620C"]
};
var TIAN_MA = {
  \u5BC5: "\u7533",
  \u5348: "\u7533",
  \u620C: "\u7533",
  \u7533: "\u5BC5",
  \u5B50: "\u5BC5",
  \u8FB0: "\u5BC5",
  \u5DF3: "\u4EA5",
  \u9149: "\u4EA5",
  \u4E11: "\u4EA5",
  \u4EA5: "\u5DF3",
  \u536F: "\u5DF3",
  \u672A: "\u5DF3"
};
var BRIGHTNESS = {
  \u7D2B\u5FAE: "\u5E73\u5E99\u65FA\u65FA\u5F97\u65FA\u5E99\u5E99\u65FA\u65FA\u5F97\u65FA",
  \u5929\u673A: "\u5E99\u9677\u5F97\u65FA\u5229\u5E73\u5E99\u9677\u5F97\u65FA\u5229\u5E73",
  \u592A\u9633: "\u9677\u4E0D\u65FA\u5E99\u65FA\u65FA\u65FA\u5F97\u5F97\u5E73\u4E0D\u9677",
  \u6B66\u66F2: "\u65FA\u5E99\u5F97\u5229\u5E99\u5E73\u65FA\u5E99\u5F97\u5229\u5E99\u5E73",
  \u5929\u540C: "\u65FA\u4E0D\u5229\u5E73\u5E73\u5E99\u9677\u4E0D\u65FA\u5E73\u5E73\u5E99",
  \u5EC9\u8D1E: "\u5E73\u5229\u5E99\u5E73\u5229\u9677\u5E73\u5229\u5E99\u5E73\u5229\u9677",
  \u5929\u5E9C: "\u5E99\u5E99\u5E99\u5F97\u5E99\u5F97\u65FA\u5E99\u5F97\u65FA\u5E99\u5F97",
  \u592A\u9634: "\u5E99\u5E99\u65FA\u9677\u9677\u9677\u4E0D\u4E0D\u5229\u65FA\u65FA\u5E99",
  \u8D2A\u72FC: "\u65FA\u5E99\u5E73\u5229\u5E99\u9677\u65FA\u5E99\u5E73\u5229\u5E99\u9677",
  \u5DE8\u95E8: "\u65FA\u4E0D\u5E99\u5E99\u9677\u65FA\u65FA\u4E0D\u5E99\u5E99\u9677\u65FA",
  \u5929\u76F8: "\u5E99\u5E99\u5E99\u9677\u5F97\u5F97\u5E99\u5F97\u5E99\u9677\u5F97\u5F97",
  \u5929\u6881: "\u5E99\u65FA\u5E99\u5E99\u5E99\u9677\u5E99\u65FA\u9677\u5F97\u5E99\u9677",
  \u4E03\u6740: "\u65FA\u5E99\u5E99\u65FA\u5E99\u5E73\u65FA\u5E99\u5E99\u65FA\u5E99\u5E73",
  \u7834\u519B: "\u5E99\u65FA\u5F97\u9677\u65FA\u5E73\u5E99\u65FA\u5F97\u9677\u65FA\u5E73"
};
var CHANG_SHENG_12 = ["\u957F\u751F", "\u6C90\u6D74", "\u51A0\u5E26", "\u4E34\u5B98", "\u5E1D\u65FA", "\u8870", "\u75C5", "\u6B7B", "\u5893", "\u7EDD", "\u80CE", "\u517B"];
var BO_SHI_12 = ["\u535A\u58EB", "\u529B\u58EB", "\u9752\u9F99", "\u5C0F\u8017", "\u5C06\u519B", "\u594F\u4E66", "\u98DE\u5EC9", "\u559C\u795E", "\u75C5\u7B26", "\u5927\u8017", "\u4F0F\u5175", "\u5B98\u5E9C"];
var JIANG_QIAN_12 = ["\u5C06\u661F", "\u6500\u978D", "\u5C81\u9A7F", "\u606F\u795E", "\u534E\u76D6", "\u52AB\u715E", "\u707E\u715E", "\u5929\u715E", "\u6307\u80CC", "\u54B8\u6C60", "\u6708\u715E", "\u4EA1\u795E"];
var SUI_QIAN_12 = ["\u5C81\u5EFA", "\u6666\u6C14", "\u4E27\u95E8", "\u8D2F\u7D22", "\u5B98\u7B26", "\u5C0F\u8017", "\u5927\u8017", "\u9F99\u5FB7", "\u767D\u864E", "\u5929\u5FB7", "\u540A\u5BA2", "\u75C5\u7B26"];
var CHANG_SHENG_START = { 2: 8, 3: 11, 4: 5, 5: 8, 6: 2 };
var JIANG_QIAN_START = {
  \u5BC5: 6,
  \u5348: 6,
  \u620C: 6,
  \u7533: 0,
  \u5B50: 0,
  \u8FB0: 0,
  \u5DF3: 9,
  \u9149: 9,
  \u4E11: 9,
  \u4EA5: 3,
  \u536F: 3,
  \u672A: 3
};
var XIAO_XIAN_START = {
  \u5BC5: 4,
  \u5348: 4,
  \u620C: 4,
  \u7533: 10,
  \u5B50: 10,
  \u8FB0: 10,
  \u5DF3: 7,
  \u9149: 7,
  \u4E11: 7,
  \u4EA5: 1,
  \u536F: 1,
  \u672A: 1
};
var MING_ZHU = {
  \u5B50: "\u8D2A\u72FC",
  \u4E11: "\u5DE8\u95E8",
  \u5BC5: "\u7984\u5B58",
  \u536F: "\u6587\u66F2",
  \u8FB0: "\u5EC9\u8D1E",
  \u5DF3: "\u6B66\u66F2",
  \u5348: "\u7834\u519B",
  \u672A: "\u6B66\u66F2",
  \u7533: "\u5EC9\u8D1E",
  \u9149: "\u6587\u66F2",
  \u620C: "\u7984\u5B58",
  \u4EA5: "\u5DE8\u95E8"
};
var SHEN_ZHU = {
  \u5B50: "\u706B\u661F",
  \u5348: "\u706B\u661F",
  \u4E11: "\u5929\u76F8",
  \u672A: "\u5929\u76F8",
  \u5BC5: "\u5929\u6881",
  \u7533: "\u5929\u6881",
  \u536F: "\u5929\u540C",
  \u9149: "\u5929\u540C",
  \u8FB0: "\u6587\u660C",
  \u620C: "\u6587\u660C",
  \u5DF3: "\u5929\u673A",
  \u4EA5: "\u5929\u673A"
};
var SI_HUA = {
  \u7532: ["\u5EC9\u8D1E", "\u7834\u519B", "\u6B66\u66F2", "\u592A\u9633"],
  \u4E59: ["\u5929\u673A", "\u5929\u6881", "\u7D2B\u5FAE", "\u592A\u9634"],
  \u4E19: ["\u5929\u540C", "\u5929\u673A", "\u6587\u660C", "\u5EC9\u8D1E"],
  \u4E01: ["\u592A\u9634", "\u5929\u540C", "\u5929\u673A", "\u5DE8\u95E8"],
  \u620A: ["\u8D2A\u72FC", "\u592A\u9634", "\u53F3\u5F3C", "\u5929\u673A"],
  \u5DF1: ["\u6B66\u66F2", "\u8D2A\u72FC", "\u5929\u6881", "\u6587\u66F2"],
  \u5E9A: ["\u592A\u9633", "\u6B66\u66F2", "\u592A\u9634", "\u5929\u540C"],
  \u8F9B: ["\u5DE8\u95E8", "\u592A\u9633", "\u6587\u66F2", "\u6587\u660C"],
  \u58EC: ["\u5929\u6881", "\u7D2B\u5FAE", "\u5DE6\u8F85", "\u6B66\u66F2"],
  \u7678: ["\u7834\u519B", "\u5DE8\u95E8", "\u592A\u9634", "\u8D2A\u72FC"]
};
var ZIWEI_SERIES = [
  ["\u5929\u673A", -1],
  ["\u592A\u9633", -3],
  ["\u6B66\u66F2", -4],
  ["\u5929\u540C", -5],
  ["\u5EC9\u8D1E", -8]
];
var TIANFU_SERIES = [
  ["\u592A\u9634", 1],
  ["\u8D2A\u72FC", 2],
  ["\u5DE8\u95E8", 3],
  ["\u5929\u76F8", 4],
  ["\u5929\u6881", 5],
  ["\u4E03\u6740", 6],
  ["\u7834\u519B", 10]
];
function ring(index) {
  return (index % 12 + 12) % 12;
}
function ziweiIndex(ju, day) {
  const quotient = Math.ceil(day / ju);
  const remainder = quotient * ju - day;
  const offset = remainder % 2 === 0 ? quotient + remainder : quotient - remainder;
  return ring(2 + offset - 1);
}
var NAYIN_GROUPS = [
  "\u91D1",
  "\u706B",
  "\u6728",
  "\u571F",
  "\u91D1",
  "\u706B",
  "\u6C34",
  "\u571F",
  "\u91D1",
  "\u6728",
  "\u6C34",
  "\u571F",
  "\u706B",
  "\u6728",
  "\u6C34",
  "\u91D1",
  "\u706B",
  "\u6728",
  "\u571F",
  "\u91D1",
  "\u706B",
  "\u6C34",
  "\u571F",
  "\u91D1",
  "\u6728",
  "\u6C34",
  "\u571F",
  "\u706B",
  "\u6728",
  "\u6C34"
];
function ganZhiIndex(ganZhi) {
  const stem = STEMS.indexOf(ganZhi.slice(0, 1));
  const branch = BRANCHES.indexOf(ganZhi.slice(1, 2));
  for (let index = 0; index < 60; index += 1) {
    if (index % 10 === stem && index % 12 === branch) return index;
  }
  throw new Error(`invalid GanZhi: ${ganZhi}`);
}
function elementOfGanZhi(ganZhi) {
  const group = Math.floor(ganZhiIndex(ganZhi) / 2);
  return NAYIN_GROUPS[group];
}
function juOfGanZhi(ganZhi) {
  const ju = JU_BY_ELEMENT[elementOfGanZhi(ganZhi)];
  if (ju === void 0) throw new Error(`unknown NaYin element for ${ganZhi}`);
  return ju;
}
function buildZiwei(input) {
  const { lunarMonth, lunarDay, hourOrdinal } = input;
  if (!Number.isInteger(lunarMonth) || lunarMonth < 1 || lunarMonth > 12) {
    throw new Error(`lunarMonth must be 1-12, got ${String(lunarMonth)}`);
  }
  if (!Number.isInteger(lunarDay) || lunarDay < 1 || lunarDay > 30) {
    throw new Error(`lunarDay must be 1-30, got ${String(lunarDay)}`);
  }
  if (!Number.isInteger(hourOrdinal) || hourOrdinal < 1 || hourOrdinal > 12) {
    throw new Error(`hourOrdinal must be 1-12, got ${String(hourOrdinal)}`);
  }
  const leapRule = input.leapMonthRule ?? "split";
  if (leapRule !== "split" && leapRule !== "current" && leapRule !== "next") {
    throw new Error(`leapMonthRule must be split/current/next, got ${String(leapRule)}`);
  }
  const nextMonth = Math.min(lunarMonth + 1, 12);
  const palaceMonth = input.isLeapMonth !== true ? lunarMonth : leapRule === "current" ? lunarMonth : leapRule === "next" ? nextMonth : lunarDay <= 15 ? lunarMonth : nextMonth;
  const monthIndex = ring(2 + palaceMonth - 1);
  const mingIndex = ring(monthIndex - (hourOrdinal - 1));
  const shenIndex = ring(monthIndex + (hourOrdinal - 1));
  const yearStem = input.yearGanZhi.slice(0, 1);
  const yinStem = YIN_STEM_BY_YEAR[yearStem];
  if (yinStem === void 0) throw new Error(`unknown year stem: ${yearStem}`);
  const yinStemIndex = STEMS.indexOf(yinStem);
  const mingStem = STEMS[(yinStemIndex + ring(mingIndex - 2)) % 10];
  const mingGanZhi = `${mingStem}${BRANCHES[mingIndex]}`;
  const ju = juOfGanZhi(mingGanZhi);
  const ziwei = ziweiIndex(ju, lunarDay);
  const tianfu = ring(4 - ziwei);
  const starMap = /* @__PURE__ */ new Map();
  const starIndex = /* @__PURE__ */ new Map();
  const put = (index, name2, type, brightness) => {
    const list = starMap.get(index) ?? [];
    list.push({ name: name2, type, ...brightness === void 0 ? {} : { brightness } });
    starMap.set(index, list);
    starIndex.set(name2, index);
  };
  const putMajor = (index, name2) => {
    put(index, name2, "\u4E3B\u661F", BRIGHTNESS[name2]?.[index]);
  };
  putMajor(ziwei, "\u7D2B\u5FAE");
  for (const [name2, delta] of ZIWEI_SERIES) putMajor(ring(ziwei + delta), name2);
  putMajor(tianfu, "\u5929\u5E9C");
  for (const [name2, delta] of TIANFU_SERIES) putMajor(ring(tianfu + delta), name2);
  put(ring(4 + palaceMonth - 1), "\u5DE6\u8F85", "\u5409\u661F");
  put(ring(10 - (palaceMonth - 1)), "\u53F3\u5F3C", "\u5409\u661F");
  put(ring(10 - (hourOrdinal - 1)), "\u6587\u660C", "\u5409\u661F");
  put(ring(4 + hourOrdinal - 1), "\u6587\u66F2", "\u5409\u661F");
  const kuiYue = KUI_YUE[yearStem];
  if (kuiYue !== void 0) {
    put(BRANCHES.indexOf(kuiYue[0]), "\u5929\u9B41", "\u5409\u661F");
    put(BRANCHES.indexOf(kuiYue[1]), "\u5929\u94BA", "\u5409\u661F");
  }
  const luBranch = LU_CUN[yearStem];
  if (luBranch !== void 0) {
    const lu = BRANCHES.indexOf(luBranch);
    put(lu, "\u7984\u5B58", "\u5409\u661F");
    put(ring(lu + 1), "\u64CE\u7F8A", "\u715E\u661F");
    put(ring(lu - 1), "\u9640\u7F57", "\u715E\u661F");
  }
  const yearBranch = input.yearGanZhi.slice(1, 2);
  const step = hourOrdinal - 1;
  const huoLing = HUO_LING_START[yearBranch];
  if (huoLing !== void 0) {
    put(ring(BRANCHES.indexOf(huoLing[0]) + step), "\u706B\u661F", "\u715E\u661F");
    put(ring(BRANCHES.indexOf(huoLing[1]) + step), "\u94C3\u661F", "\u715E\u661F");
  }
  put(ring(11 - step), "\u5730\u7A7A", "\u715E\u661F");
  put(ring(11 + step), "\u5730\u52AB", "\u715E\u661F");
  const maBranch = TIAN_MA[yearBranch];
  if (maBranch !== void 0) {
    put(BRANCHES.indexOf(maBranch), "\u5929\u9A6C", "\u5409\u661F");
  }
  const siHua = SI_HUA[yearStem];
  if (siHua !== void 0) {
    const labels = ["\u7984", "\u6743", "\u79D1", "\u5FCC"];
    for (let i = 0; i < 4; i += 1) {
      const target = siHua[i];
      for (const list of starMap.values()) {
        const star = list.find((item) => item.name === target);
        if (star !== void 0) star.hua = labels[i];
      }
    }
  }
  const yangYear = "\u7532\u4E19\u620A\u5E9A\u58EC".includes(yearStem);
  const forward = input.gender === void 0 ? void 0 : yangYear && input.gender === "male" || !yangYear && input.gender === "female";
  const direction = forward === void 0 ? void 0 : forward ? 1 : -1;
  const changShengStart = CHANG_SHENG_START[ju];
  const luIndex = luBranch === void 0 ? void 0 : BRANCHES.indexOf(luBranch);
  const jiangQianStart = JIANG_QIAN_START[yearBranch];
  const suiQianStart = BRANCHES.indexOf(yearBranch);
  const palaces = PALACES.map((name2, offset) => {
    const index = ring(mingIndex - offset);
    const stars = starMap.get(index) ?? [];
    const ordered = [...stars].sort((a, b) => {
      const rank = (star) => star.type === "\u4E3B\u661F" ? 0 : star.type === "\u5409\u661F" ? 1 : 2;
      return rank(a) - rank(b);
    });
    const palace = {
      name: name2,
      branch: BRANCHES[index],
      ganZhi: `${STEMS[(yinStemIndex + ring(index - 2)) % 10]}${BRANCHES[index]}`,
      stars: ordered
    };
    if (direction !== void 0 && changShengStart !== void 0) {
      palace.changSheng = CHANG_SHENG_12[ring((index - changShengStart) * direction)];
    }
    if (direction !== void 0 && luIndex !== void 0) {
      palace.boShi = BO_SHI_12[ring((index - luIndex) * direction)];
    }
    if (jiangQianStart !== void 0) palace.jiangQian = JIANG_QIAN_12[ring(index - jiangQianStart)];
    if (suiQianStart >= 0) palace.suiQian = SUI_QIAN_12[ring(index - suiQianStart)];
    if (direction !== void 0) {
      const k = ring((index - mingIndex) * direction);
      palace.daxian = `${ju + 10 * k}-${ju + 10 * k + 9}`;
    }
    return palace;
  });
  const indexToPalace = /* @__PURE__ */ new Map();
  for (const palace of palaces) indexToPalace.set(BRANCHES.indexOf(palace.branch), palace);
  for (const palace of palaces) {
    const palaceStem = palace.ganZhi.slice(0, 1);
    const hua = SI_HUA[palaceStem];
    if (hua === void 0) continue;
    const labels = ["\u7984", "\u6743", "\u79D1", "\u5FCC"];
    const palaceIndex = BRANCHES.indexOf(palace.branch);
    const selfHua = [];
    const feiHua = [];
    for (let i = 0; i < 4; i += 1) {
      const star = hua[i];
      const starPalace = starIndex.get(star);
      if (starPalace === void 0) continue;
      if (starPalace === palaceIndex) {
        selfHua.push(labels[i]);
      } else {
        const target = indexToPalace.get(starPalace);
        if (target !== void 0) feiHua.push({ hua: labels[i], target: target.name, star });
      }
    }
    if (selfHua.length > 0) palace.selfHua = selfHua;
    if (feiHua.length > 0) palace.feiHua = feiHua;
  }
  const laiYinGong = palaces.find((palace) => palace.ganZhi.slice(0, 1) === yearStem)?.name;
  const leapNote = leapRule === "current" ? "\u95F0\u6708\u91C7\u7528\u300C\u5168\u6309\u672C\u6708\u300D\u53E3\u5F84\uFF1A\u6574\u4E2A\u95F0\u6708\u90FD\u6309\u672C\u6708\u6392\u5BAB\u3002" : leapRule === "next" ? "\u95F0\u6708\u91C7\u7528\u300C\u5168\u6309\u4E0B\u6708\u300D\u53E3\u5F84\uFF1A\u6574\u4E2A\u95F0\u6708\u90FD\u6309\u4E0B\u6708\u6392\u5BAB\uFF08\u95F0\u814A\u6708\u65E0\u4E0B\u6708\uFF0C\u4ECD\u6309\u5341\u4E8C\u6708\uFF09\u3002" : "\u95F0\u6708\u91C7\u7528\u6298\u4E2D\u6CD5\uFF1A\u521D\u4E00\u81F3\u5341\u4E94\u6309\u672C\u6708\u3001\u5341\u516D\u81F3\u4E09\u5341\u6309\u4E0B\u6708\u3002";
  let liuNian;
  if (input.liuNian !== void 0) {
    const { year, ganZhi, age } = input.liuNian;
    const stem = ganZhi.slice(0, 1);
    const branch = ganZhi.slice(1, 2);
    const hua = SI_HUA[stem];
    if (hua === void 0) throw new Error(`unknown liuNian stem: ${stem}`);
    if (!BRANCHES.includes(branch)) throw new Error(`invalid liuNian GanZhi: ${ganZhi}`);
    liuNian = { year, ganZhi, age, mingGong: branch, siHua: { lu: hua[0], quan: hua[1], ke: hua[2], ji: hua[3] } };
  }
  let xiaoXian;
  if (liuNian !== void 0 && input.gender !== void 0) {
    const start = XIAO_XIAN_START[yearBranch];
    if (start !== void 0) {
      const dir = input.gender === "male" ? 1 : -1;
      xiaoXian = { age: liuNian.age, branch: BRANCHES[ring(start + (liuNian.age - 1) * dir)] };
    }
  }
  const notes = [
    "\u6392\u76D8\u542B\u5341\u56DB\u4E3B\u661F\uFF08\u6807\u5E99\u65FA\u5229\u9677\uFF0C\u4EC5\u4E3B\u661F\uFF09\u3001\u56DB\u5316\u3001\u5DE6\u8F85\u53F3\u5F3C\u3001\u6587\u660C\u6587\u66F2\u3001\u5929\u9B41\u5929\u94BA\u3001\u7984\u5B58\u3001\u64CE\u7F8A\u3001\u9640\u7F57\u3001\u706B\u661F\u3001\u94C3\u661F\u3001\u5730\u7A7A\u3001\u5730\u52AB\u3001\u5929\u9A6C\u3002",
    `${leapNote}\u5E74\u5E72\u652F\u6309\u519C\u5386\u5E74\uFF08\u6B63\u6708\u521D\u4E00\u6362\u5E74\uFF09\uFF0C\u4E0E\u516B\u5B57\u7684\u7ACB\u6625\u6362\u5E74\u4E0D\u540C\u3002`,
    "\u56DB\u5C42\u5341\u4E8C\u795E\uFF1A\u957F\u751F\u3001\u535A\u58EB\uFF08\u987A\u9006\u7531\u5E74\u5E72\u9634\u9633\u4E0E\u6027\u522B\u5B9A\uFF0C\u672A\u63D0\u4F9B\u6027\u522B\u65F6\u4E0D\u8F93\u51FA\u8FD9\u4E24\u5C42\uFF09\u3001\u5C06\u524D\u3001\u5C81\u524D\uFF08\u4E0D\u5206\u987A\u9006\uFF09\u3002",
    "\u5927\u9650\u8D77\u8FD0\u5C81 = \u5C40\u6570\u3001\u6BCF\u5BAB 10 \u5E74\uFF08\u9633\u7537\u9634\u5973\u987A\u3001\u9634\u7537\u9633\u5973\u9006\uFF0C\u9700\u6027\u522B\uFF09\uFF1B\u6D41\u5E74\u547D\u5BAB\u6309\u6D41\u5E74\u5730\u652F\u3001\u6D41\u5E74\u56DB\u5316\u6309\u6D41\u5E74\u5E72\uFF1B\u5C0F\u9650\u6309\u5E74\u652F\u4E09\u5408\u8D77 1 \u5C81\u5BAB\u3001\u7537\u987A\u5973\u9006\u3002",
    "\u81EA\u5316\u98DE\u661F\uFF1A\u5BAB\u5E72\u56DB\u5316\u843D\u672C\u5BAB\u661F\u4E3A\u81EA\u5316\uFF08selfHua\uFF09\uFF0C\u843D\u4ED6\u5BAB\u661F\u4E3A\u98DE\u5316\uFF08feiHua\uFF09\uFF1B\u6765\u56E0\u5BAB\u4E3A\u5BAB\u5E72\u4E0E\u751F\u5E74\u5E72\u76F8\u540C\u7684\u5BAB\u3002",
    "\u683C\u5C40\u5C1A\u672A\u5B9E\u73B0\u3002"
  ];
  return {
    wuXingJu: JU_NAMES[ju],
    ju,
    mingGong: BRANCHES[mingIndex],
    shenGong: BRANCHES[shenIndex],
    mingGanZhi,
    /** 命主（按命宫地支） */
    mingZhu: MING_ZHU[BRANCHES[mingIndex]] ?? "",
    /** 身主（按年支） */
    shenZhu: SHEN_ZHU[yearBranch] ?? "",
    palaces,
    ...liuNian === void 0 ? {} : { liuNian },
    ...xiaoXian === void 0 ? {} : { xiaoXian },
    ...laiYinGong === void 0 ? {} : { laiYinGong },
    notes,
    disclaimer: "\u7D2B\u5FAE\u6597\u6570\u4E3A\u4F20\u7EDF\u672F\u6570\uFF0C\u6392\u76D8\u6309\u901A\u884C\u672C\u63A8\u7B97\uFF1B\u540C\u4E00\u751F\u8FB0\u5728\u4E0D\u540C\u6D41\u6D3E\u4E0B\u661F\u66DC\u53EF\u80FD\u6709\u51FA\u5165\uFF0C\u7ED3\u679C\u4EC5\u4F9B\u5A31\u4E50\u53C2\u8003\uFF0C\u4E0D\u6784\u6210\u4EFB\u4F55\u51B3\u7B56\u4F9D\u636E\u3002"
  };
}

// src/solar-time.ts
var CHINA_DST_PERIODS = {
  1986: [5, 4, 9, 14],
  1987: [4, 12, 9, 13],
  1988: [4, 10, 9, 11],
  1989: [4, 16, 9, 17],
  1990: [4, 15, 9, 16],
  1991: [4, 14, 9, 15]
};
var STANDARD_MERIDIAN = 120;
function isInDst(year, month, day) {
  const period = CHINA_DST_PERIODS[year];
  if (period === void 0) return false;
  const [startMonth, startDay, endMonth, endDay] = period;
  const stamp = month * 100 + day;
  return stamp >= startMonth * 100 + startDay && stamp <= endMonth * 100 + endDay;
}
function equationOfTimeMinutes(year, month, day) {
  const start = Date.UTC(year, 0, 1);
  const current = Date.UTC(year, month - 1, day);
  const dayOfYear = Math.round((current - start) / 864e5) + 1;
  const b = 2 * Math.PI * (dayOfYear - 81) / 364;
  return 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
}
function adjustToStandardTime(input) {
  const notes = [];
  let deltaMinutes = 0;
  let dstApplied = false;
  let longitudeMinutes = 0;
  let equationMinutes = 0;
  if ((input.dst ?? "auto") === "auto" && isInDst(input.year, input.month, input.day)) {
    dstApplied = true;
    deltaMinutes -= 60;
    notes.push(`${input.year} \u5E74 ${input.month} \u6708 ${input.day} \u65E5\u5904\u4E8E\u590F\u4EE4\u65F6\u671F\u95F4\uFF0C\u949F\u8868\u65F6\u95F4\u5DF2\u56DE\u62E8 60 \u5206\u949F`);
  }
  if (input.longitude !== void 0) {
    if (!Number.isFinite(input.longitude) || input.longitude < -180 || input.longitude > 180) {
      throw new Error(`longitude must be between -180 and 180, got ${String(input.longitude)}`);
    }
    longitudeMinutes = (input.longitude - STANDARD_MERIDIAN) * 4;
    deltaMinutes += longitudeMinutes;
    const rounded = Math.round(longitudeMinutes);
    if (rounded !== 0) {
      const direction = rounded < 0 ? "\u504F\u897F" : "\u504F\u4E1C";
      notes.push(`\u4E1C\u7ECF ${input.longitude}\xB0\uFF0C\u76F8\u5BF9\u5317\u4EAC\u65F6${direction} ${Math.abs(rounded)} \u5206\u949F`);
    }
  }
  if (input.equationOfTime === true) {
    equationMinutes = equationOfTimeMinutes(input.year, input.month, input.day);
    deltaMinutes += equationMinutes;
    notes.push(`\u5747\u65F6\u5DEE ${equationMinutes >= 0 ? "+" : ""}${equationMinutes.toFixed(1)} \u5206\u949F`);
  }
  const base = Date.UTC(input.year, input.month - 1, input.day, input.hour, input.minute);
  const shifted = new Date(base + deltaMinutes * 6e4);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
    deltaMinutes,
    dstApplied,
    longitudeMinutes,
    equationMinutes,
    notes
  };
}

// src/lunar-core.ts
var { Solar, Lunar, LunarUtil } = lunarPkg;
var DISCLAIMER = "\u4F20\u7EDF\u5386\u6CD5\u4E0E\u547D\u7406\u5185\u5BB9\u4EC5\u4F9B\u53C2\u8003\u4E0E\u5A31\u4E50\uFF0C\u4E0D\u6784\u6210\u4EFB\u4F55\u4E13\u4E1A\u5EFA\u8BAE\u3002\u5B9C\u5FCC\u6570\u636E\u7531\u5F00\u6E90\u4E07\u5E74\u5386\u5E93\u6574\u7406\uFF0C\u53EF\u80FD\u4E0E\u5176\u4ED6\u9EC4\u5386\u7248\u672C\u5B58\u5728\u51FA\u5165\u3002";
var PICK_MAX_DAYS = 62;
var PICK_MAX_LISTED = 40;
var PICK_FORWARD_MAX_DAYS = 180;
var PICK_FORWARD_DEFAULT_LIMIT = 5;
var PLACEHOLDER_TERMS = ["\u65E0", "\u9980\u4E8B\u52FF\u53D6", "\u8BF8\u4E8B\u4E0D\u5B9C"];
function parseYmd2(text, label) {
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) {
    throw new Error(`${label} must be Gregorian date "YYYY-MM-DD" (e.g. 2026-01-15), got "${text}"`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12) throw new Error(`${label}: month must be 1-12, got ${month}`);
  if (day < 1 || day > 31) throw new Error(`${label}: day must be 1-31, got ${day}`);
  return { year, month, day };
}
function daysBetween(from, to) {
  const a = parseYmd2(from, "from");
  const b = parseYmd2(to, "to");
  createSolar(a.year, a.month, a.day, "from");
  createSolar(b.year, b.month, b.day, "to");
  const msFrom = Date.UTC(a.year, a.month - 1, a.day);
  const msTo = Date.UTC(b.year, b.month - 1, b.day);
  return Math.round((msTo - msFrom) / 864e5);
}
function createSolar(year, month, day, label) {
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (probe.getUTCMonth() !== month - 1 || probe.getUTCDate() !== day) {
    throw new Error(`${label}: not a valid Gregorian date ${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`);
  }
  return Solar.fromYmd(year, month, day);
}
function todaySolar() {
  const now = /* @__PURE__ */ new Date();
  return Solar.fromYmd(now.getFullYear(), now.getMonth() + 1, now.getDate());
}
function castClockOf(date, hour, options) {
  const now = /* @__PURE__ */ new Date();
  const useToday = date === void 0 || date === "";
  let year = now.getFullYear();
  let month = now.getMonth() + 1;
  let day = now.getDate();
  if (!useToday) {
    const parsed = parseYmd2(date, "date");
    year = parsed.year;
    month = parsed.month;
    day = parsed.day;
    createSolar(year, month, day, "date");
  }
  const h = hour ?? (useToday ? now.getHours() : 0);
  if (!Number.isInteger(h) || h < 0 || h > 23) {
    throw new Error(`hour must be an integer 0-23, got ${String(hour)}`);
  }
  const minute = hour === void 0 && useToday ? now.getMinutes() : 0;
  const adjusted = adjustToStandardTime({
    year,
    month,
    day,
    hour: h,
    minute,
    ...options?.longitude === void 0 ? {} : { longitude: options.longitude },
    ...options?.dst === void 0 ? {} : { dst: options.dst },
    ...options?.equationOfTime === void 0 ? {} : { equationOfTime: options.equationOfTime }
  });
  const changed = adjusted.deltaMinutes !== 0 || adjusted.dstApplied;
  return {
    year: adjusted.year,
    month: adjusted.month,
    day: adjusted.day,
    hour: adjusted.hour,
    minute: adjusted.minute,
    ...changed ? {
      adjustment: {
        notes: adjusted.notes,
        deltaMinutes: adjusted.deltaMinutes,
        dstApplied: adjusted.dstApplied
      }
    } : {}
  };
}
function castSolar(date, hour, options) {
  const clock = castClockOf(date, hour, options);
  return {
    solar: Solar.fromYmdHms(clock.year, clock.month, clock.day, clock.hour, clock.minute, 0),
    clock
  };
}
function guaPillarsOf(date, hour, options) {
  const clock = castClockOf(date, hour, options);
  const lunar = Solar.fromYmdHms(clock.year, clock.month, clock.day, clock.hour, clock.minute, 0).getLunar();
  const dayGanZhi = options?.sect === 2 ? lunar.getDayInGanZhi() : lunar.getDayInGanZhiExact();
  const monthGanZhi = lunar.getMonthInGanZhiExact();
  return { dayGan: dayGanZhi.slice(0, 1), dayGanZhi, monthGanZhi };
}
function resolveSolar(date, label) {
  if (date === void 0 || date === "") return todaySolar();
  const { year, month, day } = parseYmd2(date, label);
  try {
    return createSolar(year, month, day, label);
  } catch (error) {
    if (error instanceof Error && /not a valid Gregorian date/.test(error.message)) throw error;
    throw new Error(`${label}: not a valid Gregorian date "${date}" (${error instanceof Error ? error.message : String(error)})`);
  }
}
function lunarTextOf(lunar) {
  const leapPrefix = lunar.getMonth() < 0 ? "\u95F0" : "";
  return `${lunar.getYearInGanZhi()}(${lunar.getYearShengXiao()})\u5E74${leapPrefix}${lunar.getMonthInChinese()}\u6708${lunar.getDayInChinese()}`;
}
function validateHourArg(hour) {
  if (hour !== void 0 && (!Number.isInteger(hour) || hour < 0 || hour > 23)) {
    throw new Error("hour must be an integer 0-23 (24h clock)");
  }
}
function nineStarName(star) {
  return `${star.getNumber()}${star.getColor()}`;
}
function timesGridOf(lunar) {
  return lunar.getTimes().map((time) => {
    const ganZhi = time.getGanZhi();
    return {
      start: time.getMinHm(),
      // 时辰名取干支第二字（地支）。
      name: ganZhi.slice(1),
      ganZhi,
      tianShenType: time.getTianShenType(),
      tianShenLuck: time.getTianShenLuck(),
      nineStar: nineStarName(time.getNineStar())
    };
  });
}
function hourIndex(hour) {
  if (hour === 0) return 0;
  if (hour === 23) return 12;
  return Math.floor((hour + 1) / 2);
}
function buildAlmanac(date, hour, event, options) {
  validateHourArg(hour);
  const solar = resolveSolar(date, "date");
  const lunar = solar.getLunar();
  const nextJieQi = lunar.getNextJieQi();
  let wuHou = "";
  try {
    const hou = lunar.getHou();
    const wuHouName = lunar.getWuHou();
    if (typeof hou === "string" && typeof wuHouName === "string" && hou !== "" && wuHouName !== "") {
      wuHou = `${hou} \xB7 ${wuHouName}`;
    }
  } catch {
  }
  const result = {
    date: solar.toYmd(),
    weekday: `\u5468${solar.getWeekInChinese()}`,
    lunarText: lunarTextOf(lunar),
    ganzhi: {
      year: lunar.getYearInGanZhi(),
      month: lunar.getMonthInGanZhi(),
      day: lunar.getDayInGanZhi()
    },
    shengXiao: lunar.getYearShengXiao(),
    jieQi: lunar.getJieQi() ?? "",
    wuHou,
    nextJieQi: {
      name: nextJieQi.getName(),
      date: nextJieQi.getSolar().toYmd()
    },
    yi: [...lunar.getDayYi()],
    ji: [...lunar.getDayJi()],
    // 吉神宜趋 / 凶神宜忌（0.17.0）：lunar-javascript 同源数据，直接透传。
    jiShen: [...lunar.getDayJiShen()],
    xiongSha: [...lunar.getDayXiongSha()],
    chongSha: {
      desc: lunar.getDayChongDesc(),
      zodiac: lunar.getDayChongShengXiao(),
      sha: lunar.getDaySha()
    },
    zhiXing: lunar.getZhiXing(),
    tianShen: lunar.getDayTianShen(),
    tianShenType: lunar.getDayTianShenType(),
    tianShenLuck: lunar.getDayTianShenLuck(),
    positions: {
      xi: lunar.getDayPositionXiDesc(),
      cai: lunar.getDayPositionCaiDesc(),
      fu: lunar.getDayPositionFuDesc()
    },
    naYin: {
      year: lunar.getYearNaYin(),
      month: lunar.getMonthNaYin(),
      day: lunar.getDayNaYin()
    },
    pengZu: {
      gan: lunar.getPengZuGan(),
      zhi: lunar.getPengZuZhi()
    },
    dayLu: lunar.getDayLu(),
    positionTai: lunar.getDayPositionTai(),
    xiu28: {
      xiu: lunar.getXiu(),
      zheng: lunar.getZheng(),
      animal: lunar.getAnimal(),
      gong: lunar.getGong(),
      shou: lunar.getShou()
    },
    xunKong: lunar.getDayXunKong(),
    // 0.38.0 补全：历法库本来就算、此前没接出来的字段（三伏 / 数九在下方按需挂载）。
    liuYao: lunar.getLiuYao(),
    yueXiang: lunar.getYueXiang(),
    nineStar: {
      year: nineStarName(lunar.getYearNineStar()),
      month: nineStarName(lunar.getMonthNineStar()),
      day: nineStarName(lunar.getDayNineStar())
    },
    taiSui: {
      year: lunar.getYearPositionTaiSuiDesc(),
      month: lunar.getMonthPositionTaiSuiDesc(),
      day: lunar.getDayPositionTaiSuiDesc()
    },
    guiRen: {
      yang: lunar.getDayPositionYangGuiDesc(),
      yin: lunar.getDayPositionYinGuiDesc()
    },
    festivals: [...lunar.getFestivals()],
    otherFestivals: [...lunar.getOtherFestivals()],
    times: timesGridOf(lunar),
    disclaimer: DISCLAIMER
  };
  const fu = lunar.getFu();
  if (fu !== null && fu !== void 0) result.fu = String(fu.toFullString());
  const shuJiu = lunar.getShuJiu();
  if (shuJiu !== null && shuJiu !== void 0) result.shuJiu = String(shuJiu.toFullString());
  const holiday = holidayOf(result.date);
  if (holiday !== void 0) result.holiday = holiday;
  const folkFestivals = folkFestivalsOf([...result.festivals, ...result.otherFestivals]);
  if (folkFestivals.length > 0) result.folkFestivals = folkFestivals;
  if (hour !== void 0) {
    const times = lunar.getTimes();
    const selected = times[hourIndex(hour)];
    result.hourDetail = {
      start: selected.getMinHm(),
      name: selected.getGanZhi().slice(1),
      ganZhi: selected.getGanZhi(),
      tianShen: selected.getTianShen(),
      tianShenType: selected.getTianShenType(),
      tianShenLuck: selected.getTianShenLuck(),
      nineStar: nineStarName(selected.getNineStar()),
      yi: [...selected.getYi()],
      ji: [...selected.getJi()]
    };
  }
  if (event !== void 0 && event.trim() !== "") {
    result.eventVerdict = judgeEvent(result, event, hour);
  }
  if (options?.developerView === true) {
    const hints = devHintsFor(result.yi, result.ji);
    if (hints.yi.length > 0 || hints.ji.length > 0) result.devHints = hints;
  }
  return result;
}
var RANGE_MAX_DAYS = 7;
var RANGE_LIST_LIMIT = 6;
function ymdPlusDays(year, month, day, delta) {
  const d = new Date(Date.UTC(year, month - 1, day + delta));
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}
function toRangeDay(day) {
  const item = {
    date: day.date,
    weekday: day.weekday,
    lunarText: day.lunarText,
    dayGanZhi: day.ganzhi.day,
    yi: day.yi.slice(0, RANGE_LIST_LIMIT),
    ji: day.ji.slice(0, RANGE_LIST_LIMIT),
    chongSha: day.chongSha,
    tianShenType: day.tianShenType,
    tianShenLuck: day.tianShenLuck
  };
  if (day.holiday !== void 0) item.holiday = day.holiday;
  return item;
}
function buildRange(startDate, days, options) {
  if (!Number.isInteger(days) || days < 1 || days > RANGE_MAX_DAYS) {
    throw new Error(`days must be an integer between 1 and ${RANGE_MAX_DAYS}, got ${String(days)}`);
  }
  const solar = resolveSolar(startDate, "startDate");
  const first = parseYmd2(solar.toYmd(), "startDate");
  const items = [];
  for (let i = 0; i < days; i += 1) {
    const date = ymdPlusDays(first.year, first.month, first.day, i);
    items.push(toRangeDay(buildAlmanac(date, void 0, void 0, options)));
  }
  return {
    startDate: items[0].date,
    endDate: items[items.length - 1].date,
    days,
    items,
    disclaimer: DISCLAIMER
  };
}
function matchTermsIn(list, terms) {
  return list.filter((item) => !PLACEHOLDER_TERMS.includes(item) && terms.includes(item));
}
function judgeEvent(day, event, hour) {
  const trimmed = event.trim();
  const { terms } = resolveEvent(trimmed);
  const verdict = {
    event: trimmed,
    resolvedTerms: terms,
    verdict: "\u672A\u6536\u5F55",
    reason: ""
  };
  if (terms.length === 0) {
    verdict.reason = `\u4E8B\u9879 "${trimmed}" \u4E0D\u5728\u9EC4\u5386\u8BCD\u6761\u8868\u4E0E\u522B\u540D\u6620\u5C04\u4E2D\uFF0C\u9EC4\u5386\u5BF9\u5B83\u6CA1\u6709\u53EF\u67E5\u8BE2\u7684\u5B9C\u5FCC\u5224\u5B9A\u3002`;
    return verdict;
  }
  const jiHit = matchTermsIn(day.ji, terms);
  const yiHit = matchTermsIn(day.yi, terms);
  if (jiHit.length > 0) {
    verdict.verdict = "\u5FCC";
    verdict.reason = `\u5F53\u65E5\u5FCC\u5217\u8868\u542B ${jiHit.join("/")}\u3002`;
  } else if (yiHit.length > 0) {
    verdict.verdict = "\u5B9C";
    verdict.reason = `\u5F53\u65E5\u5B9C\u5217\u8868\u542B ${yiHit.join("/")}\u3002`;
  } else if (day.yi.includes("\u9980\u4E8B\u52FF\u53D6") || day.yi.includes("\u8BF8\u4E8B\u4E0D\u5B9C") || day.ji.includes("\u8BF8\u4E8B\u4E0D\u5B9C")) {
    verdict.verdict = "\u4E0D\u5B9C";
    verdict.reason = '\u5F53\u65E5\u5B9C\u4E3A"\u9980\u4E8B\u52FF\u53D6"\u6216\u5FCC\u4E3A"\u8BF8\u4E8B\u4E0D\u5B9C"\u2014\u2014\u9EC4\u5386\u672A\u8BA4\u53EF\u4EFB\u4F55\u6B63\u7ECF\u4E8B\u9879\uFF0C\u6309\u4F20\u7EDF\u4E0D\u5B9C\u529E\u7406\u3002';
  } else {
    verdict.verdict = "\u672A\u660E\u786E";
    verdict.reason = "\u5F53\u65E5\u5B9C\u5FCC\u5217\u8868\u5747\u672A\u63D0\u5230\u8BE5\u4E8B\u9879\uFF08\u9EC4\u5386\u5BF9\u6B64\u65E0\u660E\u786E\u8868\u6001\uFF09\uFF0C\u53EF\u7ED3\u5408\u5F53\u65E5\u9EC4\u9053/\u9ED1\u9053\u4E0E\u5EFA\u9664\u503C\u795E\u7EFC\u5408\u5224\u65AD\u3002";
  }
  if (hour !== void 0 && day.hourDetail !== void 0) {
    const detail = day.hourDetail;
    const hourYi = matchTermsIn(detail.yi, terms);
    const hourJi = matchTermsIn(detail.ji, terms);
    const level = hourJi.length > 0 ? "\u5FCC" : hourYi.length > 0 ? "\u5B9C" : "\u672A\u660E\u786E";
    verdict.hourCheck = {
      start: detail.start,
      name: detail.name,
      verdict: level,
      reason: level === "\u5B9C" ? `${detail.start} ${detail.name}\u65F6\u5B9C\u5217\u8868\u542B ${hourYi.join("/")}` : level === "\u5FCC" ? `${detail.start} ${detail.name}\u65F6\u5FCC\u5217\u8868\u542B ${hourJi.join("/")}` : `${detail.start} ${detail.name}\u65F6\u5B9C\u5FCC\u5217\u8868\u672A\u63D0\u5230\u8BE5\u4E8B\u9879`
    };
  }
  return verdict;
}
var ALMANAC_TERMS = [
  "\u796D\u7940",
  "\u5B89\u846C",
  "\u5AC1\u5A36",
  "\u51FA\u884C",
  "\u7948\u798F",
  "\u52A8\u571F",
  "\u5F00\u5149",
  "\u5B89\u5E8A",
  "\u5165\u6B93",
  "\u7EB3\u91C7",
  "\u7834\u571F",
  "\u79FB\u5F99",
  "\u89E3\u9664",
  "\u5165\u5B85",
  "\u4FEE\u9020",
  "\u62C6\u5378",
  "\u7ACB\u5238",
  "\u79FB\u67E9",
  "\u8BA2\u76DF",
  "\u4EA4\u6613",
  "\u6C42\u55E3",
  "\u542F\u94BB",
  "\u9664\u670D",
  "\u4F1A\u4EB2\u53CB",
  "\u6210\u670D",
  "\u51FA\u706B",
  "\u4E0A\u6881",
  "\u7EB3\u755C",
  "\u683D\u79CD",
  "\u6C90\u6D74",
  "\u51A0\u7B04",
  "\u7EB3\u8D22",
  "\u8FDB\u4EBA\u53E3",
  "\u8D77\u57FA",
  "\u88C1\u8863",
  "\u658B\u91AE",
  "\u7267\u517B",
  "\u5B89\u95E8",
  "\u7AD6\u67F1",
  "\u626B\u820D",
  "\u7ED3\u7F51",
  "\u7406\u53D1",
  "\u6302\u533E",
  "\u5851\u7ED8",
  "\u6CBB\u75C5",
  "\u574F\u57A3",
  "\u4F5C\u7076",
  "\u7ACB\u7891",
  "\u4F10\u6728",
  "\u8C22\u571F",
  "\u5B89\u673A\u68B0",
  "\u5B89\u9999",
  "\u7834\u5C4B",
  "\u6355\u6349",
  "\u585E\u7A74",
  "\u9020\u755C\u7A20",
  "\u754B\u730E",
  "\u5F00\u6C60",
  "\u76D6\u5C4B",
  "\u5E73\u6CBB\u9053\u6D82",
  "\u6C42\u533B",
  "\u4FEE\u575F",
  "\u7ECF\u7EDC",
  "\u653E\u6C34",
  "\u4FEE\u9970\u57A3\u5899",
  "\u5408\u5E10",
  "\u8865\u57A3",
  "\u5B9A\u78C9",
  "\u6398\u4E95",
  "\u5165\u5B66",
  "\u6559\u725B\u9A6C",
  "\u4F5C\u6881",
  "\u9020\u4ED3",
  "\u9020\u8F66\u5668",
  "\u53D6\u6E14",
  "\u6574\u624B\u8DB3\u7532",
  "\u5F00\u5395",
  "\u8D74\u4EFB",
  "\u5F00\u751F\u575F",
  "\u7F6E\u4EA7",
  "\u67B6\u9A6C",
  "\u5F00\u4ED3",
  "\u5F00\u67F1\u773C",
  "\u9020\u5E99",
  "\u5B89\u7893\u78D1",
  "\u7B51\u5824",
  "\u5408\u5BFF\u6728",
  "\u5408\u810A",
  "\u51FA\u8D27\u8D22",
  "\u9020\u8239",
  "\u96D5\u523B",
  "\u666E\u6E21",
  "\u9488\u7078",
  "\u8BF8\u4E8B\u4E0D\u5B9C",
  "\u4E60\u827A",
  "\u7EB3\u5A7F",
  "\u65AD\u8681",
  "\u9020\u6865",
  "\u5F00\u6E20",
  "\u916C\u795E",
  "\u95EE\u540D",
  "\u5272\u871C",
  "\u5F52\u5CAB",
  "\u5206\u5C45",
  "\u96C7\u4F63",
  "\u5F52\u5B81",
  "\u4FEE\u95E8",
  "\u65E0",
  "\u9980\u4E8B\u52FF\u53D6",
  // 0.33.0 补齐：2026 年实际宜忌数据中出现但原扫描表遗漏的词条（开市 184 次、行丧、词讼、探病）
  "\u5F00\u5E02",
  "\u884C\u4E27",
  "\u8BCD\u8BBC",
  "\u63A2\u75C5"
];
var EVENT_ALIASES = {
  \u5AC1\u5A36: ["\u7ED3\u5A5A", "\u5AC1\u5A36", "\u5A5A\u793C", "\u529E\u559C\u4E8B", "\u529E\u9152", "\u6446\u9152"],
  \u8BA2\u76DF: ["\u8BA2\u5A5A", "\u8BA2\u76DF", "\u6587\u5B9A"],
  \u7EB3\u91C7: ["\u63D0\u4EB2", "\u7EB3\u91C7"],
  \u95EE\u540D: ["\u95EE\u540D", "\u5408\u5A5A"],
  \u79FB\u5F99: ["\u642C\u5BB6", "\u79FB\u5F99", "\u4E54\u8FC1", "\u642C\u65B0\u5BB6"],
  \u5165\u5B85: ["\u5165\u5B85", "\u8FDB\u65B0\u5C45", "\u5165\u4F4F", "\u642C\u8FDB\u53BB"],
  \u5B89\u5E8A: ["\u5B89\u5E8A", "\u88C5\u5E8A", "\u653E\u5E8A"],
  \u5F00\u5E02: ["\u5F00\u4E1A", "\u5F00\u5F20", "\u5F00\u5E02", "\u5F00\u5E97", "\u5F00\u516C\u53F8"],
  \u4EA4\u6613: ["\u4EA4\u6613", "\u4E70\u5356", "\u6210\u4EA4"],
  \u7ACB\u5238: ["\u7B7E\u7EA6", "\u7ACB\u5238", "\u7B7E\u5408\u540C", "\u8BA2\u5408\u540C"],
  \u7EB3\u8D22: ["\u6536\u6B3E", "\u6536\u8D26", "\u6536\u94B1", "\u7EB3\u8D22", "\u8FDB\u8D26"],
  \u7F6E\u4EA7: ["\u4E70\u623F", "\u8D2D\u623F", "\u7F6E\u4E1A", "\u4E70\u5E97\u94FA", "\u7F6E\u4EA7"],
  \u4FEE\u9020: ["\u88C5\u4FEE", "\u4FEE\u9020", "\u6574\u4FEE", "\u4FEE\u7F2E", "\u7FFB\u65B0"],
  \u52A8\u571F: ["\u52A8\u571F", "\u5F00\u5DE5", "\u7834\u571F\u52A8\u5DE5"],
  \u4E0A\u6881: ["\u4E0A\u6881"],
  \u7AD6\u67F1: ["\u7AD6\u67F1"],
  \u8D77\u57FA: ["\u5960\u57FA", "\u8D77\u57FA"],
  \u76D6\u5C4B: ["\u76D6\u5C4B", "\u76D6\u623F", "\u5EFA\u623F"],
  \u4F5C\u7076: ["\u4F5C\u7076", "\u6253\u7076", "\u4FEE\u7076"],
  \u5B89\u95E8: ["\u5B89\u95E8", "\u88C5\u95E8"],
  \u6302\u533E: ["\u6302\u533E", "\u6302\u724C", "\u9898\u533E"],
  \u62C6\u5378: ["\u62C6\u5378", "\u62C6\u9664"],
  \u51FA\u884C: ["\u51FA\u884C", "\u65C5\u6E38", "\u51FA\u95E8", "\u8FDC\u884C", "\u51FA\u5DEE", "\u65C5\u884C"],
  \u796D\u7940: ["\u796D\u7940", "\u796D\u7956", "\u4E0A\u9999", "\u796D\u62DC"],
  \u7948\u798F: ["\u7948\u798F", "\u8BB8\u613F", "\u8FD8\u613F"],
  \u6C42\u55E3: ["\u6C42\u5B50", "\u6C42\u55E3"],
  \u916C\u795E: ["\u916C\u795E", "\u8FD8\u795E"],
  \u658B\u91AE: ["\u658B\u91AE", "\u505A\u6CD5\u4E8B"],
  \u5F00\u5149: ["\u5F00\u5149"],
  \u6C42\u533B: ["\u6C42\u533B", "\u770B\u75C5", "\u5C31\u533B", "\u624B\u672F"],
  \u9488\u7078: ["\u9488\u7078"],
  \u5165\u5B66: ["\u5165\u5B66", "\u5F00\u5B66", "\u4E0A\u5B66"],
  \u8D74\u4EFB: ["\u8D74\u4EFB", "\u4E0A\u4EFB", "\u5C31\u804C"],
  \u96C7\u4F63: ["\u96C7\u4F63", "\u62DB\u8058", "\u8BF7\u4EBA"],
  \u4F1A\u4EB2\u53CB: ["\u805A\u4F1A", "\u5BB4\u8BF7", "\u8BF7\u5BA2", "\u4F1A\u4EB2\u53CB"],
  \u7406\u53D1: ["\u7406\u53D1", "\u526A\u53D1", "\u526A\u5934\u53D1", "\u5243\u5934"],
  \u6C90\u6D74: ["\u6C90\u6D74", "\u6D17\u6FA1"],
  \u626B\u820D: ["\u626B\u820D", "\u5927\u626B\u9664", "\u6253\u626B"],
  \u89E3\u9664: ["\u9664\u65E7", "\u89E3\u9664"],
  \u683D\u79CD: ["\u683D\u79CD", "\u79CD\u690D", "\u79CD\u6811", "\u79CD\u82B1"],
  \u7EB3\u755C: ["\u7EB3\u755C", "\u4E70\u5BA0\u7269", "\u4E70\u7272\u755C"],
  \u4F10\u6728: ["\u4F10\u6728", "\u780D\u6811"],
  \u6398\u4E95: ["\u6398\u4E95", "\u6253\u4E95"],
  \u5F00\u6C60: ["\u5F00\u6C60", "\u6316\u6C60\u5858"],
  \u53D6\u6E14: ["\u53D6\u6E14", "\u6355\u9C7C", "\u9493\u9C7C"],
  \u7ACB\u7891: ["\u7ACB\u7891"],
  \u4FEE\u575F: ["\u4FEE\u575F"],
  \u5B89\u846C: ["\u5B89\u846C", "\u4E0B\u846C"],
  \u7834\u571F: ["\u7834\u571F"],
  \u5165\u6B93: ["\u5165\u6B93"],
  \u79FB\u67E9: ["\u79FB\u67E9"],
  \u9664\u670D: ["\u9664\u670D", "\u8131\u5B5D"],
  \u88C1\u8863: ["\u88C1\u8863", "\u505A\u8863\u670D", "\u5236\u8863"],
  \u51A0\u7B04: ["\u51A0\u7B04", "\u6210\u4EBA\u793C"],
  \u51FA\u8D27\u8D22: ["\u51FA\u8D27", "\u53D1\u8D27", "\u51FA\u8D27\u8D22"],
  \u5F00\u4ED3: ["\u5F00\u4ED3"],
  \u5F52\u5B81: ["\u5F52\u5B81", "\u56DE\u5A18\u5BB6"]
};
function resolveEvent(input) {
  const text = input.trim();
  if (text.length === 0) return { terms: [] };
  const terms = /* @__PURE__ */ new Set();
  if (ALMANAC_TERMS.includes(text)) {
    return { terms: [text] };
  }
  const loose = text.length >= 4;
  for (const [term, aliases] of Object.entries(EVENT_ALIASES)) {
    const hit = loose ? aliases.some((alias) => text.includes(alias)) : aliases.some((alias) => text === alias);
    if (hit) terms.add(term);
  }
  if (terms.size > 0) return { terms: [...terms] };
  if (text.length >= 2) {
    for (const term of ALMANAC_TERMS) {
      if (term.length >= 2 && (term.includes(text) || text.includes(term))) terms.add(term);
    }
  }
  return { terms: [...terms] };
}
function pickDays(options) {
  const event = options.event;
  const hasRange = options.startDate !== void 0 || options.endDate !== void 0;
  if (hasRange && (options.startDate === void 0 || options.endDate === void 0)) {
    throw new Error("startDate and endDate must be given together (or omit both to scan forward from today)");
  }
  const zodiac = options.zodiac;
  if (zodiac !== void 0 && !ZODIAC_LIST.includes(zodiac)) {
    throw new Error(`zodiac must be one of ${ZODIAC_LIST.join("/")}, got "${zodiac}"`);
  }
  const weekendOnly = options.weekendOnly === true;
  const isForward = !hasRange;
  const stopAt = isForward ? Math.min(Math.max(options.limit ?? PICK_FORWARD_DEFAULT_LIMIT, 1), 10) : PICK_MAX_LISTED;
  let startSolar;
  let endSolar;
  if (hasRange) {
    const from = parseYmd2(options.startDate, "startDate");
    const to = parseYmd2(options.endDate, "endDate");
    startSolar = createSolar(from.year, from.month, from.day, "startDate");
    endSolar = createSolar(to.year, to.month, to.day, "endDate");
  } else {
    startSolar = todaySolar();
    endSolar = startSolar.next(PICK_FORWARD_MAX_DAYS - 1);
  }
  const windowDays = endSolar.subtract(startSolar) + 1;
  if (windowDays < 1) {
    throw new Error(`endDate (${options.endDate}) must be on or after startDate (${options.startDate})`);
  }
  if (!isForward && windowDays > PICK_MAX_DAYS) {
    throw new Error(`date range too wide: ${windowDays} days; keep it within ${PICK_MAX_DAYS} days`);
  }
  const { terms } = resolveEvent(event);
  const days = [];
  let excludedByClash = 0;
  let excludedByWeekend = 0;
  let totalDays = 0;
  let lastScanned = startSolar;
  if (terms.length > 0) {
    for (let i = 0; i < windowDays; i++) {
      const daySolar = startSolar.next(i);
      lastScanned = daySolar;
      totalDays = i + 1;
      const lunar = daySolar.getLunar();
      const yi = [...lunar.getDayYi()];
      if (!yi.some((item) => terms.includes(item))) continue;
      const chongZodiac = lunar.getDayChongShengXiao();
      if (zodiac !== void 0 && chongZodiac === zodiac) {
        excludedByClash++;
        continue;
      }
      const weekday = `\u5468${daySolar.getWeekInChinese()}`;
      if (weekendOnly && weekday !== "\u5468\u516D" && weekday !== "\u5468\u65E5") {
        excludedByWeekend++;
        continue;
      }
      days.push({
        date: daySolar.toYmd(),
        weekday,
        lunarText: lunarTextOf(lunar),
        dayGanZhi: lunar.getDayInGanZhi(),
        tianShen: lunar.getDayTianShen(),
        tianShenType: lunar.getDayTianShenType(),
        zhiXing: lunar.getZhiXing(),
        chongZodiac,
        yi
      });
      if (days.length >= stopAt) break;
    }
  }
  const result = {
    event,
    mode: isForward ? "forward" : "range",
    matchedEvent: terms.length > 0,
    resolvedTerms: terms,
    rangeStart: startSolar.toYmd(),
    rangeEnd: terms.length > 0 ? isForward ? lastScanned.toYmd() : endSolar.toYmd() : startSolar.toYmd(),
    totalDays: terms.length > 0 ? isForward ? totalDays : windowDays : 0,
    matched: days.length,
    days,
    disclaimer: DISCLAIMER
  };
  if (isForward) result.limit = stopAt;
  const notes = [];
  if (terms.length === 0) {
    result.availableTerms = [...ALMANAC_TERMS.filter(
      (term) => term.length >= 2 && term !== "\u8BF8\u4E8B\u4E0D\u5B9C" && term !== "\u65E0" && term !== "\u9980\u4E8B\u52FF\u53D6"
    )];
    notes.push(`Event "${event}" did not match any almanac term. Ask the user to pick from availableTerms, then retry.`);
  } else {
    if (terms.length > 1) {
      notes.push(`Matched ${terms.length} almanac terms (${terms.join(" / ")}); a day counts if its \u5B9C list contains any of them.`);
    }
    if (isForward) {
      notes.push(`Forward mode: scanned ${result.rangeStart} ~ ${result.rangeEnd} (${result.totalDays} day(s)) from today, stopped at ${days.length} hit(s) (limit ${result.limit}). Pass startDate+endDate (\u226462 days) for an exhaustive window.`);
    }
  }
  if (zodiac !== void 0) {
    result.zodiac = zodiac;
    result.excludedByClash = excludedByClash;
    notes.push(`Zodiac filter: days clashing ${zodiac} (\u5F53\u65E5\u51B2${zodiac}) are excluded \u2014 ${excludedByClash} day(s) removed; each listed day shows its own \u51B2\u751F\u8096 in chongZodiac.`);
  }
  if (weekendOnly) {
    result.weekendOnly = true;
    result.excludedByWeekend = excludedByWeekend;
    notes.push(`Weekend filter: only \u5468\u516D/\u5468\u65E5 kept \u2014 ${excludedByWeekend} non-weekend matching day(s) skipped.`);
  }
  if (!isForward && days.length >= PICK_MAX_LISTED) {
    notes.push(`Match list truncated at ${PICK_MAX_LISTED} days; matched count covers the listed portion only when truncation happened.`);
  }
  if (notes.length > 0) result.notes = notes;
  return result;
}
var ZODIAC_ORDER = ["\u5B50\u9F20", "\u4E11\u725B", "\u5BC5\u864E", "\u536F\u5154", "\u8FB0\u9F99", "\u5DF3\u86C7", "\u5348\u9A6C", "\u672A\u7F8A", "\u7533\u7334", "\u9149\u9E21", "\u620C\u72D7", "\u4EA5\u732A"];
function validateHourMinute(hour, minute) {
  if (hour !== void 0 && (!Number.isInteger(hour) || hour < 0 || hour > 23)) {
    throw new Error("hour must be an integer 0-23 (24h clock)");
  }
  if (minute !== void 0 && (!Number.isInteger(minute) || minute < 0 || minute > 59)) {
    throw new Error("minute must be an integer 0-59");
  }
}
function wuXingCountsOf(four) {
  const counts = { \u6728: 0, \u706B: 0, \u571F: 0, \u91D1: 0, \u6C34: 0 };
  for (const pair of four) {
    for (const char of pair) {
      if (char in counts) counts[char]++;
    }
  }
  return counts;
}
function collectLiuNian(yun, from, count) {
  const items = [];
  for (const daYun of yun.getDaYun()) {
    const daYunGanZhi = daYun.getGanZhi() ?? "";
    for (const liuNian of daYun.getLiuNian()) {
      const year = liuNian.getYear();
      if (year < from) continue;
      items.push({
        year,
        age: liuNian.getAge(),
        ganZhi: liuNian.getGanZhi(),
        daYunGanZhi
      });
      if (items.length >= count) return items;
    }
  }
  return items;
}
var LIU_YUE_GAN_WUXING = {
  \u7532: "\u6728",
  \u4E59: "\u6728",
  \u4E19: "\u706B",
  \u4E01: "\u706B",
  \u620A: "\u571F",
  \u5DF1: "\u571F",
  \u5E9A: "\u91D1",
  \u8F9B: "\u91D1",
  \u58EC: "\u6C34",
  \u7678: "\u6C34"
};
var LIU_YUE_ZHI_WUXING = {
  \u5B50: "\u6C34",
  \u4E11: "\u571F",
  \u5BC5: "\u6728",
  \u536F: "\u6728",
  \u8FB0: "\u571F",
  \u5DF3: "\u706B",
  \u5348: "\u706B",
  \u672A: "\u571F",
  \u7533: "\u91D1",
  \u9149: "\u91D1",
  \u620C: "\u571F",
  \u4EA5: "\u6C34"
};
function lunarAfterMinutes(s, minutes) {
  const ms = Date.UTC(s.getYear(), s.getMonth() - 1, s.getDay(), s.getHour(), s.getMinute()) + minutes * 6e4;
  const d = new Date(ms);
  return Solar.fromYmdHms(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes(), 0).getLunar();
}
function fmtSolarMinute(s) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${s.getYear()}-${pad(s.getMonth())}-${pad(s.getDay())} ${pad(s.getHour())}:${pad(s.getMinute())}`;
}
function collectLiuYue(targetYear, dayGan, birthSolarYear) {
  if (!Number.isInteger(targetYear) || targetYear < 1 || targetYear > 9999) {
    throw new Error(`liuYueYear must be an integer year 1-9999, got ${String(targetYear)}`);
  }
  if (!(dayGan in LIU_YUE_GAN_WUXING)) {
    throw new Error(`dayGan must be a valid Heavenly Stem (\u7532\u4E59\u4E19\u4E01\u620A\u5DF1\u5E9A\u8F9B\u58EC\u7678), got "${dayGan}"`);
  }
  let cursorLunar = Solar.fromYmd(targetYear, 1, 1).getLunar();
  let jie = cursorLunar.getNextJie(false);
  let guard = 0;
  while (jie.getName() !== "\u7ACB\u6625") {
    cursorLunar = lunarAfterMinutes(jie.getSolar(), 1);
    jie = cursorLunar.getNextJie(false);
    guard += 1;
    if (guard > 4) throw new Error("failed to locate \u7ACB\u6625 jie for liuYue");
  }
  const liuNianGanZhi = lunarAfterMinutes(jie.getSolar(), 2).getYearInGanZhiExact();
  const age = targetYear - birthSolarYear + 1;
  const items = [];
  let curJie = jie;
  for (let i = 0; i < 12; i += 1) {
    const nextLunar = lunarAfterMinutes(curJie.getSolar(), 1);
    const nextJie = nextLunar.getNextJie(false);
    const startSolar = curJie.getSolar();
    const sample = lunarAfterMinutes(startSolar, 2);
    const ganZhi = sample.getMonthInGanZhiExact();
    const monthGan = ganZhi.slice(0, 1);
    const branch = ganZhi.slice(1, 2);
    items.push({
      jie: curJie.getName(),
      branch,
      ganZhi,
      wuXing: `${LIU_YUE_GAN_WUXING[monthGan]}${LIU_YUE_ZHI_WUXING[branch]}`,
      shiShen: String(LunarUtil.SHI_SHEN[`${dayGan}${monthGan}`] ?? ""),
      startSolar: fmtSolarMinute(startSolar),
      endSolar: fmtSolarMinute(nextJie.getSolar()),
      age
    });
    curJie = nextJie;
  }
  return { year: targetYear, ganZhi: liuNianGanZhi, items };
}
function buildBazi(input) {
  const calendar = input.calendar ?? "solar";
  const hour = input.hour;
  const minute = input.minute ?? 0;
  validateHourMinute(hour, minute);
  const timeKnown = hour !== void 0;
  const h = hour ?? 12;
  let lunar;
  let solar;
  let baseSolar;
  let adjustment;
  try {
    let baseYear = input.year;
    let baseMonth = input.month;
    let baseDay = input.day;
    if (calendar === "lunar") {
      const solarProbe = Lunar.fromYmdHms(input.year, input.month, input.day, h, minute, 0).getSolar();
      baseYear = solarProbe.getYear();
      baseMonth = solarProbe.getMonth();
      baseDay = solarProbe.getDay();
    } else {
      createSolar(input.year, input.month, input.day, "birth date");
    }
    baseSolar = { year: baseYear, month: baseMonth, day: baseDay };
    adjustment = adjustToStandardTime({
      year: baseYear,
      month: baseMonth,
      day: baseDay,
      hour: h,
      minute,
      ...input.longitude === void 0 ? {} : { longitude: input.longitude },
      ...input.dst === void 0 ? {} : { dst: input.dst },
      ...input.equationOfTime === void 0 ? {} : { equationOfTime: input.equationOfTime }
    });
    solar = Solar.fromYmdHms(adjustment.year, adjustment.month, adjustment.day, adjustment.hour, adjustment.minute, 0);
    lunar = solar.getLunar();
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`invalid birth ${calendar === "lunar" ? "lunar" : "gregorian"} date ${input.year}-${input.month}-${input.day}: ${detail}`);
  }
  const eightChar = lunar.getEightChar();
  const sect = input.sect ?? eightChar.getSect();
  eightChar.setSect(sect);
  const pillars = {
    year: eightChar.getYear(),
    month: eightChar.getMonth(),
    day: eightChar.getDay(),
    time: eightChar.getTime()
  };
  const wuXing = {
    year: eightChar.getYearWuXing(),
    month: eightChar.getMonthWuXing(),
    day: eightChar.getDayWuXing(),
    time: eightChar.getTimeWuXing()
  };
  const shiShenZhi = {
    year: [...eightChar.getYearShiShenZhi()],
    month: [...eightChar.getMonthShiShenZhi()],
    day: [...eightChar.getDayShiShenZhi()],
    time: [...eightChar.getTimeShiShenZhi()]
  };
  const hideGan = {
    year: [...eightChar.getYearHideGan()],
    month: [...eightChar.getMonthHideGan()],
    day: [...eightChar.getDayHideGan()],
    time: [...eightChar.getTimeHideGan()]
  };
  const notes = [];
  if (adjustment !== void 0 && adjustment.deltaMinutes !== 0) {
    notes.push(...adjustment.notes);
    if (baseSolar !== void 0 && (adjustment.year !== baseSolar.year || adjustment.month !== baseSolar.month || adjustment.day !== baseSolar.day)) {
      const pad = (value) => String(value).padStart(2, "0");
      notes.push(
        `\u6821\u6B63\u540E\u65E5\u671F\u53D8\u4E3A ${adjustment.year}-${pad(adjustment.month)}-${pad(adjustment.day)}\uFF0C\u65E5\u67F1\u4E0E\u519C\u5386\u65E5\u671F\u5747\u4EE5\u6821\u6B63\u540E\u4E3A\u51C6`
      );
    }
  }
  if (!timeKnown) {
    notes.push("Birth hour not provided: the hour pillar was computed with a \u5348\u65F6 (12:00) placeholder and is NOT reliable. Ask the user for the birth time and call again.");
  }
  if (hour === 23) {
    notes.push("Hour 23:00 is \u665A\u5B50\u65F6 (spans midnight). sect=1 treats the day pillar as the NEXT day, sect=2 keeps the current day; confirm the convention with the user when in doubt.");
  }
  if (calendar === "lunar" && input.month < 0) {
    notes.push(`Lunar leap month input: month ${input.month} was treated as \u95F0${-input.month}\u6708.`);
  }
  const result = {
    calendar,
    solarText: solar.toYmdHms().slice(0, 16),
    lunarText: lunarTextOf(lunar),
    pillars,
    wuXing,
    wuXingCounts: wuXingCountsOf([wuXing.year, wuXing.month, wuXing.day, wuXing.time]),
    naYin: {
      year: eightChar.getYearNaYin(),
      month: eightChar.getMonthNaYin(),
      day: eightChar.getDayNaYin(),
      time: eightChar.getTimeNaYin()
    },
    xunKong: {
      year: eightChar.getYearXunKong(),
      month: eightChar.getMonthXunKong(),
      day: eightChar.getDayXunKong(),
      time: eightChar.getTimeXunKong()
    },
    shiShenGan: {
      year: eightChar.getYearShiShenGan(),
      month: eightChar.getMonthShiShenGan(),
      time: eightChar.getTimeShiShenGan()
    },
    shiShenZhi,
    hideGan,
    shengXiao: lunar.getYearShengXiao(),
    taiYuan: eightChar.getTaiYuan(),
    mingGong: eightChar.getMingGong(),
    shenGong: eightChar.getShenGong(),
    timeKnown,
    sect,
    disclaimer: DISCLAIMER
  };
  if (input.gender !== void 0) {
    const genderIndex = input.gender === "male" ? 1 : 0;
    const yun = eightChar.getYun(genderIndex, sect);
    const dayun = yun.getDaYun(9).map((item) => ({
      ganZhi: item.getGanZhi(),
      startAge: item.getStartAge(),
      endAge: item.getEndAge(),
      startYear: item.getStartYear(),
      endYear: item.getEndYear()
    }));
    result.yun = {
      startSolar: String(yun.getStartSolar().toYmd()),
      startYearOffset: yun.getStartYear(),
      startMonthOffset: yun.getStartMonth(),
      startDayOffset: yun.getStartDay(),
      forward: yun.isForward(),
      dayun
    };
    notes.push(input.gender === "male" ? "DaYun direction: \u9633\u7537\u987A\u6392 / \u9634\u7537\u9006\u6392; pass the other `gender` to compare." : "DaYun direction: \u9634\u5973\u987A\u6392 / \u9633\u5973\u9006\u6392; pass the other `gender` to compare.");
    if (input.liuNian === true) {
      const count = input.liuNianCount ?? 10;
      if (!Number.isInteger(count) || count < 1 || count > 10) {
        throw new Error(`liuNianCount must be an integer 1-10, got ${String(count)}`);
      }
      const from = input.liuNianFrom ?? (/* @__PURE__ */ new Date()).getFullYear();
      if (!Number.isInteger(from)) throw new Error(`liuNianFrom must be a year number, got ${String(from)}`);
      const items = collectLiuNian(yun, from, count);
      if (items.length > 0) {
        result.liuNian = items;
      } else {
        notes.push(`\u6D41\u5E74\uFF1A${from} \u5E74\u4E0D\u5728\u8D77\u8FD0\u540E\u7684\u5927\u8FD0\u8986\u76D6\u8303\u56F4\u5185\uFF0C\u672A\u8FD4\u56DE\u6D41\u5E74\u6570\u636E\uFF08\u53EF\u6362\u4E00\u4E2A\u8F83\u8FD1\u5E74\u4EFD\uFF09\u3002`);
      }
    }
  } else if (input.liuNian === true) {
    notes.push("\u6D41\u5E74\u9700\u8981\u6027\u522B\uFF08gender\uFF09\u624D\u80FD\u6392\u5927\u8FD0\uFF1B\u672A\u63D0\u4F9B gender\uFF0C\u672C\u6B21\u4E0D\u8F93\u51FA\u6D41\u5E74\u3002");
  }
  if (input.liuYue === true) {
    const targetYear = input.liuYueYear ?? (/* @__PURE__ */ new Date()).getFullYear();
    const dayGan = pillars.day.slice(0, 1);
    const birthSolarYear = solar.getYear();
    result.liuYue = collectLiuYue(targetYear, dayGan, birthSolarYear);
    notes.push(`\u6D41\u6708\uFF08${targetYear} \u6D41\u5E74 ${result.liuYue.ganZhi}\uFF09\u6309\u5341\u4E8C\u300C\u8282\u300D\u4EA4\u8282\u65F6\u523B\u6362\u6708\uFF08\u975E\u519C\u5386\u521D\u4E00\uFF09\uFF0C\u533A\u95F4\u4E3A\u7ACB\u6625\u8D77\u81F3\u6B21\u5E74\u7ACB\u6625\u524D\uFF1B\u6708\u5E72\u5341\u795E\u76F8\u5BF9\u65E5\u4E3B ${dayGan} \u8BA1\u7B97\uFF0C\u53EA\u7ED9\u5BA2\u89C2\u5E72\u652F\u5E8F\u5217\uFF0C\u4E0D\u542B\u5409\u51F6\u5224\u65AD\u3002`);
  }
  if (input.boneWeight === true) {
    result.boneWeight = buildBoneWeight(
      pillars.year,
      Math.abs(lunar.getMonth()),
      lunar.getDay(),
      input.hour
    );
  }
  if (input.partner !== void 0) {
    const partnerChart = buildBazi({
      year: input.partner.year,
      month: input.partner.month,
      day: input.partner.day,
      hour: input.partner.hour,
      minute: input.partner.minute,
      calendar: input.partner.calendar
    });
    result.compatibility = compareCompatibility(
      { year: pillars.year, day: pillars.day, wuXingCounts: result.wuXingCounts },
      {
        year: partnerChart.pillars.year,
        day: partnerChart.pillars.day,
        wuXingCounts: partnerChart.wuXingCounts
      }
    );
  }
  if (input.ziwei === true) {
    const rawMonth = lunar.getMonth();
    const ziweiTargetYear = input.ziweiYear ?? (/* @__PURE__ */ new Date()).getFullYear();
    const ziweiBirthYear = lunar.getYear();
    const liuNianGanZhi = Solar.fromYmd(ziweiTargetYear, 7, 1).getLunar().getYearInGanZhi();
    result.ziwei = buildZiwei({
      // 紫微以正月初一换年，与八字的立春换年不同，不能复用 pillars.year
      yearGanZhi: lunar.getYearInGanZhi(),
      lunarMonth: Math.abs(rawMonth),
      lunarDay: lunar.getDay(),
      hourOrdinal: hourBranchOrdinal(h),
      isLeapMonth: rawMonth < 0,
      ...input.ziweiLeapMonth === void 0 ? {} : { leapMonthRule: input.ziweiLeapMonth },
      // 0.40.0：性别用于十二神顺逆、大限顺逆与小限方向；未提供时这些层不输出
      ...input.gender === void 0 ? {} : { gender: input.gender },
      liuNian: { year: ziweiTargetYear, ganZhi: liuNianGanZhi, age: ziweiTargetYear - ziweiBirthYear + 1 }
    });
  }
  if (notes.length > 0) result.notes = notes;
  return result;
}
var ZODIAC_LIST = ZODIAC_ORDER.map((entry) => entry.slice(1));
function zodiacLabel(zodiac) {
  const found = ZODIAC_ORDER.find((entry) => entry.slice(1) === zodiac);
  return found ?? zodiac;
}

// src/xiao-liu-ren.ts
var DEITIES = [
  {
    name: "\u5927\u5B89",
    wuXing: "\u6728",
    direction: "\u4E1C\u65B9",
    color: "\u9752",
    summary: "\u8EAB\u4E0D\u52A8\uFF0C\u4E3B\u5E73\u5B89",
    verse: "\u5927\u5B89\u4E8B\u4E8B\u660C\uFF0C\u6C42\u8D22\u5728\u5764\u65B9\uFF0C\u5931\u7269\u53BB\u4E0D\u8FDC\uFF0C\u5B85\u820D\u4FDD\u5B89\u5EB7\uFF0C\u884C\u4EBA\u8EAB\u672A\u52A8\uFF0C\u75C5\u8005\u4E3B\u65E0\u59A8\uFF0C\u5C06\u519B\u56DE\u7530\u91CE\uFF0C\u4ED4\u7EC6\u66F4\u63A8\u8BE6\u3002"
  },
  {
    name: "\u7559\u8FDE",
    wuXing: "\u6C34",
    direction: "\u5317\u65B9",
    color: "\u9ED1",
    summary: "\u5352\u672A\u5F52\uFF0C\u4E3B\u8FDF\u6EDE",
    verse: "\u7559\u8FDE\u4E8B\u96BE\u6210\uFF0C\u6C42\u8C0B\u65E5\u672A\u660E\uFF0C\u5B98\u4E8B\u51E1\u5B9C\u7F13\uFF0C\u53BB\u8005\u672A\u56DE\u7A0B\uFF0C\u5931\u7269\u5357\u65B9\u89C1\uFF0C\u6025\u8BA8\u65B9\u79F0\u5FC3\uFF0C\u66F4\u987B\u9632\u53E3\u820C\uFF0C\u4EBA\u53E3\u4E14\u5E73\u5E73\u3002"
  },
  {
    name: "\u901F\u559C",
    wuXing: "\u706B",
    direction: "\u5357\u65B9",
    color: "\u8D64",
    summary: "\u4EBA\u4FBF\u81F3\uFF0C\u4E3B\u559C\u5E86",
    verse: "\u901F\u559C\u559C\u6765\u4E34\uFF0C\u6C42\u8D22\u5411\u5357\u884C\uFF0C\u5931\u7269\u7533\u672A\u5348\uFF0C\u9022\u4EBA\u8DEF\u4E0A\u5BFB\uFF0C\u5B98\u4E8B\u6709\u798F\u5FB7\uFF0C\u75C5\u8005\u65E0\u7978\u4FB5\uFF0C\u7530\u5B85\u516D\u755C\u5409\uFF0C\u884C\u4EBA\u6709\u4FE1\u97F3\u3002"
  },
  {
    name: "\u8D64\u53E3",
    wuXing: "\u91D1",
    direction: "\u897F\u65B9",
    color: "\u767D",
    summary: "\u5B98\u4E8B\u51F6\uFF0C\u4E3B\u53E3\u820C",
    verse: "\u8D64\u53E3\u4E3B\u53E3\u820C\uFF0C\u5B98\u975E\u5207\u8981\u9632\uFF0C\u5931\u7269\u6025\u53BB\u5BFB\uFF0C\u884C\u4EBA\u6709\u60CA\u614C\uFF0C\u9E21\u72AC\u591A\u4F5C\u602A\uFF0C\u75C5\u8005\u51FA\u897F\u65B9\uFF0C\u66F4\u987B\u9632\u5480\u5492\uFF0C\u6050\u6015\u67D3\u761F\u6B83\u3002"
  },
  {
    name: "\u5C0F\u5409",
    wuXing: "\u6728",
    direction: "\u4E1C\u65B9",
    color: "\u9752",
    summary: "\u4EBA\u6765\u559C\uFF0C\u4E3B\u548C\u5408",
    verse: "\u5C0F\u5409\u6700\u5409\u660C\uFF0C\u8DEF\u4E0A\u597D\u5546\u91CF\uFF0C\u9634\u4EBA\u6765\u62A5\u559C\uFF0C\u5931\u7269\u5728\u5764\u65B9\uFF0C\u884C\u4EBA\u7ACB\u4FBF\u81F3\uFF0C\u4EA4\u6613\u751A\u662F\u5F3A\uFF0C\u51E1\u4E8B\u7686\u548C\u5408\uFF0C\u75C5\u8005\u7948\u4E0A\u82CD\u3002"
  },
  {
    name: "\u7A7A\u4EA1",
    wuXing: "\u571F",
    direction: "\u4E2D\u592E",
    color: "\u9EC4",
    summary: "\u97F3\u4FE1\u7A00\uFF0C\u4E3B\u843D\u7A7A",
    verse: "\u7A7A\u4EA1\u4E8B\u4E0D\u7965\uFF0C\u9634\u4EBA\u591A\u4E56\u5F20\uFF0C\u6C42\u8D22\u65E0\u5229\u76CA\uFF0C\u884C\u4EBA\u6709\u707E\u6B83\uFF0C\u5931\u7269\u5BFB\u4E0D\u89C1\uFF0C\u5B98\u4E8B\u6709\u5211\u4F24\uFF0C\u75C5\u4EBA\u9022\u6697\u9B3C\uFF0C\u6790\u89E3\u53EF\u5B89\u5EB7\u3002"
  }
];
var HOUR_BRANCHES = ["\u5B50", "\u4E11", "\u5BC5", "\u536F", "\u8FB0", "\u5DF3", "\u5348", "\u672A", "\u7533", "\u9149", "\u620C", "\u4EA5"];
var XLR_DEITY_NAMES = DEITIES.map((deity) => deity.name);
var XLR_DISCLAIMER = "\u5C0F\u516D\u58EC\u4E3A\u6C11\u95F4\u5360\u65F6\u4E4B\u6CD5\uFF0C\u4E0D\u540C\u6284\u672C\u8D77\u6CD5\u4E0E\u65AD\u8BED\u5B58\u5728\u5DEE\u5F02\uFF0C\u6B64\u5904\u6309\u901A\u884C\u672C\u63A8\u7B97\uFF1B\u7ED3\u679C\u4EC5\u4F9B\u5A31\u4E50\u53C2\u8003\uFF0C\u4E0D\u6784\u6210\u4EFB\u4F55\u51B3\u7B56\u4F9D\u636E\u3002";
function hourBranchOrdinal2(hour) {
  return Math.floor((hour + 1) % 24 / 2) + 1;
}
function buildXiaoLiuRen(date, hour, options) {
  const { solar, clock } = castSolar(date, hour, options);
  const lunar = solar.getLunar();
  const lunarMonth = Math.abs(lunar.getMonth());
  const lunarDay = lunar.getDay();
  const h = clock.hour;
  const monthIdx = (lunarMonth - 1) % 6;
  const dayIdx = (monthIdx + lunarDay - 1) % 6;
  const branchOrdinal = hourBranchOrdinal2(h);
  const hourIdx = (dayIdx + branchOrdinal - 1) % 6;
  const monthInChinese = `${lunar.getMonthInChinese()}\u6708`;
  const dayInChinese = lunar.getDayInChinese();
  const branch = HOUR_BRANCHES[branchOrdinal - 1];
  return {
    solarText: solar.toYmd(),
    lunarText: `${monthInChinese}${dayInChinese}`,
    lunarMonth,
    lunarDay,
    shiChen: `${branch}\u65F6`,
    hour: h,
    steps: [
      {
        label: "\u8D77\u6708",
        detail: `\u6B63\u6708\u4ECE\u5927\u5B89\u8D77\uFF0C\u987A\u6570\u81F3${monthInChinese}`,
        from: "\u5927\u5B89",
        to: DEITIES[monthIdx].name,
        position: monthIdx + 1
      },
      {
        label: "\u8D77\u65E5",
        detail: `\u4ECE${DEITIES[monthIdx].name}\u8D77\u521D\u4E00\uFF0C\u987A\u6570\u81F3${dayInChinese}`,
        from: DEITIES[monthIdx].name,
        to: DEITIES[dayIdx].name,
        position: dayIdx + 1
      },
      {
        label: "\u8D77\u65F6",
        detail: `\u4ECE${DEITIES[dayIdx].name}\u8D77\u5B50\u65F6\uFF0C\u987A\u6570\u81F3${branch}\u65F6`,
        from: DEITIES[dayIdx].name,
        to: DEITIES[hourIdx].name,
        position: hourIdx + 1
      }
    ],
    result: DEITIES[hourIdx],
    ...clock.adjustment === void 0 ? {} : { solarTime: clock.adjustment },
    disclaimer: XLR_DISCLAIMER
  };
}

// src/gua.ts
var TRIGRAMS = [
  { num: 1, name: "\u4E7E", symbol: "\u2630", nature: "\u5929", wuXing: "\u91D1", lines: [1, 1, 1] },
  { num: 2, name: "\u5151", symbol: "\u2631", nature: "\u6CFD", wuXing: "\u91D1", lines: [1, 1, 0] },
  { num: 3, name: "\u79BB", symbol: "\u2632", nature: "\u706B", wuXing: "\u706B", lines: [1, 0, 1] },
  { num: 4, name: "\u9707", symbol: "\u2633", nature: "\u96F7", wuXing: "\u6728", lines: [1, 0, 0] },
  { num: 5, name: "\u5DFD", symbol: "\u2634", nature: "\u98CE", wuXing: "\u6728", lines: [0, 1, 1] },
  { num: 6, name: "\u574E", symbol: "\u2635", nature: "\u6C34", wuXing: "\u6C34", lines: [0, 1, 0] },
  { num: 7, name: "\u826E", symbol: "\u2636", nature: "\u5C71", wuXing: "\u571F", lines: [0, 0, 1] },
  { num: 8, name: "\u5764", symbol: "\u2637", nature: "\u5730", wuXing: "\u571F", lines: [0, 0, 0] }
];
function trigramByNum(num) {
  const found = TRIGRAMS.find((item) => item.num === num);
  if (found === void 0) throw new Error(`trigram number must be 1-8, got ${String(num)}`);
  return found;
}
function trigramByLines(lines) {
  const found = TRIGRAMS.find((item) => item.lines.every((value, index) => value === lines[index]));
  if (found === void 0) throw new Error(`no trigram matches lines ${lines.join("")}`);
  return found;
}
var HEXAGRAM_NAMES = {
  \u4E7E\u4E7E: "\u4E7E\u4E3A\u5929",
  \u4E7E\u5151: "\u5929\u6CFD\u5C65",
  \u4E7E\u79BB: "\u5929\u706B\u540C\u4EBA",
  \u4E7E\u9707: "\u5929\u96F7\u65E0\u5984",
  \u4E7E\u5DFD: "\u5929\u98CE\u59E4",
  \u4E7E\u574E: "\u5929\u6C34\u8BBC",
  \u4E7E\u826E: "\u5929\u5C71\u9041",
  \u4E7E\u5764: "\u5929\u5730\u5426",
  \u5151\u4E7E: "\u6CFD\u5929\u592C",
  \u5151\u5151: "\u5151\u4E3A\u6CFD",
  \u5151\u79BB: "\u6CFD\u706B\u9769",
  \u5151\u9707: "\u6CFD\u96F7\u968F",
  \u5151\u5DFD: "\u6CFD\u98CE\u5927\u8FC7",
  \u5151\u574E: "\u6CFD\u6C34\u56F0",
  \u5151\u826E: "\u6CFD\u5C71\u54B8",
  \u5151\u5764: "\u6CFD\u5730\u8403",
  \u79BB\u4E7E: "\u706B\u5929\u5927\u6709",
  \u79BB\u5151: "\u706B\u6CFD\u777D",
  \u79BB\u79BB: "\u79BB\u4E3A\u706B",
  \u79BB\u9707: "\u706B\u96F7\u566C\u55D1",
  \u79BB\u5DFD: "\u706B\u98CE\u9F0E",
  \u79BB\u574E: "\u706B\u6C34\u672A\u6D4E",
  \u79BB\u826E: "\u706B\u5C71\u65C5",
  \u79BB\u5764: "\u706B\u5730\u664B",
  \u9707\u4E7E: "\u96F7\u5929\u5927\u58EE",
  \u9707\u5151: "\u96F7\u6CFD\u5F52\u59B9",
  \u9707\u79BB: "\u96F7\u706B\u4E30",
  \u9707\u9707: "\u9707\u4E3A\u96F7",
  \u9707\u5DFD: "\u96F7\u98CE\u6052",
  \u9707\u574E: "\u96F7\u6C34\u89E3",
  \u9707\u826E: "\u96F7\u5C71\u5C0F\u8FC7",
  \u9707\u5764: "\u96F7\u5730\u8C6B",
  \u5DFD\u4E7E: "\u98CE\u5929\u5C0F\u755C",
  \u5DFD\u5151: "\u98CE\u6CFD\u4E2D\u5B5A",
  \u5DFD\u79BB: "\u98CE\u706B\u5BB6\u4EBA",
  \u5DFD\u9707: "\u98CE\u96F7\u76CA",
  \u5DFD\u5DFD: "\u5DFD\u4E3A\u98CE",
  \u5DFD\u574E: "\u98CE\u6C34\u6DA3",
  \u5DFD\u826E: "\u98CE\u5C71\u6E10",
  \u5DFD\u5764: "\u98CE\u5730\u89C2",
  \u574E\u4E7E: "\u6C34\u5929\u9700",
  \u574E\u5151: "\u6C34\u6CFD\u8282",
  \u574E\u79BB: "\u6C34\u706B\u65E2\u6D4E",
  \u574E\u9707: "\u6C34\u96F7\u5C6F",
  \u574E\u5DFD: "\u6C34\u98CE\u4E95",
  \u574E\u574E: "\u574E\u4E3A\u6C34",
  \u574E\u826E: "\u6C34\u5C71\u8E47",
  \u574E\u5764: "\u6C34\u5730\u6BD4",
  \u826E\u4E7E: "\u5C71\u5929\u5927\u755C",
  \u826E\u5151: "\u5C71\u6CFD\u635F",
  \u826E\u79BB: "\u5C71\u706B\u8D32",
  \u826E\u9707: "\u5C71\u96F7\u9890",
  \u826E\u5DFD: "\u5C71\u98CE\u86CA",
  \u826E\u574E: "\u5C71\u6C34\u8499",
  \u826E\u826E: "\u826E\u4E3A\u5C71",
  \u826E\u5764: "\u5C71\u5730\u5265",
  \u5764\u4E7E: "\u5730\u5929\u6CF0",
  \u5764\u5151: "\u5730\u6CFD\u4E34",
  \u5764\u79BB: "\u5730\u706B\u660E\u5937",
  \u5764\u9707: "\u5730\u96F7\u590D",
  \u5764\u5DFD: "\u5730\u98CE\u5347",
  \u5764\u574E: "\u5730\u6C34\u5E08",
  \u5764\u826E: "\u5730\u5C71\u8C26",
  \u5764\u5764: "\u5764\u4E3A\u5730"
};
function makeHexagram(upper, lower, lines) {
  const name2 = HEXAGRAM_NAMES[`${upper.name}${lower.name}`];
  if (name2 === void 0) throw new Error(`unknown hexagram ${upper.name}${lower.name}`);
  return {
    upper,
    lower,
    lines: lines ?? [...lower.lines, ...upper.lines],
    name: name2,
    symbol: HEXAGRAM_SYMBOLS[`${upper.name}${lower.name}`] ?? ""
  };
}
var HEXAGRAM_SYMBOLS = {
  \u4E7E\u4E7E: "\u4DC0",
  \u4E7E\u5151: "\u4DC9",
  \u4E7E\u79BB: "\u4DCC",
  \u4E7E\u9707: "\u4DD8",
  \u4E7E\u5DFD: "\u4DEB",
  \u4E7E\u574E: "\u4DC5",
  \u4E7E\u826E: "\u4DE0",
  \u4E7E\u5764: "\u4DCB",
  \u5151\u4E7E: "\u4DEA",
  \u5151\u5151: "\u4DF9",
  \u5151\u79BB: "\u4DF0",
  \u5151\u9707: "\u4DD0",
  \u5151\u5DFD: "\u4DDB",
  \u5151\u574E: "\u4DEE",
  \u5151\u826E: "\u4DDE",
  \u5151\u5764: "\u4DEC",
  \u79BB\u4E7E: "\u4DCD",
  \u79BB\u5151: "\u4DE5",
  \u79BB\u79BB: "\u4DDD",
  \u79BB\u9707: "\u4DD4",
  \u79BB\u5DFD: "\u4DF1",
  \u79BB\u574E: "\u4DFF",
  \u79BB\u826E: "\u4DF7",
  \u79BB\u5764: "\u4DE2",
  \u9707\u4E7E: "\u4DE1",
  \u9707\u5151: "\u4DF5",
  \u9707\u79BB: "\u4DF6",
  \u9707\u9707: "\u4DF2",
  \u9707\u5DFD: "\u4DDF",
  \u9707\u574E: "\u4DE7",
  \u9707\u826E: "\u4DFD",
  \u9707\u5764: "\u4DCF",
  \u5DFD\u4E7E: "\u4DC8",
  \u5DFD\u5151: "\u4DFC",
  \u5DFD\u79BB: "\u4DE4",
  \u5DFD\u9707: "\u4DE9",
  \u5DFD\u5DFD: "\u4DF8",
  \u5DFD\u574E: "\u4DFA",
  \u5DFD\u826E: "\u4DF4",
  \u5DFD\u5764: "\u4DD3",
  \u574E\u4E7E: "\u4DC4",
  \u574E\u5151: "\u4DFB",
  \u574E\u79BB: "\u4DFE",
  \u574E\u9707: "\u4DC2",
  \u574E\u5DFD: "\u4DEF",
  \u574E\u574E: "\u4DDC",
  \u574E\u826E: "\u4DE6",
  \u574E\u5764: "\u4DC7",
  \u826E\u4E7E: "\u4DD9",
  \u826E\u5151: "\u4DE8",
  \u826E\u79BB: "\u4DD5",
  \u826E\u9707: "\u4DDA",
  \u826E\u5DFD: "\u4DD1",
  \u826E\u574E: "\u4DC3",
  \u826E\u826E: "\u4DF3",
  \u826E\u5764: "\u4DD6",
  \u5764\u4E7E: "\u4DCA",
  \u5764\u5151: "\u4DD2",
  \u5764\u79BB: "\u4DE3",
  \u5764\u9707: "\u4DD7",
  \u5764\u5DFD: "\u4DED",
  \u5764\u574E: "\u4DC6",
  \u5764\u826E: "\u4DCE",
  \u5764\u5764: "\u4DC1"
};
function mutualHexagram(hexagram) {
  const lower = trigramByLines([hexagram.lines[1], hexagram.lines[2], hexagram.lines[3]]);
  const upper = trigramByLines([hexagram.lines[2], hexagram.lines[3], hexagram.lines[4]]);
  return makeHexagram(upper, lower);
}
function changedHexagram(hexagram, movingLine) {
  if (!Number.isInteger(movingLine) || movingLine < 1 || movingLine > 6) {
    throw new Error(`movingLine must be 1-6, got ${String(movingLine)}`);
  }
  const lines = [...hexagram.lines];
  lines[movingLine - 1] = lines[movingLine - 1] === 1 ? 0 : 1;
  const lower = trigramByLines(lines.slice(0, 3));
  const upper = trigramByLines(lines.slice(3, 6));
  return makeHexagram(upper, lower, lines);
}
function applyMovingLines(hexagram, movingLines) {
  if (movingLines.length === 0) return hexagram;
  const lines = [...hexagram.lines];
  for (const movingLine of movingLines) {
    if (!Number.isInteger(movingLine) || movingLine < 1 || movingLine > 6) {
      throw new Error(`movingLine must be 1-6, got ${String(movingLine)}`);
    }
    lines[movingLine - 1] = lines[movingLine - 1] === 1 ? 0 : 1;
  }
  return makeHexagram(trigramByLines(lines.slice(3, 6)), trigramByLines(lines.slice(0, 3)), lines);
}
var SHENG = {
  \u6728: "\u706B",
  \u706B: "\u571F",
  \u571F: "\u91D1",
  \u91D1: "\u6C34",
  \u6C34: "\u6728"
};
var KE = {
  \u6728: "\u571F",
  \u571F: "\u6C34",
  \u6C34: "\u706B",
  \u706B: "\u91D1",
  \u91D1: "\u6728"
};
function wuXingRelation(a, b) {
  if (a === b) return `${a}\u540C${b}`;
  if (SHENG[a] === b) return `${a}\u751F${b}`;
  if (KE[a] === b) return `${a}\u514B${b}`;
  if (SHENG[b] === a) return `${b}\u751F${a}`;
  if (KE[b] === a) return `${b}\u514B${a}`;
  return `${a}\u4E0E${b}\u65E0\u751F\u514B`;
}
function toBrief(hexagram) {
  return {
    name: hexagram.name,
    symbol: hexagram.symbol,
    upper: hexagram.upper.name,
    lower: hexagram.lower.name,
    lines: hexagram.lines.join("")
  };
}
function drawLines(lines, movingLines) {
  const moving = movingLines === void 0 ? [] : Array.isArray(movingLines) ? movingLines : [movingLines];
  const rows = [];
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    const isMoving = moving.includes(index + 1);
    const bar = lines[index] === 1 ? "\u2585\u2585\u2585\u2585\u2585" : "\u2585\u2585\u3000\u2585\u2585";
    rows.push(`${String(index + 1).padStart(2)} ${bar}${isMoving ? "  \u25CB \u52A8" : ""}`);
  }
  return rows;
}

// src/meihua.ts
var MEIHUA_NOTE = '\u6885\u82B1\u6613\u6570\u65F6\u95F4\u8D77\u5366\uFF0C\u6309\u901A\u884C\u672C"\u5E74\u6708\u65E5\u65F6\u56DB\u9879\u6C42\u548C"\u53D6\u5366\uFF1B\u65AD\u5366\uFF08\u4F53\u7528\u65FA\u8870\u3001\u5916\u5E94\uFF09\u56E0\u4EBA\u800C\u5F02\uFF0C\u672C\u5DE5\u5177\u53EA\u7ED9\u5366\u8C61\u7ED3\u6784\u4E0E\u4E94\u884C\u5173\u7CFB\uFF0C\u4E0D\u7ED9\u5409\u51F6\u7ED3\u8BBA\u3002';
var MEIHUA_NUMBER_NOTE = "\u6885\u82B1\u6613\u6570\u62A5\u6570\u8D77\u5366\uFF08\u5148\u5929\u6570\u8D77\u5366\uFF09\uFF1A\u4E24\u6570\u5404\u9664 8 \u53D6\u4F59\u5B9A\u4E0A\u4E0B\u5366\uFF08\u4F59 0 \u4F5C 8\uFF09\uFF0C\u4E24\u6570\u4E4B\u548C\u9664 6 \u53D6\u52A8\u723B\uFF08\u4F59 0 \u4F5C 6\uFF09\uFF1B\u65AD\u5366\u56E0\u4EBA\u800C\u5F02\uFF0C\u672C\u5DE5\u5177\u53EA\u7ED9\u5366\u8C61\u7ED3\u6784\u4E0E\u4E94\u884C\u5173\u7CFB\uFF0C\u4E0D\u7ED9\u5409\u51F6\u7ED3\u8BBA\u3002";
var MEIHUA_NUMBER_MAX = 9999;
function validateCastNumbers(input) {
  if (!Number.isInteger(input.upper) || !Number.isInteger(input.lower)) {
    throw new Error("\u62A5\u6570\u8D77\u5366\u9700\u8981\u4E24\u4E2A\u6574\u6570");
  }
  for (const [label, value] of [["\u7B2C\u4E00\u6570", input.upper], ["\u7B2C\u4E8C\u6570", input.lower]]) {
    if (value < 1 || value > MEIHUA_NUMBER_MAX) {
      throw new Error(`\u62A5\u6570\u9700\u4E3A 1-${MEIHUA_NUMBER_MAX} \u7684\u6574\u6570\uFF08${label}\u4E3A ${String(value)}\uFF09`);
    }
  }
  if (input.addHour !== void 0 && typeof input.addHour !== "boolean") {
    throw new Error("addHour \u9700\u4E3A\u5E03\u5C14\u503C");
  }
}
function cycleRemainder(value, cycle) {
  const remainder = value % cycle;
  return remainder === 0 ? cycle : remainder;
}
function buildMeihua(date, hour, options, cast) {
  const { solar, clock } = castSolar(date, hour, options);
  const lunar = solar.getLunar();
  const yearZhi = lunar.getYearZhi();
  const yearNum = EARTH_BRANCHES.indexOf(yearZhi) + 1;
  if (yearNum === 0) throw new Error(`unknown year branch: ${yearZhi}`);
  const lunarMonth = Math.abs(lunar.getMonth());
  const lunarDay = lunar.getDay();
  const h = clock.hour;
  const hourNum = hourBranchOrdinal(h);
  let upperSum = yearNum + lunarMonth + lunarDay;
  let totalSum = upperSum + hourNum;
  let upperNum = cycleRemainder(upperSum, 8);
  let lowerNum = cycleRemainder(totalSum, 8);
  let movingLine = cycleRemainder(totalSum, 6);
  let hourAdded = 0;
  if (cast !== void 0) {
    validateCastNumbers(cast);
    hourAdded = cast.addHour === true ? hourNum : 0;
    upperNum = cycleRemainder(cast.upper, 8);
    lowerNum = cycleRemainder(cast.lower, 8);
    movingLine = cycleRemainder(cast.upper + cast.lower + hourAdded, 6);
    upperSum = cast.upper;
    totalSum = cast.upper + cast.lower + hourAdded;
  }
  const upper = trigramByNum(upperNum);
  const lower = trigramByNum(lowerNum);
  const original = makeHexagram(upper, lower);
  const movingInLower = movingLine <= 3;
  const ti = movingInLower ? upper : lower;
  const yong = movingInLower ? lower : upper;
  return {
    mode: cast === void 0 ? "time" : "number",
    solarText: solar.toYmd(),
    lunarText: `${lunar.getMonthInChinese()}\u6708${lunar.getDayInChinese()}`,
    yearBranch: yearZhi,
    lunarMonth,
    lunarDay,
    shiChen: `${EARTH_BRANCHES[hourNum - 1]}\u65F6`,
    hour: h,
    numbers: {
      year: yearNum,
      month: lunarMonth,
      day: lunarDay,
      hour: hourNum,
      upperSum,
      totalSum
    },
    upperNum,
    lowerNum,
    movingLine,
    ...cast !== void 0 ? { castNumbers: { upper: cast.upper, lower: cast.lower, hourAdded } } : {},
    original: toBrief(original),
    mutual: toBrief(mutualHexagram(original)),
    changed: toBrief(changedHexagram(original, movingLine)),
    ti: ti.name,
    yong: yong.name,
    tiWuXing: ti.wuXing,
    yongWuXing: yong.wuXing,
    /** 体为主体，看用对体的生克 */
    relation: wuXingRelation(ti.wuXing, yong.wuXing),
    ...clock.adjustment === void 0 ? {} : { solarTime: clock.adjustment },
    note: cast === void 0 ? MEIHUA_NOTE : MEIHUA_NUMBER_NOTE
  };
}

// src/najia.ts
var TRIGRAM_LINES = {
  \u4E7E: "111",
  \u5151: "110",
  \u79BB: "101",
  \u9707: "100",
  \u5DFD: "011",
  \u574E: "010",
  \u826E: "001",
  \u5764: "000"
};
var TRIGRAM_WUXING = {
  \u4E7E: "\u91D1",
  \u5151: "\u91D1",
  \u79BB: "\u706B",
  \u9707: "\u6728",
  \u5DFD: "\u6728",
  \u574E: "\u6C34",
  \u826E: "\u571F",
  \u5764: "\u571F"
};
var PURE_MARKS = {
  \u4E7E: "111111",
  \u574E: "010010",
  \u826E: "001001",
  \u9707: "100100",
  \u5DFD: "011011",
  \u79BB: "101101",
  \u5764: "000000",
  \u5151: "110110"
};
var PALACE_ORDER = ["\u4E7E", "\u574E", "\u826E", "\u9707", "\u5DFD", "\u79BB", "\u5764", "\u5151"];
var NAJIA = {
  \u4E7E: { inner: ["\u7532\u5B50", "\u7532\u5BC5", "\u7532\u8FB0"], outer: ["\u58EC\u5348", "\u58EC\u7533", "\u58EC\u620C"] },
  \u5764: { inner: ["\u4E59\u672A", "\u4E59\u5DF3", "\u4E59\u536F"], outer: ["\u7678\u4E11", "\u7678\u4EA5", "\u7678\u9149"] },
  \u9707: { inner: ["\u5E9A\u5B50", "\u5E9A\u5BC5", "\u5E9A\u8FB0"], outer: ["\u5E9A\u5348", "\u5E9A\u7533", "\u5E9A\u620C"] },
  \u5DFD: { inner: ["\u8F9B\u4E11", "\u8F9B\u4EA5", "\u8F9B\u9149"], outer: ["\u8F9B\u672A", "\u8F9B\u5DF3", "\u8F9B\u536F"] },
  \u574E: { inner: ["\u620A\u5BC5", "\u620A\u8FB0", "\u620A\u5348"], outer: ["\u620A\u7533", "\u620A\u620C", "\u620A\u5B50"] },
  \u79BB: { inner: ["\u5DF1\u536F", "\u5DF1\u4E11", "\u5DF1\u4EA5"], outer: ["\u5DF1\u9149", "\u5DF1\u672A", "\u5DF1\u5DF3"] },
  \u826E: { inner: ["\u4E19\u8FB0", "\u4E19\u5348", "\u4E19\u7533"], outer: ["\u4E19\u620C", "\u4E19\u5B50", "\u4E19\u5BC5"] },
  \u5151: { inner: ["\u4E01\u5DF3", "\u4E01\u536F", "\u4E01\u4E11"], outer: ["\u4E01\u4EA5", "\u4E01\u9149", "\u4E01\u672A"] }
};
var BRANCH_WUXING = {
  \u5B50: "\u6C34",
  \u4E11: "\u571F",
  \u5BC5: "\u6728",
  \u536F: "\u6728",
  \u8FB0: "\u571F",
  \u5DF3: "\u706B",
  \u5348: "\u706B",
  \u672A: "\u571F",
  \u7533: "\u91D1",
  \u9149: "\u91D1",
  \u620C: "\u571F",
  \u4EA5: "\u6C34"
};
var SIX_GODS = ["\u9752\u9F99", "\u6731\u96C0", "\u52FE\u9648", "\u87A3\u86C7", "\u767D\u864E", "\u7384\u6B66"];
var GOD_START = {
  \u7532: "\u9752\u9F99",
  \u4E59: "\u9752\u9F99",
  \u4E19: "\u6731\u96C0",
  \u4E01: "\u6731\u96C0",
  \u620A: "\u52FE\u9648",
  \u5DF1: "\u87A3\u86C7",
  \u5E9A: "\u767D\u864E",
  \u8F9B: "\u767D\u864E",
  \u58EC: "\u7384\u6B66",
  \u7678: "\u7384\u6B66"
};
var POSITION_NAMES = ["\u672C\u5BAB\u5366", "\u4E00\u4E16\u5366", "\u4E8C\u4E16\u5366", "\u4E09\u4E16\u5366", "\u56DB\u4E16\u5366", "\u4E94\u4E16\u5366", "\u6E38\u9B42\u5366", "\u5F52\u9B42\u5366"];
var LINE_ORDINALS = ["\u521D\u723B", "\u4E8C\u723B", "\u4E09\u723B", "\u56DB\u723B", "\u4E94\u723B", "\u4E0A\u723B"];
function flip(mark, index) {
  const chars = [...mark];
  chars[index] = chars[index] === "1" ? "0" : "1";
  return chars.join("");
}
function trigramOf(lines) {
  const found = Object.entries(TRIGRAM_LINES).find(([, value]) => value === lines);
  if (found === void 0) throw new Error(`unknown trigram: ${lines}`);
  return found[0];
}
function buildPalaceTable() {
  const table = /* @__PURE__ */ new Map();
  for (const palace of PALACE_ORDER) {
    const pure = PURE_MARKS[palace];
    const marks = [pure];
    let current = pure;
    for (let line = 0; line < 5; line += 1) {
      current = flip(current, line);
      marks.push(current);
    }
    current = flip(current, 3);
    marks.push(current);
    current = flip(flip(flip(current, 0), 1), 2);
    marks.push(current);
    marks.forEach((mark, position) => {
      if (table.has(mark)) throw new Error(`duplicate hexagram in palace table: ${mark}`);
      const shi = position === 0 ? 6 : position <= 5 ? position : position === 6 ? 4 : 3;
      const ying = (shi + 2) % 6 + 1;
      table.set(mark, {
        palace,
        palaceWuXing: TRIGRAM_WUXING[palace],
        position,
        positionName: POSITION_NAMES[position],
        shi,
        ying
      });
    });
  }
  return table;
}
var palaceTableCache;
function palaceTable() {
  palaceTableCache ??= buildPalaceTable();
  return palaceTableCache;
}
function palaceOf(mark) {
  const found = palaceTable().get(mark);
  if (found === void 0) throw new Error(`unknown hexagram mark: ${mark}`);
  return found;
}
function liuQinDerivation(palaceWuXing, lineWuXing) {
  if (palaceWuXing === lineWuXing) {
    return { liuQin: "\u5144\u5F1F", rule: `\u4E0E\u5BAB\u4E94\u884C\u300C${palaceWuXing}\u300D\u6BD4\u548C\uFF08\u540C\u6211\u8005\u5144\u5F1F\uFF09` };
  }
  const SHENG4 = { \u6728: "\u706B", \u706B: "\u571F", \u571F: "\u91D1", \u91D1: "\u6C34", \u6C34: "\u6728" };
  const KE4 = { \u6728: "\u571F", \u571F: "\u6C34", \u6C34: "\u706B", \u706B: "\u91D1", \u91D1: "\u6728" };
  if (SHENG4[lineWuXing] === palaceWuXing) {
    return { liuQin: "\u7236\u6BCD", rule: `${lineWuXing}\u751F\u5BAB\u4E94\u884C\u300C${palaceWuXing}\u300D\uFF08\u751F\u6211\u8005\u7236\u6BCD\uFF09` };
  }
  if (SHENG4[palaceWuXing] === lineWuXing) {
    return { liuQin: "\u5B50\u5B59", rule: `\u5BAB\u4E94\u884C\u300C${palaceWuXing}\u300D\u751F${lineWuXing}\uFF08\u6211\u751F\u8005\u5B50\u5B59\uFF09` };
  }
  if (KE4[lineWuXing] === palaceWuXing) {
    return { liuQin: "\u5B98\u9B3C", rule: `${lineWuXing}\u514B\u5BAB\u4E94\u884C\u300C${palaceWuXing}\u300D\uFF08\u514B\u6211\u8005\u5B98\u9B3C\uFF09` };
  }
  if (KE4[palaceWuXing] === lineWuXing) {
    return { liuQin: "\u59BB\u8D22", rule: `\u5BAB\u4E94\u884C\u300C${palaceWuXing}\u300D\u514B${lineWuXing}\uFF08\u6211\u514B\u8005\u59BB\u8D22\uFF09` };
  }
  throw new Error(`cannot derive liuQin: ${palaceWuXing} vs ${lineWuXing}`);
}
function liuQinOf(palaceWuXing, lineWuXing) {
  return liuQinDerivation(palaceWuXing, lineWuXing).liuQin;
}
function zhuangGua(mark) {
  if (!/^[01]{6}$/.test(mark)) throw new Error(`mark must be 6 bits, got ${mark}`);
  const info = palaceOf(mark);
  const lower = trigramOf(mark.slice(0, 3));
  const upper = trigramOf(mark.slice(3, 6));
  const inner = NAJIA[lower].inner;
  const outer = NAJIA[upper].outer;
  const ganZhi = [...inner, ...outer];
  return ganZhi.map((value) => {
    const branch = value.slice(1, 2);
    const wuXing = BRANCH_WUXING[branch];
    if (wuXing === void 0) throw new Error(`unknown branch: ${branch}`);
    return {
      ganZhi: value,
      wuXing,
      liuQin: liuQinOf(info.palaceWuXing, wuXing)
    };
  });
}
function sixGods(dayGan) {
  const start = GOD_START[dayGan];
  if (start === void 0) throw new Error(`unknown day stem: ${dayGan}`);
  const offset = SIX_GODS.indexOf(start);
  return Array.from({ length: 6 }, (_, index) => SIX_GODS[(offset + index) % 6]);
}
function hexNameOf(mark) {
  const toLines = (bits) => bits.split("").map((bit) => bit === "1" ? 1 : 0);
  return makeHexagram(trigramByLines(toLines(mark.slice(3, 6))), trigramByLines(toLines(mark.slice(0, 3)))).name;
}
function palacePath(position) {
  if (position === 0) return "\u516D\u723B\u4E0D\u53D8";
  if (position === 1) return "\u53D8\u521D\u723B";
  if (position <= 5) return `\u81EA\u521D\u723B\u8D77\u9010\u723B\u53D8\u81F3${LINE_ORDINALS[position - 1]}`;
  if (position === 6) return "\u53D8\u521D\u81F3\u4E94\u723B\u540E\u518D\u53D8\u56DB\u723B\uFF08\u6E38\u9B42\uFF09";
  return "\u5728\u6E38\u9B42\u5366\u57FA\u7840\u4E0A\u5185\u4E09\u723B\u53D8\u56DE\uFF08\u5F52\u9B42\uFF09";
}
function zhuangGuaTrace(mark, dayGan) {
  const info = palaceOf(mark);
  const details = zhuangGua(mark);
  const gods = sixGods(dayGan);
  const lower = trigramOf(mark.slice(0, 3));
  const upper = trigramOf(mark.slice(3, 6));
  const pureName = hexNameOf(PURE_MARKS[info.palace]);
  const name2 = hexNameOf(mark);
  const palace = info.position === 0 ? `\u4E0B${lower}\u4E0A${upper} \u2192 ${name2}\u3002\u5C5E${info.palace}\u5BAB\uFF08${info.palaceWuXing}\uFF09\uFF0C\u5373\u672C\u5BAB\u5366\u300C${pureName}\u300D\uFF08\u516D\u723B\u4E0D\u53D8\uFF09\u3002` : `\u4E0B${lower}\u4E0A${upper} \u2192 ${name2}\u3002\u5C5E${info.palace}\u5BAB\uFF08${info.palaceWuXing}\uFF09\uFF1A\u7531\u672C\u5BAB\u5366\u300C${pureName}\u300D${palacePath(info.position)}\u800C\u5F97\uFF0C\u4E3A${info.positionName}\u3002`;
  const shiYing = `${info.positionName}\u5B9A\u4E16\u5E94\uFF1A\u4E16\u5728${LINE_ORDINALS[info.shi - 1]}\u3001\u5E94\u5728${LINE_ORDINALS[info.ying - 1]}\uFF08\u4E16\u5E94\u76F8\u9694\u4E09\u4F4D\uFF09\u3002`;
  const inner = NAJIA[lower].inner;
  const outer = NAJIA[upper].outer;
  const naJia = `\u4E0B\u5366${lower}\uFF08\u5185\u5366\uFF09\u7EB3${inner[0].slice(0, 1)}\uFF1A${inner.join("\u3001")}\uFF1B\u4E0A\u5366${upper}\uFF08\u5916\u5366\uFF09\u7EB3${outer[0].slice(0, 1)}\uFF1A${outer.join("\u3001")}\u3002`;
  const liuQin = `\u4EE5\u5BAB\u4E94\u884C\u300C${info.palaceWuXing}\u300D\u4E3A\u6211\uFF1A` + details.map((detail, index) => {
    const branch = detail.ganZhi.slice(1, 2);
    const { rule } = liuQinDerivation(info.palaceWuXing, detail.wuXing);
    return `${LINE_ORDINALS[index]} ${detail.ganZhi}\uFF08${branch}${detail.wuXing}\uFF09${rule} \u2192 ${detail.liuQin}`;
  }).join("\uFF1B") + "\u3002";
  const sixGod = `${dayGan}\u65E5\u4ECE\u521D\u723B\u8D77${gods[0]}\uFF0C\u81EA\u4E0B\u800C\u4E0A\u987A\u6392\uFF1A${gods.join("\u3001")}\u3002`;
  return [
    { label: "\u516B\u5BAB", detail: palace },
    { label: "\u4E16\u5E94", detail: shiYing },
    { label: "\u7EB3\u7532", detail: naJia },
    { label: "\u516D\u4EB2", detail: liuQin },
    { label: "\u516D\u795E", detail: sixGod }
  ];
}

// src/liuyao.ts
var STEMS2 = ["\u7532", "\u4E59", "\u4E19", "\u4E01", "\u620A", "\u5DF1", "\u5E9A", "\u8F9B", "\u58EC", "\u7678"];
var BRANCHES2 = ["\u5B50", "\u4E11", "\u5BC5", "\u536F", "\u8FB0", "\u5DF3", "\u5348", "\u672A", "\u7533", "\u9149", "\u620C", "\u4EA5"];
var JIAZI = Array.from({ length: 60 }, (_, i) => `${STEMS2[i % 10]}${BRANCHES2[i % 12]}`);
var ZHI_WU_XING = {
  \u5B50: "\u6C34",
  \u4E11: "\u571F",
  \u5BC5: "\u6728",
  \u536F: "\u6728",
  \u8FB0: "\u571F",
  \u5DF3: "\u706B",
  \u5348: "\u706B",
  \u672A: "\u571F",
  \u7533: "\u91D1",
  \u9149: "\u91D1",
  \u620C: "\u571F",
  \u4EA5: "\u6C34"
};
var WU_SHENG = { \u6728: "\u706B", \u706B: "\u571F", \u571F: "\u91D1", \u91D1: "\u6C34", \u6C34: "\u6728" };
var WU_KE = { \u6728: "\u571F", \u571F: "\u6C34", \u6C34: "\u706B", \u706B: "\u91D1", \u91D1: "\u6728" };
function xunKongBranchesOf(dayGanZhi) {
  const j = JIAZI.indexOf(dayGanZhi);
  if (j < 0) throw new Error(`dayGanZhi must be a valid 60-jiazi pair (e.g. "\u7532\u5B50"), got "${dayGanZhi}"`);
  const startZhi = (j - j % 10) % 12;
  return [BRANCHES2[(startZhi + 10) % 12], BRANCHES2[(startZhi + 11) % 12]];
}
function isSixChong(branchA, branchB) {
  const a = BRANCHES2.indexOf(branchA);
  const b = BRANCHES2.indexOf(branchB);
  return a >= 0 && b >= 0 && (a + 6) % 12 === b;
}
function monthSeasonState(lineWuXing, yueBranch) {
  const yueWuXing = ZHI_WU_XING[yueBranch];
  if (lineWuXing === yueWuXing) return "\u65FA";
  if (WU_SHENG[yueWuXing] === lineWuXing) return "\u76F8";
  if (WU_SHENG[lineWuXing] === yueWuXing) return "\u4F11";
  if (WU_KE[lineWuXing] === yueWuXing) return "\u56DA";
  return "\u6B7B";
}
var LINE_NAMES = {
  9: "\u8001\u9633\uFF08\u4E09\u80CC\uFF09",
  8: "\u5C11\u9634\uFF08\u4E8C\u80CC\u4E00\u5B57\uFF09",
  7: "\u5C11\u9633\uFF08\u4E00\u80CC\u4E8C\u5B57\uFF09",
  6: "\u8001\u9634\uFF08\u4E09\u5B57\uFF09"
};
var LIUYAO_NOTE = "\u516D\u723B\u6309\u901A\u884C\u672C\u88C5\u5366\uFF1A\u516B\u5BAB\u3001\u7EB3\u7532\u3001\u516D\u4EB2\u3001\u4E16\u5E94\u3001\u516D\u795E\u4FF1\u5907\uFF1B\u516D\u4EB2\u4EE5\u672C\u5366\u5BAB\u4E3A\u51C6\uFF0C\u53D8\u5366\u4EE5\u5176\u81EA\u8EAB\u5BAB\u4E3A\u51C6\u3002\u6708\u5EFA/\u65E5\u8FB0\u5C42\uFF08\u6708\u4EE4\u65FA\u76F8\u4F11\u56DA\u6B7B\u3001\u6708\u7834\u3001\u65EC\u7A7A\u3001\u9022\u65E5\u51B2\uFF09\u4E3A\u56FA\u5B9A\u67E5\u8868\u4E0E\u516D\u51B2\u7684\u5BA2\u89C2\u6807\u6CE8\uFF1A\u56DB\u5B63\u571F\u6708\u6309\u571F\u5F53\u4EE4\u672C\u6C14\u8BA1\u3001\u4E0D\u7EC6\u5206\u4F59\u6C14\u5929\u6570\uFF0C\u9022\u65E5\u51B2\u4E0D\u5224\u6697\u52A8\u6216\u65E5\u7834\u3002\u65AD\u5366\u5C42\u9762\uFF08\u7528\u795E\u53D6\u820D\u3001\u5409\u51F6\u65AD\u8BED\u3001\u5E94\u671F\uFF09\u4E0D\u505A\uFF0C\u53EA\u7ED9\u76D8\u9762\u3002\u7A0B\u5E8F\u6447\u5366\u7684\u968F\u673A\u6027\u5F31\u4E8E\u4EB2\u624B\u6447\u5366\uFF0C\u4EC5\u4F9B\u5A31\u4E50\u4E0E\u63A8\u6F14\u7EC3\u4E60\u3002";
function tossLine() {
  let backs = 0;
  for (let coin = 0; coin < 3; coin += 1) {
    if (Math.random() < 0.5) backs += 1;
  }
  if (backs === 3) return 9;
  if (backs === 2) return 8;
  if (backs === 1) return 7;
  return 6;
}
function buildLiuyao(values, dayGan = "\u7532", solarTime, pillars) {
  const random = values === void 0;
  const raw = random ? Array.from({ length: 6 }, () => tossLine()) : [...values];
  if (raw.length !== 6) {
    throw new Error(`liuyao needs exactly 6 line values, got ${raw.length}`);
  }
  for (const value of raw) {
    if (![6, 7, 8, 9].includes(value)) {
      throw new Error(`each line value must be 6/7/8/9, got ${String(value)}`);
    }
  }
  const yinYangLines = raw.map((value) => value === 7 || value === 9 ? 1 : 0);
  const mark = yinYangLines.join("");
  const info = palaceOf(mark);
  const details = zhuangGua(mark);
  const gods = sixGods(dayGan);
  const yueGanZhi = pillars?.monthGanZhi;
  const riGanZhi = pillars?.dayGanZhi;
  if (yueGanZhi !== void 0 && JIAZI.indexOf(yueGanZhi) < 0) {
    throw new Error(`monthGanZhi must be a valid 60-jiazi pair (e.g. "\u5E9A\u5B50"), got "${yueGanZhi}"`);
  }
  const xunKongPair = riGanZhi !== void 0 ? xunKongBranchesOf(riGanZhi) : null;
  if (riGanZhi !== void 0 && riGanZhi.slice(0, 1) !== dayGan) {
    throw new Error(`dayGanZhi (${riGanZhi}) \u7684\u5929\u5E72\u987B\u4E0E\u8D77\u516D\u795E dayGan (${dayGan}) \u4E00\u81F4`);
  }
  const yueZhi = yueGanZhi === void 0 ? void 0 : yueGanZhi.slice(1, 2);
  const riZhi = riGanZhi === void 0 ? void 0 : riGanZhi.slice(1, 2);
  const lines = raw.map((value, index) => {
    const position = index + 1;
    const detail = details[index];
    const lineZhi = detail.ganZhi.slice(1, 2);
    const shiYing = position === info.shi ? "\u4E16" : position === info.ying ? "\u5E94" : void 0;
    return {
      position,
      value,
      yinYang: value === 7 || value === 9 ? "\u9633" : "\u9634",
      moving: value === 6 || value === 9,
      description: LINE_NAMES[value],
      ganZhi: detail.ganZhi,
      wuXing: detail.wuXing,
      liuQin: detail.liuQin,
      liuShen: gods[index],
      ...shiYing === void 0 ? {} : { shiYing },
      ...yueZhi === void 0 ? {} : { yueState: monthSeasonState(detail.wuXing, yueZhi), yuePo: isSixChong(lineZhi, yueZhi) },
      ...riZhi === void 0 ? {} : { riChong: isSixChong(lineZhi, riZhi), xunKong: xunKongPair !== null && xunKongPair.includes(lineZhi) }
    };
  });
  const original = makeHexagram(
    trigramByLines(yinYangLines.slice(3, 6)),
    trigramByLines(yinYangLines.slice(0, 3)),
    yinYangLines
  );
  const movingLines = lines.filter((line) => line.moving).map((line) => line.position);
  const trace = zhuangGuaTrace(mark, dayGan);
  let changedPart = {};
  if (movingLines.length > 0) {
    const changedHex = applyMovingLines(original, movingLines);
    const changedMark = changedHex.lines.join("");
    const changedInfo = palaceOf(changedMark);
    changedPart = {
      changed: toBrief(changedHex),
      changedPalace: changedInfo.palace,
      changedLines: zhuangGua(changedMark).map((detail) => ({
        ganZhi: detail.ganZhi,
        wuXing: detail.wuXing,
        liuQin: detail.liuQin
      }))
    };
    const movingNames = movingLines.map((position) => LINE_ORDINALS[position - 1]).join("\u3001");
    trace.push({
      label: "\u53D8\u5366",
      detail: `\u52A8\u723B ${movingNames} \u9634\u9633\u53D6\u53CD \u2192 \u53D8\u5366\u300C${changedHex.name}\u300D\uFF0C\u5C5E${changedInfo.palace}\u5BAB\uFF08${changedInfo.palaceWuXing}\uFF09\uFF1B\u53D8\u5366\u516D\u4EB2\u6539\u4EE5\u53D8\u5366\u81EA\u8EAB\u5BAB\u300C${changedInfo.palaceWuXing}\u300D\u4E3A\u6211\u91CD\u6392\u3002`
    });
  }
  if (yueZhi !== void 0 || riZhi !== void 0) {
    const posList = (pred) => {
      const hits = lines.filter(pred).map((line) => LINE_ORDINALS[line.position - 1] ?? `${line.position}\u723B`);
      return hits.length === 0 ? "\u65E0" : hits.join("\u3001");
    };
    const parts = [];
    if (yueGanZhi !== void 0 && yueZhi !== void 0) {
      parts.push(`\u6708\u5EFA ${yueGanZhi}\uFF08\u6708\u652F ${yueZhi}\uFF0C\u5C5E${ZHI_WU_XING[yueZhi]}\uFF09\uFF1A\u6708\u4EE4\u65FA\u76F8\u4F11\u56DA\u6B7B\u6309\u300C\u5F53\u4EE4\u8005\u65FA\u3001\u4EE4\u751F\u8005\u76F8\u3001\u751F\u4EE4\u8005\u4F11\u3001\u514B\u4EE4\u8005\u56DA\u3001\u4EE4\u514B\u8005\u6B7B\u300D\u9010\u723B\u67E5\u8868\uFF08\u56DB\u5B63\u6708\u6309\u571F\u5F53\u4EE4\u8BA1\uFF09`);
      parts.push(`\u6708\u7834\uFF08\u723B\u652F\u4E0E\u6708\u652F\u516D\u51B2\uFF09\uFF1A${posList((line) => line.yuePo === true)}`);
    }
    if (riGanZhi !== void 0 && riZhi !== void 0 && xunKongPair !== null) {
      parts.push(`\u65E5\u8FB0 ${riGanZhi}\uFF08\u65E5\u652F ${riZhi}\uFF09\uFF1A\u65EC\u7A7A ${xunKongPair.join("")}\uFF0C\u65EC\u7A7A\u723B ${posList((line) => line.xunKong === true)}\uFF1B\u9022\u65E5\u51B2\uFF08\u723B\u652F\u4E0E\u65E5\u652F\u516D\u51B2\uFF0C\u4E0D\u5224\u6697\u52A8/\u65E5\u7834\uFF09${posList((line) => line.riChong === true)}`);
    }
    trace.push({ label: "\u6708\u5EFA\u65E5\u8FB0", detail: `${parts.join("\uFF1B")}\u3002` });
  }
  return {
    lines,
    original: toBrief(original),
    ...changedPart,
    movingLines,
    random,
    palace: info.palace,
    palaceWuXing: info.palaceWuXing,
    positionName: info.positionName,
    shi: info.shi,
    ying: info.ying,
    dayGan,
    ...yueGanZhi === void 0 ? {} : { monthGanZhi: yueGanZhi },
    ...riGanZhi === void 0 ? {} : { dayGanZhi: riGanZhi, xunKong: xunKongPair === null ? "" : xunKongPair.join("") },
    trace,
    ...solarTime === void 0 ? {} : { solarTime },
    note: LIUYAO_NOTE
  };
}

// src/liuyao-reading.ts
import lunarPkg2 from "lunar-javascript";
var { Solar: Solar2 } = lunarPkg2;
var LIUYAO_READING_SCHOOL = "\u300A\u589E\u5220\u535C\u6613\u300B\uFF08\u91CE\u9E64\u8001\u4EBA\u8457\u3001\u674E\u6587\u8F89\u589E\u5220\uFF09\u53E3\u5F84";
var LIUYAO_READING_SOURCE = "\u539F\u6587\u636E\u7EF4\u57FA\u6587\u5E93\u300A\u589E\u522A\u535C\u6613\u300B\u8F6C\u5F55\u672C\uFF08\u7E41\u8F6C\u7B80\uFF1B\u8F6C\u5F55\u672C\u81EA\u8FF0\u672A\u7ECF\u7CBE\u6821\uFF0C\u5F15\u7528\u8BF7\u4EE5\u7EB8\u672C\u4E3A\u51C6\uFF09";
var LIUYAO_READING_DISCLAIMER = "\u4EE5\u4E0A\u662F\u6309\u300A\u589E\u5220\u535C\u6613\u300B\u7684\u89C4\u5219\u5BF9\u672C\u6B21\u5366\u8C61\u7684\u5957\u7528\u7ED3\u679C\uFF0C\u5C5E\u4F20\u7EDF\u6C11\u4FD7\u89E3\u8BFB\uFF0C\u4E0D\u662F\u5BF9\u4E8B\u5B9E\u6216\u672A\u6765\u7684\u9884\u6D4B\uFF0C\u4E5F\u4E0D\u6784\u6210\u51B3\u7B56\u4F9D\u636E\uFF1B\u4E66\u4E2D\u540C\u7C7B\u5366\u8C61\u7684\u5E94\u9A8C\u8BB0\u8F7D\u5E76\u4E0D\u4E00\u81F4\u3002";
var ZHI_WU_XING2 = {
  \u5B50: "\u6C34",
  \u4E11: "\u571F",
  \u5BC5: "\u6728",
  \u536F: "\u6728",
  \u8FB0: "\u571F",
  \u5DF3: "\u706B",
  \u5348: "\u706B",
  \u672A: "\u571F",
  \u7533: "\u91D1",
  \u9149: "\u91D1",
  \u620C: "\u571F",
  \u4EA5: "\u6C34"
};
var SHENG2 = { \u6728: "\u706B", \u706B: "\u571F", \u571F: "\u91D1", \u91D1: "\u6C34", \u6C34: "\u6728" };
var KE2 = { \u6728: "\u571F", \u571F: "\u6C34", \u6C34: "\u706B", \u706B: "\u91D1", \u91D1: "\u6728" };
var LIU_HE2 = {
  \u5B50: "\u4E11",
  \u4E11: "\u5B50",
  \u5BC5: "\u4EA5",
  \u4EA5: "\u5BC5",
  \u536F: "\u620C",
  \u620C: "\u536F",
  \u8FB0: "\u9149",
  \u9149: "\u8FB0",
  \u5DF3: "\u7533",
  \u7533: "\u5DF3",
  \u5348: "\u672A",
  \u672A: "\u5348"
};
var LIU_CHONG2 = {
  \u5B50: "\u5348",
  \u5348: "\u5B50",
  \u4E11: "\u672A",
  \u672A: "\u4E11",
  \u5BC5: "\u7533",
  \u7533: "\u5BC5",
  \u536F: "\u9149",
  \u9149: "\u536F",
  \u8FB0: "\u620C",
  \u620C: "\u8FB0",
  \u5DF3: "\u4EA5",
  \u4EA5: "\u5DF3"
};
var YONG_RULES = {
  \u7EFC\u5408: {
    targets: [{ key: "\u4E16\u723B", label: "\u4E16\u723B\uFF08\u6C42\u6D4B\u4EBA\u81EA\u5DF1\uFF09", basis: "\u901A\u884C\u53D6\u7528\uFF1A\u81EA\u5360\u4EE5\u4E16\u723B\u4E3A\u4E3B\u4E8B\u723B\uFF08\u300A\u589E\u5220\u535C\u6613\u300B\u5E8F\uFF1A\u300C\u4E16\u4E34\u65EC\u7A7A\u6708\u7834\u300D\u3001\u81EA\u5360\u75C5\u300C\u82E5\u5F97\u4E16\u723B\u65FA\u76F8\u6216\u65E5\u6708\u52A8\u723B\u751F\u5408\u4E16\u723B\u300D\uFF09" }]
  },
  \u8D22\u8FD0: {
    targets: [{ key: "\u59BB\u8D22", label: "\u59BB\u8D22\u723B", basis: "\u7528\u795E\u7AE0\u7B2C\u516B\uFF1A\u300C\u5360\u8D27\u8D22\u3001\u73E0\u5B9D\u3001\u4ED3\u5E93\u4E00\u5207\u4F7F\u7528\u4E4B\u8D22\u7269\u4EA6\u4EE5\u59BB\u8D22\u723B\u4E3A\u7528\u795E\u300D" }],
    extra: "\u7528\u795E\u7AE0\u7B2C\u516B\uFF1A\u5144\u5F1F\u723B\u300C\u5360\u8D22\u7269\u4EE5\u6B64\u4E3A\u52AB\u795E\u300D\u2014\u2014\u5366\u4E2D\u5144\u5F1F\u723B\u6301\u4E16\u6216\u53D1\u52A8\u65F6\uFF0C\u4F20\u7EDF\u89C6\u4E3A\u6C42\u8D22\u6709\u963B\u3002"
  },
  \u4E8B\u4E1A: {
    targets: [{ key: "\u5B98\u9B3C", label: "\u5B98\u9B3C\u723B", basis: "\u7528\u795E\u7AE0\u7B2C\u516B\uFF1A\u300C\u5360\u529F\u540D\u3001\u5B98\u5E9C\u2026\u2026\u7686\u4EE5\u5B98\u9B3C\u723B\u4E3A\u7528\u795E\u300D" }],
    extra: "\u7528\u795E\u7AE0\u7B2C\u516B\uFF1A\u5B50\u5B59\u723B\u300C\u4E3A\u5265\u5B98\u4E4B\u795E\u2026\u2026\u72EC\u5360\u529F\u540D\u8005\u5FCC\u4E4B\u300D\u2014\u2014\u5366\u4E2D\u5B50\u5B59\u723B\u6301\u4E16\u6216\u53D1\u52A8\u65F6\uFF0C\u4F20\u7EDF\u89C6\u4E3A\u4E8E\u529F\u540D\u4E0D\u5229\u3002"
  },
  \u611F\u60C5: {
    targets: [
      { key: "\u59BB\u8D22", label: "\u59BB\u8D22\u723B\uFF08\u7537\u5360\u611F\u60C5\u53D6\u6B64\uFF09", basis: "\u7528\u795E\u7AE0\u7B2C\u516B\uFF1A\u300C\u5360\u59BB\u59BE\u2026\u2026\u7686\u4EE5\u59BB\u8D22\u723B\u4E3A\u7528\u795E\u300D" },
      { key: "\u5B98\u9B3C", label: "\u5B98\u9B3C\u723B\uFF08\u5973\u5360\u611F\u60C5\u53D6\u6B64\uFF09", basis: "\u7528\u795E\u7AE0\u7B2C\u516B\uFF1A\u300C\u59BB\u5360\u592B\u7686\u4EE5\u5B98\u9B3C\u723B\u4E3A\u7528\u795E\u300D" }
    ],
    extra: "\u672A\u63D0\u4F9B\u6027\u522B\uFF0C\u59BB\u8D22\u3001\u5B98\u9B3C\u4E24\u723B\u5E76\u5217\uFF0C\u6309\u6C42\u6D4B\u4EBA\u6027\u522B\u53D6\u5176\u4E00\uFF1B\u672C\u5C42\u4E0D\u66FF\u7528\u6237\u5408\u5E76\u4E0B\u7ED3\u8BBA\u3002"
  },
  \u5065\u5EB7: {
    targets: [{ key: "\u4E16\u723B", label: "\u4E16\u723B\uFF08\u81EA\u5360\u75C5\u770B\u4E16\u723B\uFF09", basis: "\u300A\u589E\u5220\u535C\u6613\u300B\u5E8F\uFF1A\u81EA\u5360\u75C5\u300C\u82E5\u5F97\u4E16\u723B\u65FA\u76F8\u6216\u65E5\u6708\u52A8\u723B\u751F\u5408\u4E16\u723B\uFF0C\u6216\u5B50\u5B59\u6301\u4E16\uFF0C\u6216\u5B50\u5B59\u52A8\u4E8E\u5366\u4E2D\u2026\u2026\u7ACB\u4FDD\u5B89\u5EB7\u300D" }],
    extra: "\u7528\u795E\u7AE0\u7B2C\u516B\uFF1A\u5B50\u5B59\u723B\u300C\u4E3A\u89E3\u5FE7\u4E4B\u795E\u300D\uFF0C\u5360\u533B\u836F\u4EE5\u5B50\u5B59\u723B\u4E3A\u7528\u795E\uFF1B\u5B98\u9B3C\u723B\u5728\u5360\u75C5\u4E2D\u4F20\u7EDF\u4E0A\u7528\u6765\u770B\u75C5\u75C7\u3002"
  },
  \u5B66\u4E1A: {
    targets: [{ key: "\u7236\u6BCD", label: "\u7236\u6BCD\u723B\uFF08\u6587\u4E66\u3001\u8BD5\u5377\u3001\u4E66\u9986\uFF09", basis: "\u7528\u795E\u7AE0\u7B2C\u516B\uFF1A\u300C\u5360\u2026\u2026\u7AE0\u594F\u3001\u6587\u4E66\u53CA\u4E66\u9986\u6587\u5951\u4E5F\u4EE5\u7236\u6BCD\u723B\u4E3A\u7528\u795E\u300D" }],
    extra: "\u7528\u795E\u7AE0\u7B2C\u516B\uFF1A\u300C\u5360\u529F\u540D\u2026\u2026\u7686\u4EE5\u5B98\u9B3C\u723B\u4E3A\u7528\u795E\u300D\u2014\u2014\u82E5\u95EE\u7684\u662F\u540D\u6B21\u3001\u529F\u540D\uFF0C\u4F20\u7EDF\u517C\u770B\u5B98\u9B3C\u723B\u3002"
  },
  \u51FA\u884C: {
    targets: [{ key: "\u4E16\u723B", label: "\u4E16\u723B\uFF08\u51FA\u884C\u4E4B\u4EBA\uFF09", basis: "\u901A\u884C\u53D6\u7528\uFF1A\u81EA\u5360\u51FA\u884C\u4EE5\u4E16\u723B\u4E3A\u4E3B\u4E8B\u723B" }],
    extra: "\u7528\u795E\u7AE0\u7B2C\u516B\uFF1A\u300C\u821F\u8F66\u2026\u2026\u4EE5\u7236\u6BCD\u723B\u4E3A\u7528\u795E\u300D\u2014\u2014\u4F20\u7EDF\u517C\u770B\u7236\u6BCD\u723B\uFF08\u8F66\u8239\u884C\u674E\uFF09\u3002"
  }
};
var STATE_RANK = { \u65FA: 4, \u76F8: 3, \u4F11: 2, \u56DA: 1, \u6B7B: 0 };
function localTodayYmd() {
  const d = /* @__PURE__ */ new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function pickAmong(candidates, monthZhi, dayZhi) {
  if (candidates.length === 0) return null;
  if (candidates.length === 1) return { line: candidates[0], rule: "\u5366\u4E2D\u4E00\u4F4D\uFF0C\u5373\u4EE5\u6B64\u4E3A\u7528" };
  const moving = candidates.filter((line) => line.moving);
  if (moving.length === 1) {
    return {
      line: moving[0],
      rule: `\u7528\u795E\u591A\u73B0\uFF08\u7B2C ${candidates.map((l) => l.position).join("\u3001")} \u723B\uFF09\uFF0C\u4E00\u723B\u53D1\u52A8\u8005\u53D6\u52A8\u723B\uFF08\u7528\u795E\u5143\u795E\u5FCC\u795E\u4EC7\u795E\u7AE0\u7B2C\u4E5D\uFF09`
    };
  }
  const better = (a, b) => {
    const rankA = STATE_RANK[a.yueState ?? ""] ?? -1;
    const rankB = STATE_RANK[b.yueState ?? ""] ?? -1;
    if (rankA !== rankB) return rankB - rankA;
    const brokenA = a.xunKong === true || a.yuePo === true ? 1 : 0;
    const brokenB = b.xunKong === true || b.yuePo === true ? 1 : 0;
    if (brokenA !== brokenB) return brokenA - brokenB;
    const onA = a.ganZhi.slice(1) === monthZhi || a.ganZhi.slice(1) === dayZhi ? 1 : 0;
    const onB = b.ganZhi.slice(1) === monthZhi || b.ganZhi.slice(1) === dayZhi ? 1 : 0;
    if (onA !== onB) return onB - onA;
    if (a.moving !== b.moving) return a.moving ? -1 : 1;
    return a.position - b.position;
  };
  const sorted = [...candidates].sort(better);
  return {
    line: sorted[0],
    rule: `\u7528\u795E\u591A\u73B0\uFF08\u7B2C ${candidates.map((l) => l.position).join("\u3001")} \u723B\uFF09\uFF0C\u4FF1\u52A8\u6216\u4FF1\u9759\u8005\u53D6\u5176\u65FA\u8005\uFF08\u7528\u795E\u5143\u795E\u5FCC\u795E\u4EC7\u795E\u7AE0\u7B2C\u4E5D\uFF09`
  };
}
function nextDatesForBranch(branch, fromYmd, count = 2, maxDays = 60) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fromYmd);
  if (m === null) return [];
  const start = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const pad = (n) => String(n).padStart(2, "0");
  const out = [];
  for (let i = 1; i <= maxDays && out.length < count; i += 1) {
    const d = new Date(start + i * 864e5);
    const y = d.getUTCFullYear();
    const mo = d.getUTCMonth() + 1;
    const da = d.getUTCDate();
    const zhi = Solar2.fromYmdHms(y, mo, da, 12, 0, 0).getLunar().getDayZhi();
    if (zhi === branch) out.push(`${y}-${pad(mo)}-${pad(da)}`);
  }
  return out;
}
function liuyaoSchoolReading(result, options = {}) {
  if (result.monthGanZhi === void 0 || result.dayGanZhi === void 0) return null;
  const direction = (options.direction ?? "").trim() || "\u7EFC\u5408";
  const rulePack = YONG_RULES[direction] ?? YONG_RULES["\u7EFC\u5408"];
  const monthZhi = result.monthGanZhi.slice(1, 2);
  const dayZhi = result.dayGanZhi.slice(1, 2);
  const monthWx = ZHI_WU_XING2[monthZhi] ?? "";
  const dayWx = ZHI_WU_XING2[dayZhi] ?? "";
  const lines = result.lines;
  const fromYmd = options.fromYmd ?? localTodayYmd();
  const lineOf = (position) => lines.find((line) => line.position === position);
  const strong = (line) => line.yueState === "\u65FA" || line.yueState === "\u76F8" || SHENG2[dayWx] === line.wuXing;
  const anDong = /* @__PURE__ */ new Set();
  for (const line of lines) {
    if (!line.moving && line.riChong === true && line.xunKong !== true && strong(line)) anDong.add(line.position);
  }
  const marks = [];
  for (const line of lines) {
    const hasSupport = line.moving || strong(line) || lines.some((other) => other.position !== line.position && (other.moving || anDong.has(other.position)) && SHENG2[other.wuXing] === line.wuXing);
    if (line.xunKong === true && line.riChong === true && !line.moving) {
      marks.push({ position: line.position, name: "\u51B2\u7A7A\u5219\u5B9E", basis: "\u65E5\u8FB0\u7AE0\u7B2C\u5341\u4E03\uFF1A\u300C\u723B\u9047\u65EC\u7A7A\uFF0C\u65E5\u8FB0\u51B2\u8D77\u800C\u6709\u7528\uFF0C\u8C13\u4E4B\u51B2\u7A7A\u5219\u5B9E\u300D" });
    } else if (line.riChong === true && !line.moving) {
      marks.push(strong(line) ? { position: line.position, name: "\u6697\u52A8", basis: "\u6697\u52A8\u7AE0\u7B2C\u4E8C\u5341\u4E8C\uFF1A\u300C\u9759\u723B\u65FA\u76F8\u65E5\u8FB0\u51B2\u4E4B\u4E3A\u6697\u52A8\u300D\uFF1B\u65E5\u8FB0\u7AE0\u7B2C\u5341\u4E03\uFF1A\u300C\u723B\u4E4B\u65FA\u800C\u9759\u8005\u51B2\u4E4B\u5219\u4E3A\u6697\u52A8\uFF0C\u6108\u5F97\u5176\u529B\u300D" } : { position: line.position, name: "\u65E5\u7834", basis: "\u6697\u52A8\u7AE0\u7B2C\u4E8C\u5341\u4E8C\uFF1A\u300C\u9759\u723B\u4F11\u56DA\u65E5\u8FB0\u51B2\u4E4B\u4E3A\u7834\u300D\uFF1B\u65E5\u8FB0\u7AE0\u7B2C\u5341\u4E03\uFF1A\u300C\u723B\u4E4B\u8870\u800C\u9759\u8005\u51B2\u4E4B\u5219\u8C13\u65E5\u7834\uFF0C\u6108\u52A0\u65E0\u7528\u300D" });
    }
    if (line.xunKong === true) {
      marks.push(hasSupport ? { position: line.position, name: "\u65EC\u7A7A\uFF08\u4E0D\u4E3A\u7A7A\uFF09", basis: "\u65EC\u7A7A\u7AE0\u7B2C\u4E8C\u5341\u516D\uFF1A\u300C\u65FA\u4E0D\u4E3A\u7A7A\uFF0C\u52A8\u4E0D\u4E3A\u7A7A\uFF0C\u6709\u65E5\u5EFA\u52A8\u723B\u751F\u6276\u8005\u4E0D\u4E3A\u7A7A\u300D" } : { position: line.position, name: "\u65EC\u7A7A\uFF08\u65E0\u6C14\uFF09", basis: "\u65EC\u7A7A\u7AE0\u7B2C\u4E8C\u5341\u516D\uFF1A\u65EC\u7A7A\u800C\u65E0\u751F\u6276\u8005\u4F20\u7EDF\u89C6\u4E3A\u843D\u7A7A\uFF0C\u300C\u5E94\u4E4E\u586B\u5B9E\u4E4B\u65E5\u300D" });
    }
    if (line.yuePo === true) {
      marks.push(line.ganZhi.slice(1) === dayZhi ? { position: line.position, name: "\u6708\u7834\uFF08\u9022\u7834\u4E0D\u7834\uFF09", basis: "\u65E5\u8FB0\u7AE0\u7B2C\u5341\u4E03\uFF1A\u300C\u9022\u6708\u7834\u800C\u4E0D\u7834\u300D\uFF08\u6708\u7834\u4E4B\u723B\u4E34\u65E5\u8FB0\uFF09" } : { position: line.position, name: "\u6708\u7834", basis: "\u65EC\u7A7A\u7AE0\u7B2C\u4E8C\u5341\u516D\u5360\u4F8B\uFF1A\u300C\u76EE\u4E0B\u6708\u7834\u2026\u2026\u5DF2\u51FA\u6708\u77E3\uFF0C\u51FA\u6708\u800C\u4E0D\u4E3A\u7834\u300D" });
    }
  }
  const yong = [];
  for (const target of rulePack.targets) {
    if (target.key === "\u4E16\u723B") {
      const shi = lines.find((line) => line.shiYing === "\u4E16");
      if (shi !== void 0) yong.push({ key: "\u4E16\u723B", label: target.label, position: shi.position, rule: "\u4E16\u723B\u4E3A\u6C42\u6D4B\u4EBA\u81EA\u5DF1", basis: target.basis });
      continue;
    }
    const picked = pickAmong(lines.filter((line) => line.liuQin === target.key), monthZhi, dayZhi);
    if (picked !== null) yong.push({ key: target.key, label: target.label, position: picked.line.position, rule: picked.rule, basis: target.basis });
  }
  const gods = [];
  const liuQinOfWuXing = (wx) => lines.find((line) => line.wuXing === wx)?.liuQin ?? null;
  const first = yong[0] === void 0 ? void 0 : lineOf(yong[0].position);
  if (first !== void 0) {
    const yuanWx = Object.keys(SHENG2).find((wx) => SHENG2[wx] === first.wuXing);
    const jiWx = Object.keys(KE2).find((wx) => KE2[wx] === first.wuXing);
    const chouWx = Object.keys(KE2).find((wx) => KE2[wx] === yuanWx && SHENG2[wx] === jiWx);
    for (const [key, wuXing] of [["\u5143\u795E", yuanWx], ["\u5FCC\u795E", jiWx], ["\u4EC7\u795E", chouWx]]) {
      gods.push({ key, wuXing, liuQin: liuQinOfWuXing(wuXing), positions: lines.filter((line) => line.wuXing === wuXing).map((line) => line.position) });
    }
  }
  const evals = yong.map((item) => {
    const line = lineOf(item.position);
    const sheng = [];
    const ke = [];
    const notes = [];
    const branch = line.ganZhi.slice(1);
    if (branch === dayZhi) sheng.push("\u7528\u795E\u4E34\u65E5\u8FB0\uFF08\u65E5\u8FB0\u7AE0\u7B2C\u5341\u4E03\uFF1A\u300C\u65E5\u8FB0\u4E3A\u516D\u723B\u4E4B\u4E3B\u5BB0\u300D\uFF09");
    else if (SHENG2[dayWx] === line.wuXing) sheng.push(`\u65E5\u8FB0${dayZhi}\uFF08${dayWx}\uFF09\u751F\u7528\u795E`);
    else if (KE2[dayWx] === line.wuXing) ke.push(`\u65E5\u8FB0${dayZhi}\uFF08${dayWx}\uFF09\u514B\u7528\u795E`);
    if (line.yueState === "\u65FA") sheng.push("\u7528\u795E\u5F53\u4EE4\uFF08\u4E0E\u6708\u5EFA\u540C\u4E94\u884C\uFF09");
    else if (SHENG2[monthWx] === line.wuXing) sheng.push(`\u6708\u5EFA${monthZhi}\uFF08${monthWx}\uFF09\u751F\u7528\u795E`);
    else if (KE2[monthWx] === line.wuXing) ke.push(`\u6708\u5EFA${monthZhi}\uFF08${monthWx}\uFF09\u514B\u7528\u795E`);
    for (const other of lines) {
      if (other.position === line.position) continue;
      if (!other.moving && !anDong.has(other.position)) continue;
      const how = other.moving ? "\u53D1\u52A8" : "\u6697\u52A8";
      if (SHENG2[other.wuXing] === line.wuXing) sheng.push(`${other.liuQin}\u723B\uFF08\u7B2C ${other.position} \u723B${how}\uFF09\u751F\u7528\u795E`);
      else if (KE2[other.wuXing] === line.wuXing) ke.push(`${other.liuQin}\u723B\uFF08\u7B2C ${other.position} \u723B${how}\uFF09\u514B\u7528\u795E`);
    }
    const changed = result.changedLines?.[line.position - 1];
    if (line.moving && changed !== void 0) {
      if (SHENG2[changed.wuXing] === line.wuXing) sheng.push("\u52A8\u800C\u5316\u56DE\u5934\u751F\uFF08\u53D8\u723B\u751F\u7528\u795E\uFF09");
      else if (KE2[changed.wuXing] === line.wuXing) ke.push("\u52A8\u800C\u5316\u56DE\u5934\u514B\uFF08\u53D8\u723B\u514B\u7528\u795E\uFF09");
    }
    const kongWuQi = line.xunKong === true && !line.moving && !strong(line) && sheng.length === 0;
    if (line.xunKong === true) {
      notes.push(kongWuQi ? "\u7528\u795E\u65EC\u7A7A\u4E14\u65E0\u751F\u6276\uFF1A\u6309\u65EC\u7A7A\u7AE0\u89C6\u4E3A\u843D\u7A7A\uFF0C\u4F20\u7EDF\u591A\u5F85\u51FA\u7A7A\u3001\u586B\u5B9E\u4E4B\u671F" : "\u7528\u795E\u65EC\u7A7A\uFF0C\u4F46\u65FA\u3001\u52A8\u6216\u6709\u751F\u6276\uFF1A\u6309\u65EC\u7A7A\u7AE0\u300C\u4E0D\u4E3A\u7A7A\u300D\u8BBA");
    }
    if (line.yuePo === true) {
      notes.push(branch === dayZhi ? "\u7528\u795E\u6708\u7834\u4F46\u4E34\u65E5\u8FB0\uFF1A\u6309\u65E5\u8FB0\u7AE0\u300C\u9022\u6708\u7834\u800C\u4E0D\u7834\u300D\u8BBA" : "\u7528\u795E\u6708\u7834\uFF1A\u51FA\u6708\u540E\u4E0D\u4EE5\u7834\u8BBA\uFF1B\u5E94\u671F\u53C2\u300C\u6708\u7834\u559C\u586B\u300D");
    }
    return { item, state: line.yueState === "\u65FA" || line.yueState === "\u76F8" ? "\u65FA\u76F8" : "\u4F11\u56DA", moving: line.moving, sheng, ke, notes };
  });
  let tendency = "mixed";
  const summary = [];
  if (evals.length === 0) {
    tendency = "multi";
    summary.push(`\u5366\u4E2D\u672A\u89C1${rulePack.targets.map((t) => t.label).join("\u3001")}\uFF08\u7528\u795E\u4E0D\u4E0A\u5366\uFF09\uFF0C\u672C\u6279\u4E0D\u5C55\u5F00\u4F0F\u795E\u53D6\u7528\uFF0C\u4EC5\u5217\u51FA\u5366\u4E2D\u6807\u8BB0\u4F9B\u53C2\u8003\u3002`);
  } else if (evals.length > 1) {
    tendency = "multi";
    for (const e of evals) {
      summary.push(`${e.item.label}\uFF08\u7B2C ${e.item.position} \u723B\uFF09\uFF1A${e.state}\u3001${e.moving ? "\u53D1\u52A8" : "\u5B89\u9759"}\uFF1B\u751F ${e.sheng.length} \u5904\u3001\u514B ${e.ke.length} \u5904\u3002`);
    }
    if (rulePack.extra !== void 0) summary.push(rulePack.extra);
  } else {
    const e = evals[0];
    const kongWuQi = e.notes.some((n) => n.includes("\u843D\u7A7A"));
    const score = e.sheng.length - e.ke.length + (e.state === "\u65FA\u76F8" ? 1 : -1) - (kongWuQi ? 1 : 0);
    tendency = score >= 2 ? "good" : score <= -2 ? "bad" : "mixed";
    summary.push(`\u7528\u795E\u53D6${e.item.label}\uFF08\u7B2C ${e.item.position} \u723B\uFF0C${e.state}\u3001${e.moving ? "\u53D1\u52A8" : "\u5B89\u9759"}\uFF09\uFF1B\u751F ${e.sheng.length} \u5904\u3001\u514B ${e.ke.length} \u5904\u3002`);
    summary.push(tendency === "good" ? "\u4F20\u7EDF\u8BFB\u6CD5\u591A\u89C6\u4E3A\u6240\u95EE\u6613\u6210\u3001\u4E8B\u6709\u8F6C\u673A\uFF08\u514B\u5904\u9022\u751F\u7AE0\uFF1A\u300C\u7528\u795E\u3001\u5143\u795E\u514B\u5C11\u751F\u591A\u4E3A\u5409\u300D\uFF09\u3002" : tendency === "bad" ? "\u4F20\u7EDF\u8BFB\u6CD5\u591A\u89C6\u4E3A\u6240\u95EE\u96BE\u6210\u3001\u6216\u9700\u5F85\u65F6\uFF08\u7528\u795E\u514B\u591A\u751F\u5C11\u3001\u4F11\u56DA\u6216\u843D\u7A7A\u6708\u7834\uFF09\u3002" : "\u751F\u514B\u5927\u81F4\u76F8\u5F53\uFF0C\u4F20\u7EDF\u8BFB\u6CD5\u5409\u51F6\u53C2\u534A\uFF0C\u591A\u770B\u7528\u795E\u80FD\u5426\u5F97\u65E5\u8FB0\u3001\u52A8\u723B\u751F\u6276\uFF0C\u4EE5\u53CA\u51FA\u7A7A\u3001\u586B\u5B9E\u4E4B\u671F\u3002");
    if (rulePack.extra !== void 0) summary.push(rulePack.extra);
  }
  const yingQi = [];
  const pushQi = (rule, branch) => {
    const dates = nextDatesForBranch(branch, fromYmd);
    yingQi.push({ rule, branch, dates, text: `${rule}\uFF1A\u9022${branch}\u65E5${dates.length > 0 ? `\uFF08${dates.join("\u3001")}\uFF09` : "\uFF0860 \u5929\u5185\u672A\u51FA\u73B0\uFF09"}` });
  };
  for (const e of evals.slice(0, 1)) {
    const line = lineOf(e.item.position);
    const branch = line.ganZhi.slice(1);
    const kongWuQi = e.notes.some((n) => n.includes("\u843D\u7A7A"));
    if (kongWuQi) {
      pushQi("\u65EC\u7A7A\u6700\u7231\u586B\u51B2\xB7\u586B\u5B9E", branch);
      pushQi("\u65EC\u7A7A\u6700\u7231\u586B\u51B2\xB7\u51B2\u7A7A", LIU_CHONG2[branch] ?? branch);
    } else if (line.yuePo === true && branch !== dayZhi) {
      pushQi("\u6708\u7834\u559C\u586B\xB7\u7834\u800C\u9022\u5408", LIU_HE2[branch] ?? branch);
      pushQi("\u6708\u7834\u559C\u586B\xB7\u586B\u5B9E", branch);
    } else if (line.moving) {
      pushQi("\u52A8\u800C\u9022\u5408\u9022\u503C\xB7\u9022\u5408", LIU_HE2[branch] ?? branch);
      pushQi("\u52A8\u800C\u9022\u5408\u9022\u503C\xB7\u9022\u503C", branch);
    } else {
      pushQi("\u9759\u800C\u9022\u503C\u9022\u51B2\xB7\u9022\u503C", branch);
      pushQi("\u9759\u800C\u9022\u503C\u9022\u51B2\xB7\u9022\u51B2", LIU_CHONG2[branch] ?? branch);
    }
  }
  const details = [];
  for (const item of yong) details.push(`\u53D6\u7528\uFF1A${item.label} \u2192 \u7B2C ${item.position} \u723B\uFF08${item.rule}\uFF09`);
  for (const god of gods) {
    details.push(`${god.key}\uFF1A\u4E94\u884C\u5C5E${god.wuXing}${god.liuQin !== null ? `\uFF08\u672C\u5366\u4E3A${god.liuQin}\u723B\uFF09` : ""}${god.positions.length > 0 ? `\uFF0C\u5728\u7B2C ${god.positions.join("\u3001")} \u723B` : "\uFF0C\u672C\u5366\u65E0\u6B64\u4E94\u884C\u4E4B\u723B"}`);
  }
  for (const e of evals) {
    if (e.sheng.length > 0) details.push(`\u751F\u7528\u795E\uFF1A${e.sheng.join("\uFF1B")}`);
    if (e.ke.length > 0) details.push(`\u514B\u7528\u795E\uFF1A${e.ke.join("\uFF1B")}`);
    details.push(...e.notes);
  }
  for (const mark of marks) details.push(`\u7B2C ${mark.position} \u723B\uFF1A${mark.name}`);
  return {
    school: LIUYAO_READING_SCHOOL,
    direction,
    yong,
    gods,
    marks,
    evals,
    tendency,
    summary,
    details,
    yingQi,
    basis: [
      ...rulePack.targets.map((t) => t.basis),
      "\u7528\u795E\u5143\u795E\u5FCC\u795E\u4EC7\u795E\u7AE0\u7B2C\u4E5D\uFF1A\u300C\u5143\u795E\uFF0C\u751F\u7528\u795E\u4E4B\u795E\u5373\u4E3A\u5143\u795E\u3002\u5FCC\u795E\u514B\u7528\u795E\u4E4B\u723B\u4E5F\u3002\u4EC7\u795E\u8005\u514B\u5143\u795E\u800C\u751F\u5FCC\u795E\u4E5F\u3002\u300D",
      "\u6697\u52A8\u7AE0\u7B2C\u4E8C\u5341\u4E8C\uFF1A\u300C\u9759\u723B\u65FA\u76F8\u65E5\u8FB0\u51B2\u4E4B\u4E3A\u6697\u52A8\uFF0C\u9759\u723B\u4F11\u56DA\u65E5\u8FB0\u51B2\u4E4B\u4E3A\u7834\u3002\u300D",
      "\u65EC\u7A7A\u7AE0\u7B2C\u4E8C\u5341\u516D\uFF1A\u300C\u65FA\u4E0D\u4E3A\u7A7A\uFF0C\u52A8\u4E0D\u4E3A\u7A7A\uFF0C\u6709\u65E5\u5EFA\u52A8\u723B\u751F\u6276\u8005\u4E0D\u4E3A\u7A7A\u3002\u300D",
      "\u514B\u5904\u9022\u751F\u7AE0\u7B2C\u5341\u4E09\uFF1A\u300C\u5927\u51E1\u7528\u795E\u3001\u5143\u795E\u514B\u5C11\u751F\u591A\u4E3A\u5409\u3002\u5FCC\u795E\u8005\u4EE5\u514B\u5C11\u751F\u591A\u4E3A\u51F6\u3002\u300D",
      "\u5404\u95E8\u7C7B\u5E94\u671F\u603B\u6CE8\u7AE0\uFF1A\u300C\u9759\u800C\u9022\u503C\u9022\u51B2\u300D\u300C\u52A8\u800C\u9022\u5408\u9022\u503C\u300D\u300C\u6708\u7834\u559C\u586B\u300D\u300C\u65EC\u7A7A\u6700\u7231\u586B\u51B2\u300D\u3002",
      LIUYAO_READING_SOURCE
    ],
    disclaimer: LIUYAO_READING_DISCLAIMER
  };
}

// src/meihua-reading.ts
import lunarPkg3 from "lunar-javascript";
var { Solar: Solar3 } = lunarPkg3;
var MEIHUA_READING_SCHOOL = "\u300A\u6885\u82B1\u6613\u6570\xB7\u4F53\u7528\u603B\u8BC0\u300B\u53E3\u5F84";
var MEIHUA_READING_SOURCE = "\u539F\u6587\u636E\u7EF4\u57FA\u6587\u5E93\u300A\u6885\u82B1\u6613\u6570\u300B\u5377\u4E8C\u3008\u4F53\u7528\u603B\u8BC0\u3009\uFF08\u516C\u6709\u9886\u57DF\uFF1B\u7E41\u8F6C\u7B80\uFF0C\u8F6C\u5F55\u672C\u300C\u5E72\u300D\u5B57\u6309\u300C\u4E7E\u300D\u8BFB\uFF09";
var MEIHUA_READING_DISCLAIMER = "\u4EE5\u4E0A\u662F\u6309\u300A\u6885\u82B1\u6613\u6570\xB7\u4F53\u7528\u603B\u8BC0\u300B\u7684\u89C4\u5219\u5BF9\u672C\u6B21\u5366\u8C61\u7684\u5957\u7528\u7ED3\u679C\uFF0C\u5C5E\u4F20\u7EDF\u6C11\u4FD7\u89E3\u8BFB\uFF0C\u4E0D\u662F\u5BF9\u4E8B\u5B9E\u6216\u672A\u6765\u7684\u9884\u6D4B\uFF0C\u4E5F\u4E0D\u6784\u6210\u51B3\u7B56\u4F9D\u636E\u3002";
var SHENG3 = { \u6728: "\u706B", \u706B: "\u571F", \u571F: "\u91D1", \u91D1: "\u6C34", \u6C34: "\u6728" };
var KE3 = { \u6728: "\u571F", \u571F: "\u6C34", \u6C34: "\u706B", \u706B: "\u91D1", \u91D1: "\u6728" };
var SEASON_BY_ZHI = {
  \u5BC5: "\u6625",
  \u536F: "\u6625",
  \u5DF3: "\u590F",
  \u5348: "\u590F",
  \u7533: "\u79CB",
  \u9149: "\u79CB",
  \u4EA5: "\u51AC",
  \u5B50: "\u51AC",
  \u8FB0: "\u56DB\u5B63\u6708",
  \u620C: "\u56DB\u5B63\u6708",
  \u4E11: "\u56DB\u5B63\u6708",
  \u672A: "\u56DB\u5B63\u6708"
};
var TI_SHENG = {
  \u6625: ["\u9707", "\u5DFD"],
  \u590F: ["\u79BB"],
  \u79CB: ["\u4E7E", "\u5151"],
  \u51AC: ["\u574E"],
  \u56DB\u5B63\u6708: ["\u5764", "\u826E"]
};
var TI_SHUAI = {
  \u6625: ["\u5764", "\u826E"],
  \u590F: ["\u4E7E", "\u5151"],
  \u79CB: ["\u9707", "\u5DFD"],
  \u51AC: ["\u79BB"],
  \u56DB\u5B63\u6708: ["\u574E"]
};
function trigramWuXing(name2) {
  const found = TRIGRAMS.find((item) => item.name === name2);
  if (found === void 0) throw new Error(`unknown trigram: ${name2}`);
  return found.wuXing;
}
function relationToTi(otherWx, tiWx) {
  if (otherWx === tiWx) return "\u6BD4\u548C";
  if (SHENG3[otherWx] === tiWx) return "\u751F\u4F53";
  if (KE3[otherWx] === tiWx) return "\u514B\u4F53";
  if (SHENG3[tiWx] === otherWx) return "\u4F53\u751F";
  return "\u4F53\u514B";
}
function tiYongRelation(tiWx, yongWx) {
  if (tiWx === yongWx) return "\u6BD4\u548C";
  if (SHENG3[yongWx] === tiWx) return "\u7528\u751F\u4F53";
  if (KE3[yongWx] === tiWx) return "\u7528\u514B\u4F53";
  if (SHENG3[tiWx] === yongWx) return "\u4F53\u751F\u7528";
  return "\u4F53\u514B\u7528";
}
var TI_YONG_PHRASE = {
  \u7528\u751F\u4F53: "\u7528\u751F\u4F53\uFF0C\u6709\u8FDB\u76CA\u4E4B\u559C",
  \u7528\u514B\u4F53: "\u7528\u514B\u4F53\uFF0C\u8BF8\u4E8B\u51F6",
  \u6BD4\u548C: "\u4F53\u7528\u6BD4\u548C\uFF0C\u5219\u767E\u4E8B\u987A\u9042",
  \u4F53\u751F\u7528: "\u4F53\u751F\u7528\uFF0C\u6709\u8017\u5931\u4E4B\u60A3",
  \u4F53\u514B\u7528: "\u4F53\u514B\u7528\uFF0C\u8BF8\u4E8B\u5409"
};
function meihuaMonthBranchOf(result) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(result.solarText);
  if (m === null) return "\u5B50";
  const lunar = Solar3.fromYmdHms(Number(m[1]), Number(m[2]), Number(m[3]), result.hour, 0, 0).getLunar();
  return lunar.getMonthInGanZhiExact().slice(1, 2);
}
function meihuaSchoolReading(result) {
  const monthBranch = meihuaMonthBranchOf(result);
  const season = SEASON_BY_ZHI[monthBranch] ?? "\u56DB\u5B63\u6708";
  const tiName = result.ti;
  const tiWx = result.tiWuXing;
  const yongWx = result.yongWuXing;
  const movingInLower = result.movingLine <= 3;
  const tiHu = movingInLower ? result.mutual.upper : result.mutual.lower;
  const yongHu = movingInLower ? result.mutual.lower : result.mutual.upper;
  const changedTrigram = movingInLower ? result.changed.lower : result.changed.upper;
  const otherSpecs = [
    { label: "\u7528\u5366", trigram: result.yong },
    { label: "\u4F53\u4E92", trigram: tiHu },
    { label: "\u7528\u4E92", trigram: yongHu },
    { label: "\u53D8\u5366", trigram: changedTrigram }
  ];
  const others = otherSpecs.map((spec) => {
    const wx = trigramWuXing(spec.trigram);
    return { label: spec.label, trigram: spec.trigram, wuXing: wx, relation: relationToTi(wx, tiWx) };
  });
  const tiQi = TI_SHENG[season].includes(tiName) ? "\u76DB" : TI_SHUAI[season].includes(tiName) ? "\u8870" : "\u5E73";
  const tiDang = others.filter((item) => item.wuXing === tiWx).length;
  const yongDang = others.filter((item) => item.wuXing === yongWx).length;
  const base = tiYongRelation(tiWx, yongWx);
  const changedRel = others[3].relation;
  let score = base === "\u7528\u751F\u4F53" || base === "\u6BD4\u548C" ? 2 : base === "\u4F53\u514B\u7528" ? 1 : base === "\u4F53\u751F\u7528" ? -1 : -2;
  if (tiQi === "\u76DB") score += 1;
  else if (tiQi === "\u8870") score -= 1;
  if (tiDang > yongDang) score += 1;
  else if (tiDang < yongDang) score -= 1;
  if (changedRel === "\u751F\u4F53" || changedRel === "\u6BD4\u548C") score += 1;
  else if (changedRel === "\u514B\u4F53") score -= 1;
  const tendency = score >= 2 ? "good" : score <= -2 ? "bad" : "mixed";
  const summary = [
    `\u4F53\u7528\u5173\u7CFB\uFF1A${base}\uFF08\u4F53 ${tiName}\xB7${tiWx}\uFF0C\u7528 ${result.yong}\xB7${yongWx}\uFF09\u3002\u6309\u4F53\u7528\u603B\u8BC0\uFF1A\u300C${TI_YONG_PHRASE[base]}\u300D\u3002`,
    `\u4F53\u5366\u5366\u6C14\uFF1A${tiName}\u5C5E${tiWx}\uFF0C\u8D77\u5366\u6708\u5EFA ${monthBranch} \u6708\uFF08${season}\uFF09\uFF0C\u6309\u603B\u8BC0\u76DB\u8870\u8868\u4E3A\u300C${tiQi}\u300D${tiQi === "\u76DB" ? "\uFF08\u4F53\u76DB\u5219\u5409\uFF09" : tiQi === "\u8870" ? "\uFF08\u4F53\u8870\u5219\u51F6\uFF09" : "\uFF08\u4E0D\u76DB\u4E0D\u8870\uFF0C\u4EE5\u751F\u514B\u4E3A\u4E3B\uFF09"}\u3002`,
    `\u4ED6\u5366\u5BF9\u4F53\uFF1A${others.map((item) => `${item.label}${item.trigram}\uFF08${item.wuXing}\uFF09${item.relation}`).join("\uFF1B")}\u3002`,
    `\u4F53\u515A ${tiDang} \xB7 \u7528\u515A ${yongDang}\uFF08\u4F53\u7528\u603B\u8BC0\uFF1A\u300C\u4F53\u515A\u591A\u800C\u4F53\u52BF\u76DB\uFF0C\u7528\u515A\u591A\u5219\u4F53\u52BF\u8870\u300D\uFF09\u3002`,
    `\u4E92\u4E43\u4E2D\u95F4\u4E4B\u5E94\uFF0C\u53D8\u4E43\u672B\u540E\u4E4B\u671F\uFF1A\u53D8\u5366\u6240\u53D8\u4E4B\u5366 ${changedTrigram}\uFF08${trigramWuXing(changedTrigram)}\uFF09\u5BF9\u4F53\u4E3A\u300C${changedRel}\u300D${changedRel === "\u751F\u4F53" || changedRel === "\u6BD4\u548C" ? "\uFF0C\u672B\u540E\u4E4B\u671F\u5BF9\u4F53\u6709\u5229\uFF08\u300C\u7528\u51F6\u53D8\u5409\u8005\uFF0C\u5148\u51F6\u540E\u5409\u300D\uFF09" : changedRel === "\u514B\u4F53" ? "\uFF0C\u672B\u540E\u4E4B\u671F\u5BF9\u4F53\u4E0D\u5229\uFF08\u300C\u7528\u5409\u53D8\u51F6\u8005\uFF0C\u5148\u5409\u540E\u51F6\u300D\uFF09" : "\uFF0C\u672B\u540E\u4E4B\u671F\u5BF9\u4F53\u6709\u8017\uFF08\u4F53\u751F\uFF09\u6216\u53EF\u5236\uFF08\u4F53\u514B\uFF09\uFF0C\u9700\u5408\u770B\u4E2D\u95F4\u4E92\u5366"}\u3002`,
    `\u4F20\u7EDF\u8BFB\u6CD5\u503E\u5411\uFF1A${tendency === "good" ? "\u4F53\u7528\u751F\u514B\u4E0E\u5366\u6C14\u6574\u4F53\u504F\u6709\u5229\uFF08\u6C11\u4FD7\u53C2\u8003\uFF0C\u975E\u9884\u6D4B\uFF09" : tendency === "bad" ? "\u4F53\u7528\u751F\u514B\u4E0E\u5366\u6C14\u6574\u4F53\u504F\u4E0D\u5229\uFF08\u6C11\u4FD7\u53C2\u8003\uFF0C\u975E\u9884\u6D4B\uFF09" : "\u5409\u51F6\u53C2\u534A\uFF0C\u9700\u7ED3\u5408\u4E92\u5366\u4E0E\u53D8\u5366\u7EC6\u770B\uFF08\u6C11\u4FD7\u53C2\u8003\uFF0C\u975E\u9884\u6D4B\uFF09"}\u3002`
  ];
  const details = [
    `\u8D77\u5366\u65F6\u523B\uFF1A${result.solarText} ${String(result.hour).padStart(2, "0")} \u65F6\uFF1B\u6708\u5EFA ${monthBranch} \u6708\uFF08${season}\uFF09`,
    `\u4F53\u5366 ${tiName}\uFF08${tiWx}\uFF09\uFF1B\u7528\u5366 ${result.yong}\uFF08${yongWx}\uFF09\uFF1B\u52A8\u723B\u7B2C ${result.movingLine} \u723B\uFF08\u5728${movingInLower ? "\u4E0B\u5366" : "\u4E0A\u5366"}\uFF0C\u6545${movingInLower ? "\u4E0A\u5366\u4E3A\u4F53\u3001\u4E0B\u5366\u4E3A\u7528" : "\u4E0B\u5366\u4E3A\u4F53\u3001\u4E0A\u5366\u4E3A\u7528"}\uFF09`,
    `\u4E92\u5366 ${result.mutual.name}\uFF1A\u4F53\u4E92 ${tiHu}\uFF08${trigramWuXing(tiHu)}\uFF09${relationToTi(trigramWuXing(tiHu), tiWx)}\uFF1B\u7528\u4E92 ${yongHu}\uFF08${trigramWuXing(yongHu)}\uFF09${relationToTi(trigramWuXing(yongHu), tiWx)}`,
    `\u53D8\u5366 ${result.changed.name}\uFF1A\u7528\u5366\u6240\u53D8\u4E3A ${changedTrigram}\uFF08${trigramWuXing(changedTrigram)}\uFF09\uFF0C\u5BF9\u4F53 ${changedRel}`,
    `\u503E\u5411\u8BC4\u5206\u4E3A\u672C\u63D2\u4EF6\u6309\u603B\u8BC0\u53E5\u610F\u8BBE\u7684\u900F\u660E\u52A0\u6743\uFF08${score >= 0 ? `+${score}` : score}\uFF09\uFF0C\u4E0D\u662F\u53E4\u7C4D\u5B9A\u5206`
  ];
  return {
    school: MEIHUA_READING_SCHOOL,
    monthBranch,
    season,
    tiQi,
    others,
    tiDang,
    yongDang,
    tendency,
    summary,
    details,
    basis: [
      "\u4F53\u7528\u603B\u8BC0\uFF1A\u300C\u4F53\u5366\u4E3A\u4E3B\uFF0C\u7528\u5366\u4E3A\u4E8B\uFF0C\u4E92\u5366\u4E3A\u4E8B\u4E4B\u4E2D\u95F4\uFF0C\u523B\u5E94\u53D8\u5366\u4E3A\u4E8B\u4E4B\u7EC8\u3002\u300D",
      "\u4F53\u7528\u603B\u8BC0\uFF1A\u300C\u4F53\u514B\u7528\uFF0C\u8BF8\u4E8B\u5409\uFF1B\u7528\u514B\u4F53\uFF0C\u8BF8\u4E8B\u51F6\uFF1B\u4F53\u751F\u7528\uFF0C\u6709\u8017\u5931\u4E4B\u60A3\uFF1B\u7528\u751F\u4F53\uFF0C\u6709\u8FDB\u76CA\u4E4B\u559C\uFF1B\u4F53\u7528\u6BD4\u548C\uFF0C\u5219\u767E\u4E8B\u987A\u9042\u3002\u300D",
      "\u4F53\u7528\u603B\u8BC0\uFF1A\u300C\u5E94\u4F53\u4E4B\u5366\u6C14\u5B9C\u76DB\u4E0D\u5B9C\u8870\u3002\u76DB\u8005\u5982\u6625\u9707\u3001\u5DFD\uFF0C\u79CB\u4E7E\u3001\u5151\uFF0C\u590F\u79BB\uFF0C\u51AC\u574E\uFF0C\u56DB\u5B63\u4E4B\u6708\u5764\u3001\u826E\u662F\u4E5F\uFF1B\u8870\u8005\uFF0C\u6625\u5764\u3001\u826E\uFF0C\u79CB\u9707\u3001\u5DFD\uFF0C\u590F\u4E7E\u5151\uFF0C\u51AC\u79BB\uFF0C\u56DB\u5B63\u4E4B\u6708\u574E\u662F\u4E5F\u3002\u300D",
      "\u4F53\u7528\u603B\u8BC0\uFF1A\u300C\u5B9C\u53D7\u4ED6\u5366\u4E4B\u751F\uFF0C\u4E0D\u5B9C\u4ED6\u5366\u4E4B\u514B\u3002\u4ED6\u5366\u8005\uFF0C\u8C13\u7528\u4E92\u53D8\u4E5F\u3002\u300D",
      "\u4F53\u7528\u603B\u8BC0\uFF1A\u300C\u4F53\u515A\u591A\u800C\u4F53\u52BF\u76DB\uFF0C\u7528\u515A\u591A\u5219\u4F53\u52BF\u8870\u3002\u300D",
      "\u4F53\u7528\u603B\u8BC0\uFF1A\u300C\u4E92\u4E43\u4E2D\u95F4\u4E4B\u5E94\uFF0C\u53D8\u4E43\u672B\u540E\u4E4B\u671F\u3002\u6545\u7528\u5409\u53D8\u51F6\u8005\uFF0C\u5148\u5409\u540E\u51F6\uFF1B\u7528\u51F6\u53D8\u5409\u8005\uFF0C\u5148\u51F6\u540E\u5409\u3002\u300D",
      MEIHUA_READING_SOURCE
    ],
    disclaimer: MEIHUA_READING_DISCLAIMER
  };
}

// src/fortune.ts
import { readFileSync } from "node:fs";

// src/quotes.ts
var QUOTES = [
  // —— 增广贤文 ——
  { text: "\u9759\u5750\u5E38\u601D\u5DF1\u8FC7\uFF0C\u95F2\u8C08\u83AB\u8BBA\u4EBA\u975E", source: "\u589E\u5E7F\u8D24\u6587" },
  { text: "\u826F\u836F\u82E6\u53E3\u5229\u4E8E\u75C5\uFF0C\u5FE0\u8A00\u9006\u8033\u5229\u4E8E\u884C", source: "\u589E\u5E7F\u8D24\u6587" },
  { text: "\u8D23\u4EBA\u4E4B\u5FC3\u8D23\u5DF1\uFF0C\u6055\u5DF1\u4E4B\u5FC3\u6055\u4EBA", source: "\u589E\u5E7F\u8D24\u6587" },
  { text: "\u4E00\u5E74\u4E4B\u8BA1\u5728\u4E8E\u6625\uFF0C\u4E00\u65E5\u4E4B\u8BA1\u5728\u4E8E\u6668", source: "\u589E\u5E7F\u8D24\u6587" },
  { text: "\u9022\u4EBA\u4E14\u8BF4\u4E09\u5206\u8BDD\uFF0C\u672A\u53EF\u5168\u629B\u4E00\u7247\u5FC3", source: "\u589E\u5E7F\u8D24\u6587" },
  { text: "\u753B\u864E\u753B\u76AE\u96BE\u753B\u9AA8\uFF0C\u77E5\u4EBA\u77E5\u9762\u4E0D\u77E5\u5FC3", source: "\u589E\u5E7F\u8D24\u6587" },
  { text: "\u547D\u91CC\u6709\u65F6\u7EC8\u987B\u6709\uFF0C\u547D\u91CC\u65E0\u65F6\u83AB\u5F3A\u6C42", source: "\u589E\u5E7F\u8D24\u6587" },
  { text: "\u5FCD\u5F97\u4E00\u65F6\u4E4B\u6C14\uFF0C\u514D\u5F97\u767E\u65E5\u4E4B\u5FE7", source: "\u589E\u5E7F\u8D24\u6587" },
  { text: "\u957F\u6C5F\u540E\u6D6A\u63A8\u524D\u6D6A\uFF0C\u4E16\u4E0A\u65B0\u4EBA\u8D76\u65E7\u4EBA", source: "\u589E\u5E7F\u8D24\u6587" },
  { text: "\u8FD1\u6C34\u697C\u53F0\u5148\u5F97\u6708\uFF0C\u5411\u9633\u82B1\u6728\u65E9\u9022\u6625", source: "\u589E\u5E7F\u8D24\u6587" },
  { text: "\u53E4\u4EBA\u4E0D\u89C1\u4ECA\u65F6\u6708\uFF0C\u4ECA\u6708\u66FE\u7ECF\u7167\u53E4\u4EBA", source: "\u589E\u5E7F\u8D24\u6587" },
  { text: "\u6765\u5982\u98CE\u96E8\uFF0C\u53BB\u4F3C\u5FAE\u5C18", source: "\u589E\u5E7F\u8D24\u6587" },
  { text: "\u826F\u7530\u4E07\u9877\uFF0C\u65E5\u98DF\u4E00\u5347\uFF1B\u5927\u53A6\u5343\u95F4\uFF0C\u591C\u7720\u516B\u5C3A", source: "\u589E\u5E7F\u8D24\u6587" },
  { text: "\u5584\u6709\u5584\u62A5\uFF0C\u6076\u6709\u6076\u62A5\uFF1B\u4E0D\u662F\u4E0D\u62A5\uFF0C\u65F6\u5019\u672A\u5230", source: "\u589E\u5E7F\u8D24\u6587" },
  { text: "\u4E00\u5BF8\u5149\u9634\u4E00\u5BF8\u91D1\uFF0C\u5BF8\u91D1\u96BE\u4E70\u5BF8\u5149\u9634", source: "\u589E\u5E7F\u8D24\u6587" },
  { text: "\u4EBA\u60C5\u4F3C\u7EB8\u5F20\u5F20\u8584\uFF0C\u4E16\u4E8B\u5982\u68CB\u5C40\u5C40\u65B0", source: "\u589E\u5E7F\u8D24\u6587" },
  { text: "\u529B\u5FAE\u4F11\u8D1F\u91CD\uFF0C\u8A00\u8F7B\u83AB\u529D\u4EBA", source: "\u589E\u5E7F\u8D24\u6587" },
  { text: "\u4F46\u884C\u597D\u4E8B\uFF0C\u83AB\u95EE\u524D\u7A0B", source: "\u589E\u5E7F\u8D24\u6587" },
  // —— 论语 ——
  { text: "\u4EBA\u65E0\u8FDC\u8651\uFF0C\u5FC5\u6709\u8FD1\u5FE7", source: "\u8BBA\u8BED\xB7\u536B\u7075\u516C" },
  { text: "\u5DF1\u6240\u4E0D\u6B32\uFF0C\u52FF\u65BD\u4E8E\u4EBA", source: "\u8BBA\u8BED\xB7\u536B\u7075\u516C" },
  { text: "\u89C1\u8D24\u601D\u9F50\u7109\uFF0C\u89C1\u4E0D\u8D24\u800C\u5185\u81EA\u7701\u4E5F", source: "\u8BBA\u8BED\xB7\u91CC\u4EC1" },
  { text: "\u5DE5\u6B32\u5584\u5176\u4E8B\uFF0C\u5FC5\u5148\u5229\u5176\u5668", source: "\u8BBA\u8BED\xB7\u536B\u7075\u516C" },
  { text: "\u6B32\u901F\u5219\u4E0D\u8FBE\uFF0C\u89C1\u5C0F\u5229\u5219\u5927\u4E8B\u4E0D\u6210", source: "\u8BBA\u8BED\xB7\u5B50\u8DEF" },
  { text: "\u4E09\u4EBA\u884C\uFF0C\u5FC5\u6709\u6211\u5E08\u7109", source: "\u8BBA\u8BED\xB7\u8FF0\u800C" },
  { text: "\u4E0D\u8FC1\u6012\uFF0C\u4E0D\u8D30\u8FC7", source: "\u8BBA\u8BED\xB7\u96CD\u4E5F" },
  { text: "\u543E\u65E5\u4E09\u7701\u543E\u8EAB", source: "\u8BBA\u8BED\xB7\u5B66\u800C" },
  { text: "\u541B\u5B50\u5766\u8361\u8361\uFF0C\u5C0F\u4EBA\u957F\u621A\u621A", source: "\u8BBA\u8BED\xB7\u8FF0\u800C" },
  { text: "\u4E0D\u4E49\u800C\u5BCC\u4E14\u8D35\uFF0C\u4E8E\u6211\u5982\u6D6E\u4E91", source: "\u8BBA\u8BED\xB7\u8FF0\u800C" },
  { text: "\u58EB\u4E0D\u53EF\u4EE5\u4E0D\u5F18\u6BC5\uFF0C\u4EFB\u91CD\u800C\u9053\u8FDC", source: "\u8BBA\u8BED\xB7\u6CF0\u4F2F" },
  { text: "\u5C81\u5BD2\uFF0C\u7136\u540E\u77E5\u677E\u67CF\u4E4B\u540E\u51CB\u4E5F", source: "\u8BBA\u8BED\xB7\u5B50\u7F55" },
  { text: "\u901D\u8005\u5982\u65AF\u592B\uFF0C\u4E0D\u820D\u663C\u591C", source: "\u8BBA\u8BED\xB7\u5B50\u7F55" },
  { text: "\u77E5\u8005\u4E0D\u60D1\uFF0C\u4EC1\u8005\u4E0D\u5FE7\uFF0C\u52C7\u8005\u4E0D\u60E7", source: "\u8BBA\u8BED\xB7\u5B50\u7F55" },
  { text: "\u6E29\u6545\u800C\u77E5\u65B0\uFF0C\u53EF\u4EE5\u4E3A\u5E08\u77E3", source: "\u8BBA\u8BED\xB7\u4E3A\u653F" },
  { text: "\u4EBA\u800C\u65E0\u4FE1\uFF0C\u4E0D\u77E5\u5176\u53EF\u4E5F", source: "\u8BBA\u8BED\xB7\u4E3A\u653F" },
  { text: "\u77E5\u4E4B\u4E3A\u77E5\u4E4B\uFF0C\u4E0D\u77E5\u4E3A\u4E0D\u77E5\uFF0C\u662F\u77E5\u4E5F", source: "\u8BBA\u8BED\xB7\u4E3A\u653F" },
  { text: "\u5B66\u800C\u4E0D\u601D\u5219\u7F54\uFF0C\u601D\u800C\u4E0D\u5B66\u5219\u6B86", source: "\u8BBA\u8BED\xB7\u4E3A\u653F" },
  { text: "\u5FB7\u4E0D\u5B64\uFF0C\u5FC5\u6709\u90BB", source: "\u8BBA\u8BED\xB7\u91CC\u4EC1" },
  { text: "\u541B\u5B50\u6B32\u8BB7\u4E8E\u8A00\u800C\u654F\u4E8E\u884C", source: "\u8BBA\u8BED\xB7\u91CC\u4EC1" },
  { text: "\u654F\u800C\u597D\u5B66\uFF0C\u4E0D\u803B\u4E0B\u95EE", source: "\u8BBA\u8BED\xB7\u516C\u51B6\u957F" },
  { text: "\u4E09\u601D\u800C\u540E\u884C", source: "\u8BBA\u8BED\xB7\u516C\u51B6\u957F" },
  { text: "\u542C\u5176\u8A00\u800C\u89C2\u5176\u884C", source: "\u8BBA\u8BED\xB7\u516C\u51B6\u957F" },
  { text: "\u8FC7\u72B9\u4E0D\u53CA", source: "\u8BBA\u8BED\xB7\u5148\u8FDB" },
  { text: "\u540D\u4E0D\u6B63\uFF0C\u5219\u8A00\u4E0D\u987A", source: "\u8BBA\u8BED\xB7\u5B50\u8DEF" },
  { text: "\u8A00\u5FC5\u4FE1\uFF0C\u884C\u5FC5\u679C", source: "\u8BBA\u8BED\xB7\u5B50\u8DEF" },
  { text: "\u5176\u8EAB\u6B63\uFF0C\u4E0D\u4EE4\u800C\u884C\uFF1B\u5176\u8EAB\u4E0D\u6B63\uFF0C\u867D\u4EE4\u4E0D\u4ECE", source: "\u8BBA\u8BED\xB7\u5B50\u8DEF" },
  { text: "\u541B\u5B50\u548C\u800C\u4E0D\u540C", source: "\u8BBA\u8BED\xB7\u5B50\u8DEF" },
  { text: "\u541B\u5B50\u6C42\u8BF8\u5DF1\uFF0C\u5C0F\u4EBA\u6C42\u8BF8\u4EBA", source: "\u8BBA\u8BED\xB7\u536B\u7075\u516C" },
  { text: "\u5C0F\u4E0D\u5FCD\u5219\u4E71\u5927\u8C0B", source: "\u8BBA\u8BED\xB7\u536B\u7075\u516C" },
  { text: "\u8FC7\u800C\u4E0D\u6539\uFF0C\u662F\u8C13\u8FC7\u77E3", source: "\u8BBA\u8BED\xB7\u536B\u7075\u516C" },
  { text: "\u5F53\u4EC1\uFF0C\u4E0D\u8BA9\u4E8E\u5E08", source: "\u8BBA\u8BED\xB7\u536B\u7075\u516C" },
  { text: "\u56DB\u6D77\u4E4B\u5185\uFF0C\u7686\u5144\u5F1F\u4E5F", source: "\u8BBA\u8BED\xB7\u989C\u6E0A" },
  { text: "\u4E0D\u5728\u5176\u4F4D\uFF0C\u4E0D\u8C0B\u5176\u653F", source: "\u8BBA\u8BED\xB7\u6CF0\u4F2F" },
  { text: "\u5F80\u8005\u4E0D\u53EF\u8C0F\uFF0C\u6765\u8005\u72B9\u53EF\u8FFD", source: "\u8BBA\u8BED\xB7\u5FAE\u5B50" },
  { text: "\u4E0D\u60A3\u4EBA\u4E4B\u4E0D\u5DF1\u77E5\uFF0C\u60A3\u4E0D\u77E5\u4EBA\u4E5F", source: "\u8BBA\u8BED\xB7\u5B66\u800C" },
  { text: "\u6210\u4E8B\u4E0D\u8BF4\uFF0C\u9042\u4E8B\u4E0D\u8C0F\uFF0C\u65E2\u5F80\u4E0D\u548E", source: "\u8BBA\u8BED\xB7\u516B\u4F7E" },
  // —— 道德经 ——
  { text: "\u5343\u91CC\u4E4B\u884C\uFF0C\u59CB\u4E8E\u8DB3\u4E0B", source: "\u9053\u5FB7\u7ECF" },
  { text: "\u5408\u62B1\u4E4B\u6728\uFF0C\u751F\u4E8E\u6BEB\u672B", source: "\u9053\u5FB7\u7ECF" },
  { text: "\u5929\u4E0B\u96BE\u4E8B\uFF0C\u5FC5\u4F5C\u4E8E\u6613\uFF1B\u5929\u4E0B\u5927\u4E8B\uFF0C\u5FC5\u4F5C\u4E8E\u7EC6", source: "\u9053\u5FB7\u7ECF" },
  { text: "\u77E5\u4EBA\u8005\u667A\uFF0C\u81EA\u77E5\u8005\u660E", source: "\u9053\u5FB7\u7ECF" },
  { text: "\u4E0A\u5584\u82E5\u6C34\uFF0C\u6C34\u5584\u5229\u4E07\u7269\u800C\u4E0D\u4E89", source: "\u9053\u5FB7\u7ECF" },
  { text: "\u7978\u516E\u798F\u4E4B\u6240\u501A\uFF0C\u798F\u516E\u7978\u4E4B\u6240\u4F0F", source: "\u9053\u5FB7\u7ECF" },
  { text: "\u77E5\u8DB3\u4E0D\u8FB1\uFF0C\u77E5\u6B62\u4E0D\u6B86", source: "\u9053\u5FB7\u7ECF" },
  { text: "\u591A\u8A00\u6570\u7A77\uFF0C\u4E0D\u5982\u5B88\u4E2D", source: "\u9053\u5FB7\u7ECF" },
  { text: "\u5927\u5DE7\u82E5\u62D9\uFF0C\u5927\u8FA9\u82E5\u8BB7", source: "\u9053\u5FB7\u7ECF" },
  { text: "\u89C1\u7D20\u62B1\u6734\uFF0C\u5C11\u79C1\u5BE1\u6B32", source: "\u9053\u5FB7\u7ECF" },
  { text: "\u80DC\u4EBA\u8005\u6709\u529B\uFF0C\u81EA\u80DC\u8005\u5F3A", source: "\u9053\u5FB7\u7ECF" },
  { text: "\u56FE\u96BE\u4E8E\u5176\u6613\uFF0C\u4E3A\u5927\u4E8E\u5176\u7EC6", source: "\u9053\u5FB7\u7ECF" },
  { text: "\u614E\u7EC8\u5982\u59CB\uFF0C\u5219\u65E0\u8D25\u4E8B", source: "\u9053\u5FB7\u7ECF" },
  { text: "\u592B\u552F\u4E0D\u4E89\uFF0C\u6545\u5929\u4E0B\u83AB\u80FD\u4E0E\u4E4B\u4E89", source: "\u9053\u5FB7\u7ECF" },
  { text: "\u529F\u9042\u8EAB\u9000\uFF0C\u5929\u4E4B\u9053\u4E5F", source: "\u9053\u5FB7\u7ECF" },
  { text: "\u5927\u65B9\u65E0\u9685\uFF0C\u5927\u5668\u665A\u6210", source: "\u9053\u5FB7\u7ECF" },
  { text: "\u8F7B\u8BFA\u5FC5\u5BE1\u4FE1\uFF0C\u591A\u6613\u5FC5\u591A\u96BE", source: "\u9053\u5FB7\u7ECF" },
  { text: "\u5929\u7F51\u6062\u6062\uFF0C\u758F\u800C\u4E0D\u5931", source: "\u9053\u5FB7\u7ECF" },
  { text: "\u5927\u97F3\u5E0C\u58F0\uFF0C\u5927\u8C61\u65E0\u5F62", source: "\u9053\u5FB7\u7ECF" },
  { text: "\u4E3A\u5B66\u65E5\u76CA\uFF0C\u4E3A\u9053\u65E5\u635F", source: "\u9053\u5FB7\u7ECF" },
  { text: "\u77E5\u8DB3\u8005\u5BCC\uFF0C\u5F3A\u884C\u8005\u6709\u5FD7", source: "\u9053\u5FB7\u7ECF" },
  // —— 孟子 ——
  { text: "\u5BCC\u8D35\u4E0D\u80FD\u6DEB\uFF0C\u8D2B\u8D31\u4E0D\u80FD\u79FB\uFF0C\u5A01\u6B66\u4E0D\u80FD\u5C48", source: "\u5B5F\u5B50\xB7\u6ED5\u6587\u516C\u4E0B" },
  { text: "\u5929\u65F6\u4E0D\u5982\u5730\u5229\uFF0C\u5730\u5229\u4E0D\u5982\u4EBA\u548C", source: "\u5B5F\u5B50\xB7\u516C\u5B59\u4E11\u4E0B" },
  { text: "\u5F97\u9053\u8005\u591A\u52A9\uFF0C\u5931\u9053\u8005\u5BE1\u52A9", source: "\u5B5F\u5B50\xB7\u516C\u5B59\u4E11\u4E0B" },
  { text: "\u751F\u4E8E\u5FE7\u60A3\uFF0C\u6B7B\u4E8E\u5B89\u4E50", source: "\u5B5F\u5B50\xB7\u544A\u5B50\u4E0B" },
  { text: "\u8001\u543E\u8001\uFF0C\u4EE5\u53CA\u4EBA\u4E4B\u8001", source: "\u5B5F\u5B50\xB7\u6881\u60E0\u738B\u4E0A" },
  { text: "\u5C3D\u4FE1\u4E66\uFF0C\u5219\u4E0D\u5982\u65E0\u4E66", source: "\u5B5F\u5B50\xB7\u5C3D\u5FC3\u4E0B" },
  { text: "\u7231\u4EBA\u8005\uFF0C\u4EBA\u6052\u7231\u4E4B\uFF1B\u656C\u4EBA\u8005\uFF0C\u4EBA\u6052\u656C\u4E4B", source: "\u5B5F\u5B50\xB7\u79BB\u5A04\u4E0B" },
  { text: "\u4E0D\u4EE5\u89C4\u77E9\uFF0C\u4E0D\u80FD\u6210\u65B9\u5706", source: "\u5B5F\u5B50\xB7\u79BB\u5A04\u4E0A" },
  // —— 诗经 ——
  { text: "\u9761\u4E0D\u6709\u521D\uFF0C\u9C9C\u514B\u6709\u7EC8", source: "\u8BD7\u7ECF\xB7\u5927\u96C5\xB7\u8361" },
  { text: "\u5982\u5207\u5982\u78CB\uFF0C\u5982\u7422\u5982\u78E8", source: "\u8BD7\u7ECF\xB7\u536B\u98CE\xB7\u6DC7\u5965" },
  { text: "\u9AD8\u5C71\u4EF0\u6B62\uFF0C\u666F\u884C\u884C\u6B62", source: "\u8BD7\u7ECF\xB7\u5C0F\u96C5\xB7\u8F66\u821D" },
  { text: "\u6218\u6218\u5162\u5162\uFF0C\u5982\u4E34\u6DF1\u6E0A\uFF0C\u5982\u5C65\u8584\u51B0", source: "\u8BD7\u7ECF\xB7\u5C0F\u96C5\xB7\u5C0F\u65FB" },
  { text: "\u5B83\u5C71\u4E4B\u77F3\uFF0C\u53EF\u4EE5\u653B\u7389", source: "\u8BD7\u7ECF\xB7\u5C0F\u96C5\xB7\u9E64\u9E23" },
  // —— 尚书 / 左传 / 国语 / 礼记 / 吕氏春秋 / 韩非子 / 商君书 / 汉书 ——
  { text: "\u4E3A\u5C71\u4E5D\u4EDE\uFF0C\u529F\u4E8F\u4E00\u7BD1", source: "\u5C1A\u4E66\xB7\u65C5\u7352" },
  { text: "\u73A9\u4EBA\u4E27\u5FB7\uFF0C\u73A9\u7269\u4E27\u5FD7", source: "\u5C1A\u4E66\xB7\u65C5\u7352" },
  { text: "\u6EE1\u62DB\u635F\uFF0C\u8C26\u53D7\u76CA", source: "\u5C1A\u4E66\xB7\u5927\u79B9\u8C1F" },
  { text: "\u4EBA\u8C01\u65E0\u8FC7\uFF0C\u8FC7\u800C\u80FD\u6539\uFF0C\u5584\u83AB\u5927\u7109", source: "\u5DE6\u4F20\xB7\u5BA3\u516C\u4E8C\u5E74" },
  { text: "\u8A00\u4E4B\u65E0\u6587\uFF0C\u884C\u800C\u4E0D\u8FDC", source: "\u5DE6\u4F20\xB7\u8944\u516C\u4E8C\u5341\u4E94\u5E74" },
  { text: "\u76AE\u4E4B\u4E0D\u5B58\uFF0C\u6BDB\u5C06\u7109\u9644", source: "\u5DE6\u4F20\xB7\u50D6\u516C\u5341\u56DB\u5E74" },
  { text: "\u5C45\u5B89\u601D\u5371\uFF0C\u601D\u5219\u6709\u5907", source: "\u5DE6\u4F20\xB7\u8944\u516C\u5341\u4E00\u5E74" },
  { text: "\u4ECE\u5584\u5982\u767B\uFF0C\u4ECE\u6076\u5982\u5D29", source: "\u56FD\u8BED\xB7\u5468\u8BED\u4E0B" },
  { text: "\u6D41\u6C34\u4E0D\u8150\uFF0C\u6237\u67A2\u4E0D\u8839", source: "\u5415\u6C0F\u6625\u79CB\xB7\u5C3D\u6570" },
  { text: "\u5BDF\u5DF1\u53EF\u4EE5\u77E5\u4EBA\uFF0C\u5BDF\u4ECA\u53EF\u4EE5\u77E5\u53E4", source: "\u5415\u6C0F\u6625\u79CB\xB7\u5BDF\u4ECA" },
  { text: "\u5343\u91CC\u4E4B\u5824\uFF0C\u6E83\u4E8E\u8681\u7A74", source: "\u97E9\u975E\u5B50\xB7\u55BB\u8001" },
  { text: "\u4E8B\u4EE5\u5BC6\u6210\uFF0C\u8BED\u4EE5\u6CC4\u8D25", source: "\u97E9\u975E\u5B50\xB7\u8BF4\u96BE" },
  { text: "\u7591\u884C\u65E0\u6210\uFF0C\u7591\u4E8B\u65E0\u529F", source: "\u5546\u541B\u4E66\xB7\u66F4\u6CD5" },
  { text: "\u6C34\u81F3\u6E05\u5219\u65E0\u9C7C\uFF0C\u4EBA\u81F3\u5BDF\u5219\u65E0\u5F92", source: "\u6C49\u4E66\xB7\u4E1C\u65B9\u6714\u4F20" },
  { text: "\u5DEE\u82E5\u6BEB\u5398\uFF0C\u7F2A\u4EE5\u5343\u91CC", source: "\u793C\u8BB0\xB7\u7ECF\u89E3" },
  { text: "\u535A\u5B66\u4E4B\uFF0C\u5BA1\u95EE\u4E4B\uFF0C\u614E\u601D\u4E4B\uFF0C\u660E\u8FA8\u4E4B\uFF0C\u7B03\u884C\u4E4B", source: "\u793C\u8BB0\xB7\u4E2D\u5EB8" },
  { text: "\u51E1\u4E8B\u8C6B\u5219\u7ACB\uFF0C\u4E0D\u8C6B\u5219\u5E9F", source: "\u793C\u8BB0\xB7\u4E2D\u5EB8" },
  { text: "\u7389\u4E0D\u7422\uFF0C\u4E0D\u6210\u5668\uFF1B\u4EBA\u4E0D\u5B66\uFF0C\u4E0D\u77E5\u9053", source: "\u793C\u8BB0\xB7\u5B66\u8BB0" },
  { text: "\u72EC\u5B66\u800C\u65E0\u53CB\uFF0C\u5219\u5B64\u964B\u800C\u5BE1\u95FB", source: "\u793C\u8BB0\xB7\u5B66\u8BB0" },
  { text: "\u6559\u5B66\u76F8\u957F", source: "\u793C\u8BB0\xB7\u5B66\u8BB0" },
  { text: "\u4E00\u5F20\u4E00\u5F1B\uFF0C\u6587\u6B66\u4E4B\u9053", source: "\u793C\u8BB0\xB7\u6742\u8BB0\u4E0B" },
  { text: "\u77E5\u6B62\u800C\u540E\u6709\u5B9A\uFF0C\u5B9A\u800C\u540E\u80FD\u9759", source: "\u793C\u8BB0\xB7\u5927\u5B66" },
  { text: "\u5BCC\u6DA6\u5C4B\uFF0C\u5FB7\u6DA6\u8EAB", source: "\u793C\u8BB0\xB7\u5927\u5B66" },
  { text: "\u82DF\u65E5\u65B0\uFF0C\u65E5\u65E5\u65B0\uFF0C\u53C8\u65E5\u65B0", source: "\u793C\u8BB0\xB7\u5927\u5B66" },
  { text: "\u5927\u9053\u4E4B\u884C\u4E5F\uFF0C\u5929\u4E0B\u4E3A\u516C", source: "\u793C\u8BB0\xB7\u793C\u8FD0" },
  // —— 荀子 / 庄子 ——
  { text: "\u9532\u800C\u4E0D\u820D\uFF0C\u91D1\u77F3\u53EF\u9542", source: "\u8340\u5B50\xB7\u529D\u5B66" },
  { text: "\u4E0D\u79EF\u8DEC\u6B65\uFF0C\u65E0\u4EE5\u81F3\u5343\u91CC", source: "\u8340\u5B50\xB7\u529D\u5B66" },
  { text: "\u79EF\u571F\u6210\u5C71\uFF0C\u98CE\u96E8\u5174\u7109\uFF1B\u79EF\u6C34\u6210\u6E0A\uFF0C\u86DF\u9F99\u751F\u7109", source: "\u8340\u5B50\xB7\u529D\u5B66" },
  { text: "\u9752\uFF0C\u53D6\u4E4B\u4E8E\u84DD\uFF0C\u800C\u9752\u4E8E\u84DD", source: "\u8340\u5B50\xB7\u529D\u5B66" },
  { text: "\u84EC\u751F\u9EBB\u4E2D\uFF0C\u4E0D\u6276\u800C\u76F4", source: "\u8340\u5B50\xB7\u529D\u5B66" },
  { text: "\u5C81\u4E0D\u5BD2\uFF0C\u65E0\u4EE5\u77E5\u677E\u67CF\uFF1B\u4E8B\u4E0D\u96BE\uFF0C\u65E0\u4EE5\u77E5\u541B\u5B50", source: "\u8340\u5B50\xB7\u5927\u7565" },
  { text: "\u975E\u6211\u800C\u5F53\u8005\uFF0C\u543E\u5E08\u4E5F\uFF1B\u662F\u6211\u800C\u5F53\u8005\uFF0C\u543E\u53CB\u4E5F", source: "\u8340\u5B50\xB7\u4FEE\u8EAB" },
  { text: "\u541B\u5B50\u4E4B\u4EA4\u6DE1\u82E5\u6C34\uFF0C\u5C0F\u4EBA\u4E4B\u4EA4\u7518\u82E5\u91B4", source: "\u5E84\u5B50\xB7\u5C71\u6728" },
  { text: "\u543E\u751F\u4E5F\u6709\u6DAF\uFF0C\u800C\u77E5\u4E5F\u65E0\u6DAF", source: "\u5E84\u5B50\xB7\u517B\u751F\u4E3B" },
  { text: "\u81F3\u4EBA\u65E0\u5DF1\uFF0C\u795E\u4EBA\u65E0\u529F\uFF0C\u5723\u4EBA\u65E0\u540D", source: "\u5E84\u5B50\xB7\u900D\u9065\u6E38" },
  // —— 周易 ——
  { text: "\u5929\u884C\u5065\uFF0C\u541B\u5B50\u4EE5\u81EA\u5F3A\u4E0D\u606F", source: "\u5468\u6613\xB7\u4E7E" },
  { text: "\u5730\u52BF\u5764\uFF0C\u541B\u5B50\u4EE5\u539A\u5FB7\u8F7D\u7269", source: "\u5468\u6613\xB7\u5764" },
  { text: "\u541B\u5B50\u85CF\u5668\u4E8E\u8EAB\uFF0C\u5F85\u65F6\u800C\u52A8", source: "\u5468\u6613\xB7\u7CFB\u8F9E" },
  { text: "\u79EF\u5584\u4E4B\u5BB6\uFF0C\u5FC5\u6709\u4F59\u5E86", source: "\u5468\u6613\xB7\u5764\xB7\u6587\u8A00" },
  { text: "\u7A77\u5219\u53D8\uFF0C\u53D8\u5219\u901A\uFF0C\u901A\u5219\u4E45", source: "\u5468\u6613\xB7\u7CFB\u8F9E" },
  { text: "\u540C\u58F0\u76F8\u5E94\uFF0C\u540C\u6C14\u76F8\u6C42", source: "\u5468\u6613\xB7\u4E7E\xB7\u6587\u8A00" },
  { text: "\u8C26\u8C26\u541B\u5B50\uFF0C\u5351\u4EE5\u81EA\u7267", source: "\u5468\u6613\xB7\u8C26" },
  { text: "\u89C1\u5584\u5219\u8FC1\uFF0C\u6709\u8FC7\u5219\u6539", source: "\u5468\u6613\xB7\u76CA" },
  { text: "\u4E8C\u4EBA\u540C\u5FC3\uFF0C\u5176\u5229\u65AD\u91D1", source: "\u5468\u6613\xB7\u7CFB\u8F9E\u4E0A" },
  { text: "\u65B9\u4EE5\u7C7B\u805A\uFF0C\u7269\u4EE5\u7FA4\u5206", source: "\u5468\u6613\xB7\u7CFB\u8F9E\u4E0A" },
  // —— 史记 / 管子 / 战国策 / 李斯 ——
  { text: "\u4ED3\u5EEA\u5B9E\u800C\u77E5\u793C\u8282\uFF0C\u8863\u98DF\u8DB3\u800C\u77E5\u8363\u8FB1", source: "\u7BA1\u5B50\xB7\u7267\u6C11" },
  { text: "\u6843\u674E\u4E0D\u8A00\uFF0C\u4E0B\u81EA\u6210\u8E4A", source: "\u53F2\u8BB0\xB7\u674E\u5C06\u519B\u5217\u4F20" },
  { text: "\u667A\u8005\u5343\u8651\uFF0C\u5FC5\u6709\u4E00\u5931\uFF1B\u611A\u8005\u5343\u8651\uFF0C\u5FC5\u6709\u4E00\u5F97", source: "\u53F2\u8BB0\xB7\u6DEE\u9634\u4FAF\u5217\u4F20" },
  { text: "\u8FD0\u7B79\u5E37\u5E44\u4E4B\u4E2D\uFF0C\u51B3\u80DC\u5343\u91CC\u4E4B\u5916", source: "\u53F2\u8BB0\xB7\u9AD8\u7956\u672C\u7EAA" },
  { text: "\u71D5\u96C0\u5B89\u77E5\u9E3F\u9E44\u4E4B\u5FD7", source: "\u53F2\u8BB0\xB7\u9648\u6D89\u4E16\u5BB6" },
  { text: "\u4E0D\u9E23\u5219\u5DF2\uFF0C\u4E00\u9E23\u60CA\u4EBA", source: "\u53F2\u8BB0\xB7\u6ED1\u7A3D\u5217\u4F20" },
  { text: "\u541B\u5B50\u76DB\u5FB7\uFF0C\u5BB9\u8C8C\u82E5\u611A", source: "\u53F2\u8BB0\xB7\u8001\u5B50\u97E9\u975E\u5217\u4F20" },
  { text: "\u524D\u4E8B\u4E0D\u5FD8\uFF0C\u540E\u4E8B\u4E4B\u5E08", source: "\u6218\u56FD\u7B56\xB7\u8D75\u7B56" },
  { text: "\u4EA1\u7F8A\u800C\u8865\u7262\uFF0C\u672A\u4E3A\u8FDF\u4E5F", source: "\u6218\u56FD\u7B56\xB7\u695A\u7B56" },
  { text: "\u884C\u767E\u91CC\u8005\u534A\u4E5D\u5341", source: "\u6218\u56FD\u7B56\xB7\u79E6\u7B56" },
  { text: "\u6CF0\u5C71\u4E0D\u8BA9\u571F\u58E4\uFF0C\u6545\u80FD\u6210\u5176\u5927", source: "\u674E\u65AF\xB7\u8C0F\u9010\u5BA2\u4E66" },
  { text: "\u6CB3\u6D77\u4E0D\u62E9\u7EC6\u6D41\uFF0C\u6545\u80FD\u5C31\u5176\u6DF1", source: "\u674E\u65AF\xB7\u8C0F\u9010\u5BA2\u4E66" },
  // —— 汉魏六朝 ——
  { text: "\u5C11\u58EE\u4E0D\u52AA\u529B\uFF0C\u8001\u5927\u5F92\u4F24\u60B2", source: "\u6C49\u4E50\u5E9C\xB7\u957F\u6B4C\u884C" },
  { text: "\u5931\u4E4B\u4E1C\u9685\uFF0C\u6536\u4E4B\u6851\u6986", source: "\u540E\u6C49\u4E66\xB7\u51AF\u5F02\u4F20" },
  { text: "\u7CBE\u8BDA\u6240\u81F3\uFF0C\u91D1\u77F3\u4E3A\u5F00", source: "\u540E\u6C49\u4E66\xB7\u5E7F\u9675\u601D\u738B\u8346\u4F20" },
  { text: "\u6709\u5FD7\u8005\u4E8B\u7ADF\u6210", source: "\u540E\u6C49\u4E66\xB7\u803F\u5F07\u4F20" },
  { text: "\u4E0D\u621A\u621A\u4E8E\u8D2B\u8D31\uFF0C\u4E0D\u6C72\u6C72\u4E8E\u5BCC\u8D35", source: "\u9676\u6E0A\u660E\xB7\u4E94\u67F3\u5148\u751F\u4F20" },
  { text: "\u76DB\u5E74\u4E0D\u91CD\u6765\uFF0C\u4E00\u65E5\u96BE\u518D\u6668", source: "\u9676\u6E0A\u660E\xB7\u6742\u8BD7" },
  { text: "\u597D\u8BFB\u4E66\uFF0C\u4E0D\u6C42\u751A\u89E3\uFF1B\u6BCF\u6709\u4F1A\u610F\uFF0C\u4FBF\u6B23\u7136\u5FD8\u98DF", source: "\u9676\u6E0A\u660E\xB7\u4E94\u67F3\u5148\u751F\u4F20" },
  { text: "\u4E08\u592B\u5FD7\u56DB\u6D77\uFF0C\u4E07\u91CC\u72B9\u6BD4\u90BB", source: "\u66F9\u690D\xB7\u8D60\u767D\u9A6C\u738B\u5F6A" },
  { text: "\u8001\u9AA5\u4F0F\u67A5\uFF0C\u5FD7\u5728\u5343\u91CC", source: "\u66F9\u64CD\xB7\u9F9F\u867D\u5BFF" },
  { text: "\u5C71\u4E0D\u538C\u9AD8\uFF0C\u6D77\u4E0D\u538C\u6DF1", source: "\u66F9\u64CD\xB7\u77ED\u6B4C\u884C" },
  { text: "\u8FD1\u6731\u8005\u8D64\uFF0C\u8FD1\u58A8\u8005\u9ED1", source: "\u5085\u7384\xB7\u592A\u5B50\u5C11\u5085\u7BB4" },
  { text: "\u8BFB\u4E66\u767E\u904D\uFF0C\u5176\u4E49\u81EA\u89C1", source: "\u4E09\u56FD\u5FD7\xB7\u9B4F\u5FD7\xB7\u8463\u9047\u4F20\u6CE8" },
  { text: "\u52FF\u4EE5\u6076\u5C0F\u800C\u4E3A\u4E4B\uFF0C\u52FF\u4EE5\u5584\u5C0F\u800C\u4E0D\u4E3A", source: "\u4E09\u56FD\u5FD7\xB7\u5148\u4E3B\u4F20\u6CE8" },
  // —— 唐 / 宋 ——
  { text: "\u517C\u542C\u5219\u660E\uFF0C\u504F\u4FE1\u5219\u6697", source: "\u8D44\u6CBB\u901A\u9274\xB7\u5510\u7EAA" },
  { text: "\u75BE\u98CE\u77E5\u52B2\u8349\uFF0C\u677F\u8361\u8BC6\u8BDA\u81E3", source: "\u5510\xB7\u674E\u4E16\u6C11\xB7\u8D50\u8427\u7440" },
  { text: "\u5343\u6DD8\u4E07\u6F09\u867D\u8F9B\u82E6\uFF0C\u5439\u5C3D\u72C2\u6C99\u59CB\u5230\u91D1", source: "\u5218\u79B9\u9521\xB7\u6D6A\u6DD8\u6C99" },
  { text: "\u957F\u98CE\u7834\u6D6A\u4F1A\u6709\u65F6\uFF0C\u76F4\u6302\u4E91\u5E06\u6D4E\u6CA7\u6D77", source: "\u674E\u767D\xB7\u884C\u8DEF\u96BE" },
  { text: "\u5929\u751F\u6211\u6750\u5FC5\u6709\u7528\uFF0C\u5343\u91D1\u6563\u5C3D\u8FD8\u590D\u6765", source: "\u674E\u767D\xB7\u5C06\u8FDB\u9152" },
  { text: "\u4F1A\u5F53\u51CC\u7EDD\u9876\uFF0C\u4E00\u89C8\u4F17\u5C71\u5C0F", source: "\u675C\u752B\xB7\u671B\u5CB3" },
  { text: "\u5C45\u9AD8\u58F0\u81EA\u8FDC\uFF0C\u975E\u662F\u85C9\u79CB\u98CE", source: "\u865E\u4E16\u5357\xB7\u8749" },
  { text: "\u4E1A\u7CBE\u4E8E\u52E4\uFF0C\u8352\u4E8E\u5B09\uFF1B\u884C\u6210\u4E8E\u601D\uFF0C\u6BC1\u4E8E\u968F", source: "\u97E9\u6108\xB7\u8FDB\u5B66\u89E3" },
  { text: "\u4E16\u6709\u4F2F\u4E50\uFF0C\u7136\u540E\u6709\u5343\u91CC\u9A6C", source: "\u97E9\u6108\xB7\u9A6C\u8BF4" },
  { text: "\u7531\u4FED\u5165\u5962\u6613\uFF0C\u7531\u5962\u5165\u4FED\u96BE", source: "\u53F8\u9A6C\u5149\xB7\u8BAD\u4FED\u793A\u5EB7" },
  { text: "\u5FE7\u52B3\u53EF\u4EE5\u5174\u56FD\uFF0C\u9038\u8C6B\u53EF\u4EE5\u4EA1\u8EAB", source: "\u6B27\u9633\u4FEE\xB7\u4F36\u5B98\u4F20\u5E8F" },
  { text: "\u7978\u60A3\u5E38\u79EF\u4E8E\u5FFD\u5FAE\uFF0C\u800C\u667A\u52C7\u591A\u56F0\u4E8E\u6240\u6EBA", source: "\u6B27\u9633\u4FEE\xB7\u4F36\u5B98\u4F20\u5E8F" },
  { text: "\u7EB8\u4E0A\u5F97\u6765\u7EC8\u89C9\u6D45\uFF0C\u7EDD\u77E5\u6B64\u4E8B\u8981\u8EAC\u884C", source: "\u9646\u6E38\xB7\u51AC\u591C\u8BFB\u4E66\u793A\u5B50\u807F" },
  { text: "\u95EE\u6E20\u90A3\u5F97\u6E05\u5982\u8BB8\uFF0C\u4E3A\u6709\u6E90\u5934\u6D3B\u6C34\u6765", source: "\u6731\u71B9\xB7\u89C2\u4E66\u6709\u611F" },
  { text: "\u4E0D\u8BC6\u5E90\u5C71\u771F\u9762\u76EE\uFF0C\u53EA\u7F18\u8EAB\u5728\u6B64\u5C71\u4E2D", source: "\u82CF\u8F7C\xB7\u9898\u897F\u6797\u58C1" },
  { text: "\u535A\u89C2\u800C\u7EA6\u53D6\uFF0C\u539A\u79EF\u800C\u8584\u53D1", source: "\u82CF\u8F7C\xB7\u7A3C\u8BF4\u9001\u5F20\u7425" },
  // —— 宋以后 / 明清 ——
  { text: "\u64CD\u5343\u66F2\u800C\u540E\u6653\u58F0\uFF0C\u89C2\u5343\u5251\u800C\u540E\u8BC6\u5668", source: "\u5218\u52F0\xB7\u6587\u5FC3\u96D5\u9F99\xB7\u77E5\u97F3" },
  { text: "\u7EF3\u952F\u6728\u65AD\uFF0C\u6C34\u6EF4\u77F3\u7A7F", source: "\u5B8B\xB7\u7F57\u5927\u7ECF\xB7\u9E64\u6797\u7389\u9732" },
  { text: "\u77E5\u8005\u884C\u4E4B\u59CB\uFF0C\u884C\u8005\u77E5\u4E4B\u6210", source: "\u738B\u9633\u660E\xB7\u4F20\u4E60\u5F55" },
  { text: "\u5FD7\u5F53\u5B58\u9AD8\u8FDC", source: "\u8BF8\u845B\u4EAE\xB7\u8BEB\u5916\u751F\u4E66" },
  { text: "\u9759\u4EE5\u4FEE\u8EAB\uFF0C\u4FED\u4EE5\u517B\u5FB7", source: "\u8BF8\u845B\u4EAE\xB7\u8BEB\u5B50\u4E66" },
  { text: "\u975E\u6DE1\u6CCA\u65E0\u4EE5\u660E\u5FD7\uFF0C\u975E\u5B81\u9759\u65E0\u4EE5\u81F4\u8FDC", source: "\u8BF8\u845B\u4EAE\xB7\u8BEB\u5B50\u4E66" },
  { text: "\u660E\u65E5\u590D\u660E\u65E5\uFF0C\u660E\u65E5\u4F55\u5176\u591A", source: "\u6587\u5609\xB7\u660E\u65E5\u6B4C" },
  { text: "\u5B9D\u5251\u950B\u4ECE\u78E8\u783A\u51FA\uFF0C\u6885\u82B1\u9999\u81EA\u82E6\u5BD2\u6765", source: "\u8B66\u4E16\u8D24\u6587" },
  { text: "\u6D77\u7EB3\u767E\u5DDD\uFF0C\u6709\u5BB9\u4E43\u5927", source: "\u6797\u5219\u5F90\u81EA\u52C9\u8054" },
  { text: "\u5904\u4E16\u6212\u591A\u8A00\uFF0C\u8A00\u591A\u5FC5\u5931", source: "\u6731\u67CF\u5E90\xB7\u6CBB\u5BB6\u683C\u8A00" },
  { text: "\u4E00\u7CA5\u4E00\u996D\uFF0C\u5F53\u601D\u6765\u5904\u4E0D\u6613", source: "\u6731\u67CF\u5E90\xB7\u6CBB\u5BB6\u683C\u8A00" },
  { text: "\u5B9C\u672A\u96E8\u800C\u7EF8\u7F2A\uFF0C\u6BCB\u4E34\u6E34\u800C\u6398\u4E95", source: "\u6731\u67CF\u5E90\xB7\u6CBB\u5BB6\u683C\u8A00" },
  // —— 菜根谭 / 小窗幽记 ——
  { text: "\u5904\u4E16\u8BA9\u4E00\u6B65\u4E3A\u9AD8\uFF0C\u5F85\u4EBA\u5BBD\u4E00\u5206\u662F\u798F", source: "\u83DC\u6839\u8C2D" },
  { text: "\u5F84\u8DEF\u7A84\u5904\uFF0C\u7559\u4E00\u6B65\u4E0E\u4EBA\u884C", source: "\u83DC\u6839\u8C2D" },
  { text: "\u95F2\u65F6\u5403\u7D27\uFF0C\u5FD9\u91CC\u60A0\u95F2", source: "\u83DC\u6839\u8C2D" },
  { text: "\u5FC3\u4E0D\u53EF\u4E0D\u865A\uFF0C\u865A\u5219\u4E49\u7406\u6765\u5C45", source: "\u83DC\u6839\u8C2D" },
  { text: "\u4EA4\u53CB\u987B\u5E26\u4E09\u5206\u4FA0\u6C14\uFF0C\u505A\u4EBA\u8981\u5B58\u4E00\u70B9\u7D20\u5FC3", source: "\u83DC\u6839\u8C2D" },
  { text: "\u82B1\u770B\u534A\u5F00\uFF0C\u9152\u996E\u5FAE\u91BA", source: "\u83DC\u6839\u8C2D" },
  { text: "\u5C81\u6708\u672C\u957F\uFF0C\u800C\u5FD9\u8005\u81EA\u4FC3", source: "\u83DC\u6839\u8C2D" },
  { text: "\u5FC3\u4E8B\u5B9C\u660E\uFF0C\u624D\u534E\u987B\u97EB", source: "\u83DC\u6839\u8C2D" },
  { text: "\u6B32\u8DEF\u52FF\u67D3\uFF0C\u7406\u8DEF\u52FF\u9000", source: "\u83DC\u6839\u8C2D" },
  { text: "\u771F\u5473\u53EA\u662F\u6DE1\uFF0C\u81F3\u4EBA\u53EA\u662F\u5E38", source: "\u83DC\u6839\u8C2D" },
  { text: "\u5BA0\u8FB1\u4E0D\u60CA\uFF0C\u95F2\u770B\u5EAD\u524D\u82B1\u5F00\u82B1\u843D", source: "\u5C0F\u7A97\u5E7D\u8BB0" },
  { text: "\u53BB\u7559\u65E0\u610F\uFF0C\u6F2B\u968F\u5929\u5916\u4E91\u5377\u4E91\u8212", source: "\u5C0F\u7A97\u5E7D\u8BB0" },
  { text: "\u95ED\u95E8\u5373\u662F\u6DF1\u5C71\uFF0C\u8BFB\u4E66\u968F\u5904\u51C0\u571F", source: "\u5C0F\u7A97\u5E7D\u8BB0" }
];
var QUOTE_COUNT = QUOTES.length;
function hashDate(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
function dailyQuote(date) {
  return QUOTES[hashDate(date) % QUOTES.length];
}

// src/fortune-daily.ts
function hashSeed(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
function mulberry32(seed) {
  let state = seed >>> 0;
  return () => {
    state = state + 1831565813 | 0;
    let t = state;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
var ZHIXING_LUCK = {
  \u9664: 1,
  \u5371: 1,
  \u5B9A: 1,
  \u6267: 1,
  \u6210: 1,
  \u5F00: 1,
  \u5EFA: 0,
  \u6EE1: 0,
  \u5E73: 0,
  \u6536: 0,
  \u7834: -1,
  \u95ED: -1
};
var RATINGS = ["", "\u4F4E\u8C03\u884C\u4E8B", "\u8C28\u614E\u4E3A\u4E0A", "\u5E73\u7A33", "\u987A\u9042", "\u5927\u5409"];
function dailyFortune(date, zodiac) {
  const almanac = buildAlmanac(date);
  const dateStr = almanac.date;
  const seed = hashSeed(`${dateStr}|${zodiac ?? "-"}`);
  const rand = mulberry32(seed);
  let score = 3;
  if (almanac.tianShenType === "\u9EC4\u9053") score += 2;
  if (almanac.tianShenLuck === "\u5409") score += 1;
  score += ZHIXING_LUCK[almanac.zhiXing] ?? 0;
  const clashed = zodiac !== void 0 && almanac.chongSha.zodiac === zodiac;
  if (clashed) score = 2;
  score += Math.round(rand() * 2 - 1) * 0.5;
  score = Math.min(5, Math.max(1, Math.round(score)));
  const advice = [];
  if (clashed) {
    advice.push(`\u4ECA\u65E5\u51B2${almanac.chongSha.zodiac}\uFF08\u715E${almanac.chongSha.sha}\uFF09\uFF0C\u5C5E${zodiac}\u8005\u5927\u4E8B\u52FF\u7528\uFF0C\u91CD\u8981\u5B89\u6392\u5C3D\u91CF\u907F\u5F00\u3002`);
  } else if (zodiac !== void 0) {
    advice.push(`\u4ECA\u65E5\u51B2${almanac.chongSha.zodiac}\uFF0C\u4E0E\u5C5E${zodiac}\u8005\u65E0\u51B2\u3002`);
  }
  if (almanac.yi.length > 0 && almanac.yi[0] !== "\u65E0") {
    advice.push(`\u4ECA\u65E5\u5B9C\uFF1A${almanac.yi.slice(0, 5).join("\u3001")}\u3002`);
  }
  if (almanac.ji.length > 0 && almanac.ji[0] !== "\u65E0") {
    advice.push(`\u4ECA\u65E5\u5FCC\uFF1A${almanac.ji.slice(0, 5).join("\u3001")}\u3002`);
  }
  const basis = {
    tianShen: almanac.tianShen,
    tianShenType: almanac.tianShenType,
    zhiXing: almanac.zhiXing,
    chongZodiac: almanac.chongSha.zodiac,
    sha: almanac.chongSha.sha
  };
  const summary = clashed ? `\u4ECA\u65E5${almanac.tianShenType}\uFF08${almanac.tianShen}\uFF09\uFF0C\u51B2${almanac.chongSha.zodiac}\u715E${almanac.chongSha.sha}\u2014\u2014\u5C5E${zodiacLabel(zodiac ?? "")}\u6B63\u649E\u51B2\u715E\uFF0C\u5B9C\u5B88\u4E0D\u5B9C\u653B\u3002` : `\u4ECA\u65E5${almanac.tianShenType}\uFF08${almanac.tianShen}\uFF09\u503C${almanac.zhiXing}\u65E5\uFF0C\u7EFC\u5408\u51B2\u715E\u4E0E\u5EFA\u9664\uFF0C${zodiac !== void 0 ? `\u5C5E${zodiacLabel(zodiac)}\u8005` : "\u6574\u4F53"}\u8FD0\u52BF${RATINGS[score]}\u3002`;
  return {
    mode: "daily",
    date: dateStr,
    ...zodiac !== void 0 ? { zodiac } : {},
    score,
    stars: "\u2605".repeat(score) + "\u2606".repeat(5 - score),
    rating: RATINGS[score],
    summary,
    advice,
    basis,
    seed,
    // 0.15.0：与打卡面同一句古语，供对话里引用原文与出处（不杜撰）。
    quote: dailyQuote(dateStr),
    disclaimer: DISCLAIMER
  };
}

// src/fortune-core.ts
function toSignOut(record) {
  const items = Object.entries(record.items ?? {}).map(([key, value]) => ({ key, value }));
  return {
    number: record.id,
    title: record.title,
    level: record.level ?? "",
    poem: (record.poem ?? "").split("\uFF0C"),
    gloss: record.gloss ?? "",
    xiang: record.xiang ?? "",
    items
  };
}
function pickSign(signs, question, seedInput) {
  let seed;
  if (seedInput !== void 0) {
    if (!Number.isInteger(seedInput) || seedInput < 0) {
      throw new Error("seed must be a non-negative integer");
    }
    seed = seedInput;
  } else {
    seed = (Date.now() ^ hashSeed(question ?? "")) >>> 0;
  }
  if (signs.length === 0) throw new Error("sign library is empty");
  const rand = mulberry32(seed);
  const index = Math.floor(rand() * signs.length);
  const bounded = Math.min(Math.max(index, 0), signs.length - 1);
  return { sign: toSignOut(signs[bounded]), seed };
}

// src/fortune.ts
var signsCache = void 0;
function loadSigns() {
  if (signsCache !== void 0) return signsCache;
  const dataUrl = new URL("../data/guanyin-100.json", import.meta.url);
  const raw = readFileSync(dataUrl, "utf8");
  const signs = JSON.parse(raw);
  if (!Array.isArray(signs) || signs.length !== 100) {
    throw new Error("fortune data file is corrupted: expected 100 signs");
  }
  signsCache = signs;
  return signs;
}
function drawLot(question, seedInput) {
  const { sign, seed } = pickSign(loadSigns(), question, seedInput);
  return {
    mode: "draw",
    sign,
    ...question !== void 0 && question.trim() !== "" ? { question } : {},
    seed,
    disclaimer: DISCLAIMER
  };
}
function fortuneDraw(mode, options = {}) {
  if (mode === "daily") {
    return dailyFortune(options.date, options.zodiac);
  }
  return drawLot(options.question, options.seed);
}

// src/calendar-core.ts
var CALENDAR_REPEATS = ["none", "yearly-solar", "yearly-lunar"];
var MAX_REMIND_BEFORE = 10080;
var MAX_EVENTS = 500;
var MAX_TITLE_LENGTH = 80;
var MAX_NOTE_LENGTH = 500;
function pad2(n) {
  return String(n).padStart(2, "0");
}
function isValidYmd(text) {
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text;
}
function isValidHm(text) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(text);
}
function normalizeEventInput(raw) {
  if (typeof raw !== "object" || raw === null) return { ok: false, message: "\u65E5\u7A0B\u6570\u636E\u683C\u5F0F\u4E0D\u6B63\u786E" };
  const record = raw;
  const title = typeof record.title === "string" ? record.title.trim() : "";
  if (title === "") return { ok: false, message: "\u8BF7\u586B\u5199\u65E5\u7A0B\u6807\u9898" };
  if (title.length > MAX_TITLE_LENGTH) return { ok: false, message: `\u6807\u9898\u6700\u591A ${MAX_TITLE_LENGTH} \u4E2A\u5B57` };
  const date = typeof record.date === "string" ? record.date.trim() : "";
  if (!isValidYmd(date)) return { ok: false, message: "\u65E5\u671F\u683C\u5F0F\u5E94\u4E3A YYYY-MM-DD" };
  let time;
  if (record.time !== void 0 && record.time !== null && record.time !== "") {
    if (typeof record.time !== "string" || !isValidHm(record.time.trim())) {
      return { ok: false, message: "\u65F6\u95F4\u683C\u5F0F\u5E94\u4E3A HH:mm\uFF0824 \u5C0F\u65F6\u5236\uFF09" };
    }
    time = record.time.trim();
  }
  const repeat = record.repeat === void 0 ? "none" : record.repeat;
  if (typeof repeat !== "string" || !CALENDAR_REPEATS.includes(repeat)) {
    return { ok: false, message: "\u91CD\u590D\u65B9\u5F0F\u4E0D\u652F\u6301" };
  }
  let lunarLeap;
  if (repeat === "yearly-lunar" && record.lunarLeap !== void 0 && record.lunarLeap !== null && record.lunarLeap !== "") {
    if (record.lunarLeap !== "same" && record.lunarLeap !== "skip") {
      return { ok: false, message: "\u95F0\u6708\u89C4\u5219\u4E0D\u652F\u6301\uFF08\u5E94\u4E3A same \u6216 skip\uFF09" };
    }
    if (record.lunarLeap === "skip") lunarLeap = "skip";
  }
  let remindBefore = 0;
  if (record.remindBefore !== void 0 && record.remindBefore !== null) {
    if (typeof record.remindBefore !== "number" || !Number.isInteger(record.remindBefore) || record.remindBefore < 0 || record.remindBefore > MAX_REMIND_BEFORE) {
      return { ok: false, message: `\u63D0\u524D\u63D0\u9192\u5206\u949F\u6570\u5E94\u4E3A 0-${MAX_REMIND_BEFORE} \u7684\u6574\u6570` };
    }
    remindBefore = record.remindBefore;
  }
  let note;
  if (record.note !== void 0 && record.note !== null) {
    if (typeof record.note !== "string") return { ok: false, message: "\u5907\u6CE8\u683C\u5F0F\u4E0D\u6B63\u786E" };
    const trimmed = record.note.trim();
    if (trimmed.length > MAX_NOTE_LENGTH) return { ok: false, message: `\u5907\u6CE8\u6700\u591A ${MAX_NOTE_LENGTH} \u4E2A\u5B57` };
    if (trimmed !== "") note = trimmed;
  }
  return {
    ok: true,
    value: {
      title,
      date,
      ...time !== void 0 ? { time } : {},
      repeat,
      ...lunarLeap !== void 0 ? { lunarLeap } : {},
      remindBefore,
      ...note !== void 0 ? { note } : {}
    }
  };
}
function normalizeStoredEvent(raw) {
  if (typeof raw !== "object" || raw === null) return null;
  const record = raw;
  if (typeof record.id !== "string" || record.id.trim() === "") return null;
  const parsed = normalizeEventInput(record);
  if (!parsed.ok) return null;
  return {
    id: record.id,
    ...parsed.value,
    createdAt: typeof record.createdAt === "string" && record.createdAt !== "" ? record.createdAt : (/* @__PURE__ */ new Date(0)).toISOString()
  };
}
function applyEventPatch(existing, patch) {
  if (typeof patch !== "object" || patch === null || Array.isArray(patch)) {
    return { ok: false, message: "\u4FEE\u6539\u5185\u5BB9\u683C\u5F0F\u4E0D\u6B63\u786E" };
  }
  const record = patch;
  const keys = ["title", "date", "time", "repeat", "lunarLeap", "remindBefore", "note"];
  if (!keys.some((key) => record[key] !== void 0)) {
    return { ok: false, message: "\u6CA1\u6709\u9700\u8981\u4FEE\u6539\u7684\u5B57\u6BB5\uFF08\u53EF\u6539 title/date/time/repeat/lunarLeap/remindBefore/note\uFF09" };
  }
  const merged = {
    title: record.title !== void 0 ? record.title : existing.title,
    date: record.date !== void 0 ? record.date : existing.date,
    repeat: record.repeat !== void 0 ? record.repeat : existing.repeat,
    remindBefore: record.remindBefore !== void 0 ? record.remindBefore : existing.remindBefore
  };
  if (record.lunarLeap !== void 0) {
    if (record.lunarLeap !== null && record.lunarLeap !== "") merged.lunarLeap = record.lunarLeap;
  } else if (existing.lunarLeap !== void 0) {
    merged.lunarLeap = existing.lunarLeap;
  }
  if (record.time !== void 0) {
    if (record.time !== null && record.time !== "") merged.time = record.time;
  } else if (existing.time !== void 0) {
    merged.time = existing.time;
  }
  if (record.note !== void 0) {
    if (record.note !== null && record.note !== "") merged.note = record.note;
  } else if (existing.note !== void 0) {
    merged.note = existing.note;
  }
  return normalizeEventInput(merged);
}
function repeatLabel(repeat) {
  return repeat === "yearly-solar" ? "\u6BCF\u5E74\u516C\u5386" : repeat === "yearly-lunar" ? "\u6BCF\u5E74\u519C\u5386" : "\u4E0D\u91CD\u590D";
}
function describeCalendarEvent(event) {
  const when = event.time !== void 0 ? `${event.date} ${event.time}` : `${event.date} \u5168\u5929`;
  const parts = [when, event.title];
  if (event.repeat !== "none") {
    let repeatText = repeatLabel(event.repeat);
    if (event.repeat === "yearly-lunar") {
      const md = lunarMonthDayOf(event.date);
      repeatText += `\uFF08\u519C\u5386${md.monthText}\u6708${md.dayText}${event.lunarLeap === "skip" ? "\uFF0C\u95F0\u6708\u8DF3\u8FC7" : ""}\uFF09`;
    }
    parts.push(repeatText);
  }
  parts.push(event.remindBefore > 0 ? `\u63D0\u524D ${event.remindBefore} \u5206\u949F\u63D0\u9192` : "\u51C6\u65F6\u63D0\u9192");
  if (event.note !== void 0) parts.push(`\u5907\u6CE8\uFF1A${event.note}`);
  return parts.join(" \xB7 ");
}
var lunarCache = /* @__PURE__ */ new Map();
function lunarMonthDayOf(date) {
  const cached = lunarCache.get(date);
  if (cached !== void 0) return cached;
  const solar = resolveSolar(date, "date");
  const lunar = solar.getLunar();
  const rawMonth = Number(lunar.getMonth());
  const value = {
    month: Math.abs(rawMonth),
    day: Number(lunar.getDay()),
    monthText: String(lunar.getMonthInChinese()),
    dayText: String(lunar.getDayInChinese()),
    isLeap: rawMonth < 0
  };
  if (lunarCache.size >= 1200) lunarCache.clear();
  lunarCache.set(date, value);
  return value;
}
function ymdPlusDays2(year, month, day, delta) {
  const d = new Date(Date.UTC(year, month - 1, day + delta));
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}
function ymdOfLocalDate(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}
function occurrenceDateTime(event, date) {
  const parts = date.split("-");
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  const time = event.time ?? "09:00";
  const hm = time.split(":");
  return new Date(year, month - 1, day, Number(hm[0]), Number(hm[1]), 0, 0);
}
function nextOccurrence(event, now) {
  const nowMs = now.getTime();
  if (event.repeat === "none") {
    const occurrence = occurrenceDateTime(event, event.date);
    return occurrence.getTime() >= nowMs ? occurrence : null;
  }
  if (event.repeat === "yearly-solar") {
    const monthDay = event.date.slice(5);
    for (let offset = 0; offset <= 3; offset++) {
      const year = now.getFullYear() + offset;
      const candidate = `${year}-${monthDay}`;
      if (!isValidYmd(candidate)) continue;
      if (candidate < event.date) continue;
      const occurrence = occurrenceDateTime(event, candidate);
      if (occurrence.getTime() >= nowMs) return occurrence;
    }
    return null;
  }
  const base = lunarMonthDayOf(event.date);
  const today = ymdOfLocalDate(now);
  const todayParts = today.split("-");
  for (let offset = 0; offset <= 400; offset++) {
    const date = ymdPlusDays2(Number(todayParts[0]), Number(todayParts[1]), Number(todayParts[2]), offset);
    if (date < event.date) continue;
    const md = lunarMonthDayOf(date);
    if (md.month !== base.month || md.day !== base.day) continue;
    if (event.lunarLeap === "skip" && md.isLeap) continue;
    const occurrence = occurrenceDateTime(event, date);
    if (occurrence.getTime() >= nowMs) return occurrence;
  }
  return null;
}

// src/render.ts
function disclaimerLine(disclaimer) {
  return `> ${disclaimer}`;
}
function solarTimeLine(adjustment) {
  if (adjustment === void 0 || !Array.isArray(adjustment.notes) || adjustment.notes.length === 0) return "";
  return `**\u771F\u592A\u9633\u65F6\u6821\u6B63**\uFF1A${adjustment.notes.join("\uFF1B")}`;
}
function renderAlmanac(value) {
  const lines = [];
  lines.push(`## \u{1F4C5} ${value.date} ${value.weekday} \xB7 ${value.lunarText}`);
  lines.push(`\u5E72\u652F\uFF1A${value.ganzhi.year}\u5E74 ${value.ganzhi.month}\u6708 ${value.ganzhi.day}\u65E5 \xB7 \u751F\u8096\uFF1A${value.shengXiao}`);
  const extras = [];
  if (value.jieQi !== "") extras.push(`\u8282\u6C14\uFF1A${value.jieQi}`);
  if (typeof value.wuHou === "string" && value.wuHou !== "") extras.push(`\u7269\u5019\uFF1A${value.wuHou}`);
  if (typeof value.fu === "string") extras.push(value.fu);
  if (typeof value.shuJiu === "string") extras.push(value.shuJiu);
  extras.push(`\u4E0B\u4E00\u8282\u6C14\uFF1A${value.nextJieQi.name} (${value.nextJieQi.date})`);
  if (value.festivals.length > 0 || value.otherFestivals.length > 0) {
    const festivals = [...value.festivals, ...value.otherFestivals];
    extras.push(`\u8282\u65E5\uFF1A${festivals.join("\u3001")}`);
  }
  if (value.folkFestivals !== void 0 && Array.isArray(value.folkFestivals)) {
    for (const festival of value.folkFestivals) {
      extras.push(`${festival.name}\uFF1A${festival.custom}`);
    }
  }
  if (value.holiday !== void 0 && typeof value.holiday === "object" && value.holiday !== null) {
    const holiday = value.holiday;
    const estimated = holiday.source === "estimated" ? "\uFF08\u9884\u8BA1\uFF0C\u516C\u544A\u672A\u53D1\u5E03\uFF09" : "";
    if (holiday.status === "\u4F11") {
      const progress = holiday.dayIndex !== void 0 && holiday.totalDays !== void 0 ? ` \u7B2C${holiday.dayIndex}/${holiday.totalDays}\u5929` : "";
      extras.push(`\u6CD5\u5B9A\uFF1A${holiday.label}\u5047\u671F${progress}${estimated}`);
    } else {
      extras.push(`\u6CD5\u5B9A\uFF1A${holiday.label}\u8C03\u4F11\u4E0A\u73ED${estimated}`);
    }
  }
  lines.push(extras.join(" \xB7 "));
  lines.push("");
  lines.push(`**\u5B9C**\uFF1A${value.yi.join("\u3001")}`);
  lines.push(`**\u5FCC**\uFF1A${value.ji.join("\u3001")}`);
  if (Array.isArray(value.jiShen) && value.jiShen.length > 0) {
    lines.push(`\u5409\u795E\u5B9C\u8D8B\uFF1A${value.jiShen.join("\u3001")}`);
  }
  if (Array.isArray(value.xiongSha) && value.xiongSha.length > 0) {
    lines.push(`\u51F6\u795E\u5B9C\u5FCC\uFF1A${value.xiongSha.join("\u3001")}`);
  }
  if (value.devHints !== void 0 && typeof value.devHints === "object" && value.devHints !== null) {
    const yiHints = Array.isArray(value.devHints.yi) ? value.devHints.yi : [];
    const jiHints = Array.isArray(value.devHints.ji) ? value.devHints.ji : [];
    if (yiHints.length > 0 || jiHints.length > 0) {
      lines.push("");
      lines.push("**\u7A0B\u5E8F\u5458\u89C6\u89D2**\uFF08\u5A31\u4E50\u6620\u5C04\uFF0C\u975E\u5DE5\u7A0B\u5EFA\u8BAE\uFF09");
      if (yiHints.length > 0) lines.push(`\u5B9C\uFF1A${yiHints.map((item) => `${item.term}\u2192${item.hint}`).join("\u3000")}`);
      if (jiHints.length > 0) lines.push(`\u5FCC\uFF1A${jiHints.map((item) => `${item.term}\u2192${item.hint}`).join("\u3000")}`);
    }
  }
  if (value.eventVerdict !== void 0 && typeof value.eventVerdict === "object") {
    const verdict = value.eventVerdict;
    lines.push("");
    lines.push(`**\u4E8B\u9879\u5224\u5B9A\uFF1A${verdict.verdict}**\uFF08${verdict.event}\uFF09\u2014 ${verdict.reason}`);
    if (verdict.hourCheck !== void 0 && typeof verdict.hourCheck === "object") {
      const hc = verdict.hourCheck;
      lines.push(`\u3000\u65F6\u8FB0\u590D\u6838\uFF1A${hc.start} ${hc.name}\u65F6 \u2192 ${hc.verdict}\uFF08${hc.reason}\uFF09`);
    }
  }
  lines.push(`\u51B2\u715E\uFF1A\u51B2${value.chongSha.zodiac}\uFF08${value.chongSha.desc}\uFF09\u715E${value.chongSha.sha}`);
  lines.push(`${value.tianShenType}\uFF08${value.tianShen}\uFF0C${value.tianShenLuck}\uFF09\xB7 \u503C${value.zhiXing}\u65E5 \xB7 \u7A7A\u4EA1 ${value.xunKong}`);
  lines.push(`\u559C\u795E ${value.positions.xi} \xB7 \u8D22\u795E ${value.positions.cai} \xB7 \u798F\u795E ${value.positions.fu}`);
  lines.push(`\u7EB3\u97F3\uFF1A\u5E74${value.naYin.year} / \u6708${value.naYin.month} / \u65E5${value.naYin.day}`);
  lines.push(`\u5F6D\u7956\u767E\u5FCC\uFF1A${value.pengZu.gan}\uFF1B${value.pengZu.zhi}`);
  lines.push(`\u65E5\u7984 ${value.dayLu} \xB7 \u80CE\u795E\u5360\u65B9 ${value.positionTai}`);
  lines.push(`\u661F\u5BBF\uFF1A${value.xiu28.gong}\u65B9${value.xiu28.shou} \xB7 ${value.xiu28.xiu}${value.xiu28.zheng}${value.xiu28.animal}`);
  if (typeof value.liuYao === "string" && typeof value.yueXiang === "string") {
    lines.push(`\u516D\u66DC\uFF1A${value.liuYao} \xB7 \u6708\u76F8\uFF1A${value.yueXiang}`);
  }
  if (value.nineStar !== void 0 && typeof value.nineStar === "object" && value.nineStar !== null) {
    lines.push(`\u4E5D\u661F\uFF1A\u5E74${value.nineStar.year} \u6708${value.nineStar.month} \u65E5${value.nineStar.day}`);
  }
  if (value.taiSui !== void 0 && typeof value.taiSui === "object" && value.taiSui !== null) {
    lines.push(`\u592A\u5C81\u65B9\u4F4D\uFF1A\u5E74${value.taiSui.year} \u6708${value.taiSui.month} \u65E5${value.taiSui.day}`);
  }
  if (value.guiRen !== void 0 && typeof value.guiRen === "object" && value.guiRen !== null) {
    lines.push(`\u8D35\u4EBA\u65B9\u4F4D\uFF1A\u9633\u8D35${value.guiRen.yang} \u9634\u8D35${value.guiRen.yin}`);
  }
  if (Array.isArray(value.times) && value.times.length > 0) {
    const luckySlots = value.times.filter((slot) => slot.tianShenLuck === "\u5409");
    lines.push(`\u5409\u65F6\uFF1A${luckySlots.map((slot) => `${slot.name}(${slot.start})`).join(" ") || "\u65E0"}`);
    const unluckySlots = value.times.filter((slot) => slot.tianShenLuck !== "\u5409");
    lines.push(`\u51F6\u65F6\uFF1A${unluckySlots.map((slot) => `${slot.name}(${slot.start})`).join(" ") || "\u65E0"}`);
  }
  if (value.hourDetail !== void 0 && typeof value.hourDetail === "object") {
    const detail = value.hourDetail;
    if (typeof detail.ganZhi === "string") {
      const nineStarPart = typeof detail.nineStar === "string" ? ` \xB7 \u4E5D\u661F${detail.nineStar}` : "";
      lines.push("");
      lines.push(
        `**${detail.start} ${detail.name}\u65F6\uFF08${detail.ganZhi}\uFF09**\uFF1A${detail.tianShenType}\uFF08${detail.tianShen}\uFF0C${detail.tianShenLuck}\uFF09${nineStarPart}`
      );
      lines.push(`\u5B9C\uFF1A${Array.isArray(detail.yi) ? detail.yi.join("\u3001") : ""}`);
      lines.push(`\u5FCC\uFF1A${Array.isArray(detail.ji) ? detail.ji.join("\u3001") : ""}`);
    }
  }
  if (value.quote !== void 0 && typeof value.quote === "object" && value.quote !== null && typeof value.quote.text === "string" && value.quote.text !== "") {
    lines.push("");
    lines.push(`\u4ECA\u65E5\u4E00\u53E5\uFF1A\u300C${value.quote.text}\u300D\u2014\u2014 ${typeof value.quote.source === "string" ? value.quote.source : ""}`);
  }
  lines.push("");
  lines.push(disclaimerLine(value.disclaimer));
  return lines.join("\n");
}
function renderBazi(value) {
  const lines = [];
  lines.push(`## \u{1F3B4} \u516B\u5B57\u6392\u76D8 \xB7 ${value.solarText}`);
  lines.push(`\u519C\u5386 ${value.lunarText} \xB7 ${value.calendar === "lunar" ? "\u519C\u5386\u8F93\u5165" : "\u516C\u5386\u8F93\u5165"} \xB7 \u751F\u8096 ${value.shengXiao}`);
  lines.push("");
  lines.push("| \u67F1 | \u5E72\u652F | \u4E94\u884C | \u5341\u795E(\u5E72) | \u7EB3\u97F3 |");
  lines.push("|---|---|---|---|---|");
  lines.push(`| \u5E74\u67F1 | ${value.pillars.year} | ${value.wuXing.year} | ${value.shiShenGan.year} | ${value.naYin.year} |`);
  lines.push(`| \u6708\u67F1 | ${value.pillars.month} | ${value.wuXing.month} | ${value.shiShenGan.month} | ${value.naYin.month} |`);
  lines.push(`| \u65E5\u67F1 | ${value.pillars.day} | ${value.wuXing.day} | \u65E5\u4E3B | ${value.naYin.day} |`);
  lines.push(`| \u65F6\u67F1 | ${value.pillars.time} | ${value.wuXing.time} | ${value.shiShenGan.time} | ${value.naYin.time} |`);
  lines.push("");
  const counts = value.wuXingCounts;
  const bar = (n) => "\u25CF".repeat(n) + "\u25CB".repeat(Math.max(0, 5 - n));
  lines.push(
    `\u4E94\u884C\uFF1A\u6728 ${bar(counts.\u6728)} ${counts.\u6728} \xB7 \u706B ${bar(counts.\u706B)} ${counts.\u706B} \xB7 \u571F ${bar(counts.\u571F)} ${counts.\u571F} \xB7 \u91D1 ${bar(counts.\u91D1)} ${counts.\u91D1} \xB7 \u6C34 ${bar(counts.\u6C34)} ${counts.\u6C34}`
  );
  lines.push(`\u80CE\u5143 ${value.taiYuan} \xB7 \u547D\u5BAB ${value.mingGong} \xB7 \u8EAB\u5BAB ${value.shenGong} \xB7 \u5B50\u65F6\u6D41\u6D3E ${value.sect}`);
  if (value.xunKong !== void 0 && typeof value.xunKong === "object" && value.xunKong !== null) {
    lines.push(`\u65EC\u7A7A\uFF1A\u5E74${value.xunKong.year} \u6708${value.xunKong.month} \u65E5${value.xunKong.day} \u65F6${value.xunKong.time}`);
  }
  if (value.yun !== void 0) {
    lines.push("");
    const dir = value.yun.forward ? "\u987A\u884C" : "\u9006\u884C";
    lines.push(
      `**\u5927\u8FD0\uFF08${dir}\uFF0C${value.yun.startSolar} \u8D77\u8FD0\uFF0C\u51FA\u751F\u540E ${value.yun.startYearOffset} \u5E74 ${value.yun.startMonthOffset} \u6708 ${value.yun.startDayOffset} \u5929\uFF09**`
    );
    const rows = value.yun.dayun.map((dy) => {
      const label = dy.ganZhi === "" ? "\uFF08\u8D77\u8FD0\u524D\uFF09" : dy.ganZhi;
      return `${label}\uFF1A${dy.startAge}\u2013${dy.endAge} \u5C81 (${dy.startYear}\u2013${dy.endYear})`;
    });
    lines.push(rows.join(" \xB7 "));
  }
  if (value.liuNian !== void 0 && Array.isArray(value.liuNian) && value.liuNian.length > 0) {
    lines.push("");
    lines.push("**\u6D41\u5E74**");
    const yearRows = value.liuNian.map((item) => {
      const daYun = item.daYunGanZhi === "" ? "\u8D77\u8FD0\u524D" : `\u5927\u8FD0${item.daYunGanZhi}`;
      return `${item.year}(${item.age}\u5C81) ${item.ganZhi}\xB7${daYun}`;
    });
    lines.push(yearRows.join("\u3000"));
  }
  if (value.liuYue !== void 0 && Array.isArray(value.liuYue.items) && value.liuYue.items.length > 0) {
    lines.push("");
    lines.push(`**\u6D41\u6708**\uFF08${value.liuYue.year} ${value.liuYue.ganZhi} \u6D41\u5E74\uFF0C\u7ACB\u6625\u81F3\u6B21\u5E74\u7ACB\u6625\u524D\u6309\u8282\u6362\u6708\uFF1B\u6BCF\u6BB5\u5DE6\u95ED\u53F3\u5F00\uFF0C\u5230\u4E0B\u4E00\u8282\u4EA4\u8282\u65F6\u523B\u6B62\uFF09`);
    for (const item of value.liuYue.items) {
      lines.push(`- ${item.jie}\u8D77 ${item.branch}\u6708 **${item.ganZhi}**\uFF08${item.wuXing}\uFF0C\u5341\u795E ${item.shiShen}\uFF0C\u865A\u5C81 ${item.age}\uFF09\uFF1A${item.startSolar} \uFF5E ${item.endSolar}`);
    }
  }
  if (value.boneWeight !== void 0 && typeof value.boneWeight === "object") {
    const bone = value.boneWeight;
    lines.push("");
    lines.push("**\u79F0\u9AA8**");
    lines.push(bone.items.map((item) => `${item.label}${item.key} ${item.text}`).join("\u3000"));
    lines.push(`\u5408\u8BA1 **${bone.totalText}**`);
    lines.push(`> ${bone.note}`);
  }
  if (value.compatibility !== void 0 && typeof value.compatibility === "object") {
    const compat = value.compatibility;
    lines.push("");
    lines.push(`**\u5408\u5A5A**\uFF08\u5BF9\u65B9 \u5E74\u67F1 ${compat.partnerPillars.year} \xB7 \u65E5\u67F1 ${compat.partnerPillars.day}\uFF09`);
    const describePair = (label, pair) => `${label}\uFF1A${pair.self} \xD7 ${pair.partner}${pair.relation === void 0 ? "" : `\u300C${pair.relation}\u300D`} \u2014\u2014 ${pair.note}`;
    lines.push(describePair("\u5E74\u652F\uFF08\u751F\u8096\u4F4D\uFF09", compat.yearBranches));
    lines.push(describePair("\u65E5\u652F\uFF08\u914D\u5076\u5BAB\uFF09", compat.dayBranches));
    lines.push(compat.wuXingNote);
    for (const note of compat.notes ?? []) lines.push(`> ${note}`);
  }
  if (value.ziwei !== void 0 && typeof value.ziwei === "object") {
    const ziwei = value.ziwei;
    lines.push("");
    lines.push(`**\u7D2B\u5FAE**\uFF08${ziwei.wuXingJu} \xB7 \u547D\u5BAB ${ziwei.mingGanZhi} \xB7 \u8EAB\u5BAB ${ziwei.shenGong} \xB7 \u547D\u4E3B ${ziwei.mingZhu} \xB7 \u8EAB\u4E3B ${ziwei.shenZhu}${ziwei.laiYinGong === void 0 ? "" : ` \xB7 \u6765\u56E0\u5BAB ${ziwei.laiYinGong}`}\uFF09`);
    for (const palace of ziwei.palaces) {
      const stars = palace.stars.length === 0 ? "\u2014" : palace.stars.map((star) => `${star.name}${star.brightness === void 0 ? "" : `(${star.brightness})`}${star.hua === void 0 ? "" : `(${star.hua})`}`).join(" ");
      const gods = [
        palace.daxian === void 0 ? "" : `\u5927\u9650${palace.daxian}\u5C81`,
        palace.changSheng === void 0 ? "" : `\u957F\u751F${palace.changSheng}`,
        palace.boShi === void 0 ? "" : `\u535A\u58EB${palace.boShi}`,
        palace.jiangQian === void 0 ? "" : `\u5C06\u524D${palace.jiangQian}`,
        palace.suiQian === void 0 ? "" : `\u5C81\u524D${palace.suiQian}`
      ].filter((item) => item !== "").join(" ");
      lines.push(`${palace.name}(${palace.branch}) ${stars}${gods === "" ? "" : ` \uFF5C ${gods}`}`);
      const selfHua = palace.selfHua === void 0 ? "" : `\u81EA\u5316${palace.selfHua.join("/")}`;
      const feiHua = palace.feiHua === void 0 ? "" : palace.feiHua.map((item) => `\u98DE${item.hua}\u2192${item.target}(${item.star})`).join(" ");
      if (selfHua !== "" || feiHua !== "") {
        lines.push(`  ${[selfHua, feiHua].filter((item) => item !== "").join(" \uFF5C ")}`);
      }
    }
    if (ziwei.liuNian !== void 0) {
      const hua = ziwei.liuNian.siHua;
      const xiaoXian = ziwei.xiaoXian === void 0 ? "" : `\uFF1B\u5C0F\u9650 ${ziwei.xiaoXian.age} \u5C81\u5728 ${ziwei.xiaoXian.branch}`;
      lines.push(`\u6D41\u5E74 ${ziwei.liuNian.year} ${ziwei.liuNian.ganZhi}\uFF08\u865A\u5C81 ${ziwei.liuNian.age}\uFF09\uFF1A\u6D41\u5E74\u547D\u5BAB ${ziwei.liuNian.mingGong}\uFF0C\u6D41\u5E74\u56DB\u5316 ${hua.lu}\u7984/${hua.quan}\u6743/${hua.ke}\u79D1/${hua.ji}\u5FCC${xiaoXian}`);
    }
    lines.push(`> ${ziwei.notes.join(" ")}`);
  }
  if (value.notes !== void 0 && value.notes.length > 0) {
    lines.push("");
    for (const note of value.notes) lines.push(`> Note: ${note}`);
    lines.push("> Ask for missing info first, then call again for an accurate chart.");
  }
  if (value.handle !== void 0 && value.handle !== "") {
    lines.push("");
    lines.push(`> \u6392\u76D8\u53E5\u67C4 \`${value.handle}\`\uFF1A\u8FFD\u95EE\u540C\u4E00\u4EBA\u65F6\u4F20 handle \u5373\u53EF\u6CBF\u7528\u672C\u6B21\u751F\u8FB0\uFF0C\u4E0D\u5FC5\u91CD\u62A5\uFF08\u4EC5\u672C\u8FDB\u7A0B\u6709\u6548\uFF09\u3002`);
  }
  lines.push("");
  lines.push(disclaimerLine(value.disclaimer));
  return lines.join("\n");
}
function renderRange(value) {
  const lines = [];
  lines.push(`## \u{1F5D3} \u533A\u95F4\u9EC4\u5386 ${value.startDate} ~ ${value.endDate}\uFF08${value.days} \u5929\uFF09`);
  lines.push("");
  for (const day of value.items) {
    const head = [`**${day.date.slice(5)}** ${day.weekday}`, `${day.lunarText}\xB7${day.dayGanZhi}\u65E5`];
    head.push(`${day.tianShenType}\uFF08${day.tianShenLuck}\uFF09`);
    head.push(`\u51B2${day.chongSha.zodiac}\u715E${day.chongSha.sha}`);
    if (day.holiday !== void 0 && typeof day.holiday === "object") {
      if (day.holiday.status === "\u4F11") {
        const progress = day.holiday.dayIndex !== void 0 && day.holiday.totalDays !== void 0 ? ` \u7B2C${day.holiday.dayIndex}/${day.holiday.totalDays}\u5929` : "";
        head.push(`${day.holiday.label}\u5047\u671F${progress}`);
      } else {
        head.push(`${day.holiday.label}\u8C03\u4F11\u4E0A\u73ED`);
      }
    }
    lines.push(`- ${head.join(" \xB7 ")}`);
    lines.push(`  \u5B9C\uFF1A${day.yi.join("\u3001")}`);
    lines.push(`  \u5FCC\uFF1A${day.ji.join("\u3001")}`);
  }
  lines.push("");
  lines.push(disclaimerLine(value.disclaimer));
  return lines.join("\n");
}
function renderXiaoLiuRen(value) {
  const lines = [];
  lines.push(`## \u{1F9EE} \u5C0F\u516D\u58EC \xB7 ${value.solarText} ${String(value.hour).padStart(2, "0")}:00`);
  lines.push("");
  lines.push(`\u519C\u5386 ${value.lunarText} \xB7 ${value.shiChen}`);
  lines.push("");
  lines.push("**\u63A8\u6F14**");
  value.steps.forEach((step, index) => {
    lines.push(`${index + 1}. ${step.label}\uFF1A${step.detail} \u2192 \u7B2C ${step.position} \u4F4D\u300C${step.to}\u300D`);
  });
  lines.push("");
  lines.push(`**\u843D\u5BAB\uFF1A${value.result.name}**\uFF08${value.result.wuXing} \xB7 ${value.result.direction} \xB7 ${value.result.color}\uFF09`);
  lines.push("");
  lines.push(value.result.summary);
  lines.push("");
  lines.push(`> ${value.result.verse}`);
  const xlrSolarTime = solarTimeLine(value.solarTime);
  if (xlrSolarTime !== "") {
    lines.push("");
    lines.push(xlrSolarTime);
  }
  lines.push("");
  lines.push(disclaimerLine(value.disclaimer));
  return lines.join("\n");
}
function parseLineText(text) {
  return text.split("").map((char) => Number(char));
}
function renderMeihua(value) {
  const lines = [];
  const cast = value.mode === "number" ? value.castNumbers : void 0;
  lines.push(`## \u262F \u6885\u82B1\u6613\u6570${cast !== void 0 ? "\uFF08\u62A5\u6570\u8D77\u5366\uFF09" : ""} \xB7 ${value.solarText} ${String(value.hour).padStart(2, "0")}:00`);
  lines.push("");
  lines.push(`\u519C\u5386 ${value.lunarText} \xB7 ${value.shiChen}`);
  lines.push("");
  lines.push("**\u8D77\u5366**");
  if (cast !== void 0) {
    const upperRem = cast.upper % 8;
    const lowerRem = cast.lower % 8;
    lines.push(`\u6240\u62A5\u4E24\u6570\uFF1A\u4E0A\u5366\u6570 ${cast.upper}\uFF0C\u4E0B\u5366\u6570 ${cast.lower}`);
    lines.push(`${cast.upper} \xF7 8 \u4F59 ${upperRem}${upperRem === 0 ? "\uFF08\u4F59 0 \u4F5C 8\uFF09" : ""} \u2192 \u4E0A\u5366 ${value.original.upper}\u3000${cast.lower} \xF7 8 \u4F59 ${lowerRem}${lowerRem === 0 ? "\uFF08\u4F59 0 \u4F5C 8\uFF09" : ""} \u2192 \u4E0B\u5366 ${value.original.lower}`);
    lines.push(`${cast.upper} + ${cast.lower}${cast.hourAdded > 0 ? ` + \u65F6\u8FB0 ${cast.hourAdded}` : ""} = ${value.numbers.totalSum} \u2192 \u52A8\u723B ${value.movingLine}${cast.hourAdded > 0 ? "\uFF08\u52A8\u723B\u5DF2\u52A0\u65F6\u8FB0\u6570\uFF09" : "\uFF08\u52A8\u723B\u672A\u52A0\u65F6\u8FB0\u6570\uFF09"}`);
  } else {
    lines.push(`\u5E74\u652F ${value.yearBranch}(${value.numbers.year}) + \u6708 ${value.numbers.month} + \u65E5 ${value.numbers.day} = ${value.numbers.upperSum} \u2192 \u4E0A\u5366 ${value.upperNum}`);
    lines.push(`\u518D\u52A0\u65F6 ${value.numbers.hour} = ${value.numbers.totalSum} \u2192 \u4E0B\u5366 ${value.lowerNum}\uFF0C\u52A8\u723B ${value.movingLine}`);
  }
  lines.push("");
  lines.push("```");
  lines.push(...drawLines(parseLineText(value.original.lines), value.movingLine));
  lines.push("```");
  lines.push("");
  lines.push(`**\u672C\u5366**\uFF1A${value.original.name} ${value.original.symbol}\uFF08\u4E0A${value.original.upper}\u4E0B${value.original.lower}\uFF09`);
  lines.push(`**\u4E92\u5366**\uFF1A${value.mutual.name} ${value.mutual.symbol}`);
  lines.push(`**\u53D8\u5366**\uFF1A${value.changed.name} ${value.changed.symbol}`);
  lines.push(`**\u4F53\u7528**\uFF1A\u4F53 ${value.ti}\uFF08${value.tiWuXing}\uFF09 \xB7 \u7528 ${value.yong}\uFF08${value.yongWuXing}\uFF09 \u2014\u2014 ${value.relation}`);
  const meihuaSolarTime = solarTimeLine(value.solarTime);
  if (meihuaSolarTime !== "") {
    lines.push("");
    lines.push(meihuaSolarTime);
  }
  lines.push("");
  lines.push(disclaimerLine(value.note));
  return lines.join("\n");
}
function renderLiuyao(value) {
  const lines = [];
  lines.push(`## \u262F \u516D\u723B${value.random ? "\uFF08\u7A0B\u5E8F\u6447\u5366\uFF09" : "\uFF08\u6309\u6240\u62A5\u723B\u503C\uFF09"}`);
  lines.push("");
  lines.push(`**${value.original.name}** ${value.original.symbol} \xB7 ${value.palace}\u5BAB\uFF08${value.palaceWuXing}\uFF09\xB7 ${value.positionName} \xB7 \u4E16${value.shi} \u5E94${value.ying} \xB7 ${value.dayGan}\u65E5`);
  if (value.monthGanZhi !== void 0 || value.dayGanZhi !== void 0) {
    const bits = [];
    if (value.monthGanZhi !== void 0) bits.push(`\u6708\u5EFA ${value.monthGanZhi}`);
    if (value.dayGanZhi !== void 0) bits.push(`\u65E5\u8FB0 ${value.dayGanZhi}${value.xunKong !== void 0 ? `\uFF08\u65EC\u7A7A ${value.xunKong}\uFF09` : ""}`);
    lines.push(bits.join(" \xB7 "));
  }
  lines.push("");
  lines.push("| \u723B | \u5366\u8C61 | \u516D\u4EB2 | \u7EB3\u7532 | \u516D\u795E |  |");
  lines.push("|---|---|---|---|---|---|");
  const ORDINAL = ["", "\u521D", "\u4E8C", "\u4E09", "\u56DB", "\u4E94", "\u4E0A"];
  for (const line of [...value.lines].reverse()) {
    const numeral = line.yinYang === "\u9633" ? "\u4E5D" : "\u516D";
    const name2 = line.position === 1 || line.position === 6 ? `${ORDINAL[line.position]}${numeral}` : `${numeral}${ORDINAL[line.position]}`;
    const bar = line.yinYang === "\u9633" ? "\u2585\u2585\u2585\u2585\u2585" : "\u2585\u2585\u3000\u2585\u2585";
    const tags = [
      line.moving ? "\u25CB \u52A8" : "",
      line.shiYing ?? "",
      line.yueState ?? "",
      line.yuePo === true ? "\u6708\u7834" : "",
      line.xunKong === true ? "\u65EC\u7A7A" : "",
      line.riChong === true ? "\u65E5\u51B2" : ""
    ].filter(Boolean).join(" ");
    lines.push(`| ${name2} | ${bar} | ${line.liuQin} | ${line.ganZhi}${line.wuXing} | ${line.liuShen} | ${tags} |`);
  }
  lines.push("");
  if (value.movingLines.length > 0 && value.changed !== void 0) {
    lines.push(`**\u52A8\u723B**\uFF1A\u7B2C ${value.movingLines.join("\u3001")} \u723B`);
    lines.push(`**\u53D8\u5366**\uFF1A${value.changed.name} ${value.changed.symbol}\uFF08${value.changedPalace ?? "?"}\u5BAB\uFF09`);
  } else {
    lines.push("**\u516D\u723B\u7686\u9759**\uFF1A\u65E0\u52A8\u723B\uFF0C\u4E0D\u53D8\u5366");
  }
  if (Array.isArray(value.trace) && value.trace.length > 0) {
    lines.push("");
    lines.push("**\u63A8\u5BFC**");
    value.trace.forEach((step, index) => {
      lines.push(`${index + 1}. **${step.label}**\uFF1A${step.detail}`);
    });
  }
  const liuyaoSolarTime = solarTimeLine(value.solarTime);
  if (liuyaoSolarTime !== "") {
    lines.push("");
    lines.push(liuyaoSolarTime);
  }
  lines.push("");
  lines.push(disclaimerLine(value.note));
  return lines.join("\n");
}
function renderGua(value) {
  const base = value.meihua !== void 0 ? renderMeihua(value.meihua) : value.liuyao !== void 0 ? renderLiuyao(value.liuyao) : "\uFF08\u672A\u8FD4\u56DE\u5366\u8C61\uFF09";
  if (value.schoolReading === void 0) return base;
  const r = value.schoolReading;
  const lines = [base, "", `### \u6D41\u6D3E\u53C2\u8003 \xB7 ${r.school}\uFF08\u6C11\u4FD7\u89E3\u8BFB\uFF0C\u975E\u9884\u6D4B\uFF09`];
  for (const item of r.summary) lines.push(`- ${item}`);
  if (r.candidates.length > 0) lines.push(`- \u5E94\u671F\u5019\u9009\uFF08\u4F20\u7EDF\u89C4\u5219\uFF0C\u975E\u9884\u6D4B\uFF09\uFF1A${r.candidates.join("\uFF1B")}`);
  for (const item of r.details) lines.push(`- ${item}`);
  lines.push("", `\u4F9D\u636E\uFF1A${r.basis.join(" ")}`, `> ${r.disclaimer}`);
  return lines.join("\n");
}
function renderPick(value) {
  const lines = [];
  lines.push(`## \u{1F5D3} \u62E9\u5409\u65E5\uFF1A${value.event}`);
  const terms = value.resolvedTerms.length > 0 ? value.resolvedTerms.join(" / ") : "\uFF08\u672A\u8BC6\u522B\uFF09";
  const modeLabel = value.mode === "forward" ? "\u81EA\u4ECA\u65E5\u5411\u540E\u626B\u63CF" : "\u8303\u56F4";
  lines.push(`\u8BCD\u6761\uFF1A${terms} \xB7 ${modeLabel} ${value.rangeStart} ~ ${value.rangeEnd}\uFF08${value.totalDays} \u5929\uFF09`);
  lines.push("");
  if (value.days.length === 0) {
    if (value.resolvedTerms.length === 0) {
      lines.push("\u672A\u80FD\u8BC6\u522B\u4E8B\u9879\uFF0C\u53EF\u4ECE\u4E0B\u65B9\u8BCD\u6761\u4E2D\u6311\u9009\u540E\u91CD\u8BD5\u3002");
    } else if (value.weekendOnly === true) {
      lines.push(`\u626B\u63CF\u8303\u56F4\u5185\u6CA1\u6709\u843D\u5728\u5468\u516D/\u65E5\u7684"\u5B9C ${terms}"\u65E5\u5B50\uFF08\u975E\u5468\u672B\u7684\u547D\u4E2D\u5DF2\u8DF3\u8FC7 ${value.excludedByWeekend ?? 0} \u5929\uFF09\uFF0C\u5EFA\u8BAE\u653E\u5F00 weekendOnly \u6216\u6362\u65F6\u95F4\u6BB5\u3002`);
    } else {
      lines.push(`\u8303\u56F4\u5185\u6CA1\u6709"\u5B9C ${terms}"\u7684\u65E5\u5B50\uFF0C\u5EFA\u8BAE\u653E\u5BBD\u65E5\u671F\u8303\u56F4\u6216\u6362\u8FD1\u4E49\u8BCD\u3002`);
    }
    if (value.availableTerms !== void 0) {
      lines.push("");
      lines.push(`\u53EF\u9009\u8BCD\u6761\uFF1A${value.availableTerms.join("\u3001")}`);
    }
  } else {
    lines.push(`\u547D\u4E2D ${value.matched} \u5929\uFF1A`);
    for (const day of value.days) {
      const chong = typeof day.chongZodiac === "string" && day.chongZodiac !== "" ? ` \u51B2${day.chongZodiac}` : "";
      const weekday = typeof day.weekday === "string" && day.weekday !== "" ? ` ${day.weekday}` : "";
      lines.push(
        `- **${day.date}**${weekday}\uFF08${day.lunarText}\uFF0C${day.dayGanZhi}\u65E5${chong}\uFF09${day.tianShenType}\xB7${day.tianShen} \xB7 \u503C${day.zhiXing}\u65E5 \u2014 \u5B9C${day.yi.join("\u3001")}`
      );
    }
  }
  if (value.notes !== void 0 && value.notes.length > 0) {
    lines.push("");
    for (const note of value.notes) lines.push(`> ${note}`);
  }
  lines.push("");
  lines.push(disclaimerLine(value.disclaimer));
  return lines.join("\n");
}
function renderFortune(value) {
  if (value.mode === "daily") {
    const lines2 = [];
    lines2.push(`## \u{1F52E} ${value.date} \u6BCF\u65E5\u8FD0\u52BF${value.zodiac !== void 0 ? ` \xB7 \u5C5E${value.zodiac}` : ""}`);
    lines2.push(`${value.stars} ${value.score}/5 \xB7 ${value.rating}`);
    lines2.push("");
    lines2.push(value.summary);
    lines2.push("");
    for (const advice of value.advice) lines2.push(`- ${advice}`);
    if (value.quote !== void 0 && typeof value.quote === "object" && value.quote !== null && typeof value.quote.text === "string" && value.quote.text !== "") {
      lines2.push("");
      lines2.push(`\u4ECA\u65E5\u4E00\u53E5\uFF1A\u300C${value.quote.text}\u300D\u2014\u2014 ${typeof value.quote.source === "string" ? value.quote.source : ""}`);
    }
    lines2.push("");
    lines2.push(disclaimerLine(value.disclaimer));
    return lines2.join("\n");
  }
  const sign = value.sign;
  const lines = [];
  const levelPart = sign.level === "" ? "" : `\uFF08${sign.level}\uFF09`;
  lines.push(`## \u{1F38B} \u89C2\u97F3\u7075\u7B7E \xB7 \u7B2C${sign.number}\u7B7E${levelPart}`);
  if (value.question !== void 0) {
    lines.push(`\u6240\u95EE\uFF1A${value.question}`);
  }
  lines.push(`\u7B7E\u9898\uFF1A**${sign.title}**`);
  lines.push("");
  for (const poemLine of sign.poem) lines.push(`> ${poemLine}`);
  lines.push("");
  if (sign.xiang !== "") lines.push(`**\u8C61\u8F9E**\uFF1A${sign.xiang}`);
  if (sign.gloss !== "") lines.push(`**\u6D45\u91CA**\uFF1A${sign.gloss}`);
  if (sign.items.length > 0) {
    lines.push("");
    lines.push(`\u5206\u9879\u65AD\u8BED\uFF1A${sign.items.map((item) => `${item.key}\uFF0D${item.value}`).join("\u3000")}`);
  }
  lines.push("");
  lines.push(disclaimerLine(`\u7B2C${sign.number}\u7B7E\xB7${sign.title}\u3002${value.disclaimer}`));
  return lines.join("\n");
}
function renderCalendarEvent(value) {
  const lines = [value.message];
  if (value.event !== void 0) {
    lines.push(`\u65E5\u7A0B\uFF1A${describeCalendarEvent(value.event)}\uFF08id: ${value.event.id}\uFF09`);
  }
  if (Array.isArray(value.events)) {
    if (value.events.length === 0) {
      lines.push("\uFF08\u5F53\u524D\u6CA1\u6709\u65E5\u7A0B\uFF09");
    } else {
      for (const event of value.events) {
        lines.push(`- [${event.id}] ${describeCalendarEvent(event)}`);
      }
    }
  }
  return lines.join("\n");
}
function renderOneInsight(item) {
  const lines = [`- ${item.date}\uFF08\u65E5\u5E72\u652F ${item.dayGanZhi}\uFF09`];
  if (item.self !== void 0) {
    lines.push(`  \xB7 \u672C\u4EBA\uFF08\u65E5\u4E3B ${item.self.dayMaster}\uFF0C\u8096${item.self.zodiac}\uFF09\uFF1A\u4ECA\u65E5\u5929\u5E72\u5341\u795E\u4E3A\u300C${item.self.tenGod}\u300D\uFF08\u4F20\u7EDF\u5BF9\u5E94\uFF1A${item.self.tenGodNote}\uFF09`);
    if (item.self.yearRelation !== void 0) lines.push(`    ${item.self.yearRelation.text}`);
    if (item.self.dayBranchRelation !== void 0) lines.push(`    ${item.self.dayBranchRelation.text}`);
    if (item.self.xiYongNote !== void 0) lines.push(`    ${item.self.xiYongNote}`);
    if (item.self.taiSui !== void 0) {
      const ts = item.self.taiSui;
      lines.push(ts.isFan ? `    \u6D41\u5E74 ${ts.yearGanZhi}\uFF1A\u672C\u4EBA${(ts.relations ?? []).join("\u3001")}` : `    \u6D41\u5E74 ${ts.yearGanZhi}\uFF1A\u672C\u4EBA\u4E0D\u72AF\u592A\u5C81`);
    }
  }
  const relatives = Array.isArray(item.relatives) ? item.relatives : [];
  if (relatives.length > 0) {
    const chong = relatives.filter((r) => r.isChong).map((r) => `${r.label}\uFF08\u8096${r.zodiac}\uFF09`);
    lines.push(chong.length > 0 ? `  \xB7 \u4EB2\u53CB\u907F\u51B2\uFF1A\u4ECA\u65E5\u51B2 ${chong.join("\u3001")}${relatives.length > chong.length ? `\uFF1B\u5176\u4F59\u4EB2\u53CB\uFF1A${relatives.filter((r) => !r.isChong).map((r) => `${r.label}${r.relation !== void 0 ? r.relation : "\u65E0\u51B2\u5408"}`).join("\u3001")}` : ""}` : `  \xB7 \u4EB2\u53CB\uFF1A${relatives.map((r) => `${r.label}\uFF08${r.relation ?? "\u65E0\u51B2\u5408"}\uFF09`).join("\u3001")}`);
    if (relatives.some((r) => r.taiSui !== void 0)) {
      const fans = relatives.filter((r) => r.taiSui?.isFan === true);
      lines.push(fans.length > 0 ? `  \xB7 \u6D41\u5E74\u72AF\u592A\u5C81\uFF1A${fans.map((r) => `${r.label}\uFF08${(r.taiSui?.relations ?? []).join("\u3001")}\uFF09`).join("\u3001")}` : "  \xB7 \u6D41\u5E74\u72AF\u592A\u5C81\uFF1A\u4EB2\u53CB\u5747\u4E0D\u72AF");
    }
  }
  return lines;
}
function renderMyAlmanac(value) {
  const lines = [typeof value?.message === "string" ? value.message : "\u6211\u7684\u9EC4\u5386\u7ED3\u679C"];
  if (value.profile !== void 0) {
    const p = value.profile;
    if (p.self !== void 0) {
      lines.push(`\u672C\u4EBA\uFF1A\u516C\u5386 ${p.self.birthDate}${p.self.birthHour !== void 0 ? ` ${String(p.self.birthHour).padStart(2, "0")}:00` : "\uFF08\u65F6\u8FB0\u672A\u77E5\uFF09"}${p.self.xiYongWuXing !== void 0 ? `\uFF0C\u81EA\u586B\u559C\u7528\u4E94\u884C\uFF1A${p.self.xiYongWuXing}` : ""}`);
    } else {
      lines.push("\u672C\u4EBA\uFF1A\u672A\u586B\u5199\u51FA\u751F\u65E5\u671F");
    }
    const rels = Array.isArray(p.relatives) ? p.relatives : [];
    lines.push(rels.length > 0 ? `\u4EB2\u53CB\uFF08${rels.length} \u4EBA\uFF09\uFF1A${rels.map((r) => `${r.label}\uFF08\u8096${r.zodiac}\uFF0Cid=${r.id}\uFF09`).join("\u3001")}` : "\u4EB2\u53CB\uFF1A\u672A\u6DFB\u52A0");
  }
  if (value.selfChart !== void 0) {
    lines.push(`\u672C\u4EBA\u516B\u5B57\u6458\u8981\uFF1A\u5E74\u67F1 ${value.selfChart.yearGanZhi}\uFF08\u8096${value.selfChart.zodiac}\uFF09\u3001\u65E5\u67F1 ${value.selfChart.dayGanZhi}\uFF08\u65E5\u4E3B ${value.selfChart.dayMaster}\uFF09`);
  }
  if (value.day !== void 0 && value.day !== null) {
    lines.push(...renderOneInsight(value.day));
  }
  if (Array.isArray(value.days)) {
    for (const item of value.days) lines.push(...renderOneInsight(item));
  }
  if (Array.isArray(value.notes)) for (const n of value.notes) lines.push(`\u8BF4\u660E\uFF1A${n}`);
  if (typeof value.disclaimer === "string" && value.disclaimer !== "") lines.push(disclaimerLine(value.disclaimer));
  return lines.join("\n");
}
function renderPickPlan(value) {
  const lines = [typeof value?.message === "string" ? value.message : "\u62E9\u65E5\u65B9\u6848"];
  if (Array.isArray(value.participants) && value.participants.length > 0) {
    lines.push(`\u53C2\u4E0E\u8005\uFF08\u907F\u51B2\uFF09\uFF1A${value.participants.map((p) => `${p.label}\uFF08${p.branch}\uFF09`).join("\u3001")}`);
  }
  if (value.excluded !== void 0) {
    const e = value.excluded;
    lines.push(`\u626B\u63CF ${e.scanned ?? 0} \u5929\uFF1A\u9EC4\u5386\u5FCC/\u4E0D\u5B9C ${e.byEventJi ?? 0}\u3001\u672A\u660E\u786E ${e.notYi ?? 0}\u3001\u51B2\u751F\u8096 ${e.byClash ?? 0}\u3001\u975E\u5468\u672B ${e.byWeekend ?? 0}\u3001\u624B\u52A8\u6392\u9664 ${e.manualExcluded ?? 0}\u3001\u8FDB\u5165\u6253\u5206 ${e.kept ?? 0} \u5929`);
  }
  if (Array.isArray(value.candidates) && value.candidates.length > 0) {
    value.candidates.forEach((c, i) => {
      lines.push(`${i + 1}. ${c.date} ${c.weekday} \xB7 ${c.dayGanZhi ?? ""}\u65E5 \xB7 \u5EFA\u9664${c.zhiXing ?? "?"} \xB7 ${c.tianShenType ?? ""}\uFF08${c.tianShen ?? ""}\uFF09\xB7 ${c.score} \u5206`);
      if (Array.isArray(c.factors)) {
        lines.push(`   \u4F9D\u636E\uFF1A${c.factors.map((f) => `${f.label}\uFF08${f.points >= 0 ? "+" : ""}${f.points}\uFF09`).join("\uFF1B")}`);
      }
      if (Array.isArray(c.luckyHours) && c.luckyHours.length > 0) {
        lines.push(`   \u4F20\u7EDF\u5409\u65F6\uFF1A${c.luckyHours.map((h) => h.label).join("\u3001")}`);
      }
      if (Array.isArray(c.notes) && c.notes.length > 0) {
        lines.push(`   \u6CE8\u610F\uFF1A${c.notes.join("\uFF1B")}`);
      }
    });
  }
  if (Array.isArray(value.scoringNotes) && value.scoringNotes.length > 0) {
    lines.push(`\u6253\u5206\u89C4\u5219\uFF08\u900F\u660E\uFF09\uFF1A${value.scoringNotes.join("\uFF1B")}`);
  }
  if (Array.isArray(value.notes)) for (const n of value.notes) lines.push(`\u8BF4\u660E\uFF1A${n}`);
  if (Array.isArray(value.availableTerms) && value.availableTerms.length > 0) {
    lines.push(`\u53EF\u7528\u4E8B\u9879\u8BCD\u6761\uFF08\u524D 40\uFF09\uFF1A${value.availableTerms.slice(0, 40).join("\u3001")}`);
  }
  if (typeof value.disclaimer === "string" && value.disclaimer !== "") lines.push(disclaimerLine(value.disclaimer));
  return lines.join("\n");
}
function renderDivinationCases(value) {
  const lines = ["## \u262F \u5366\u4F8B\u5E93\uFF08\u53EA\u8BFB\uFF09", ""];
  const st = value.stats;
  lines.push(
    `\u547D\u4E2D **${value.totalMatched}** \u6761` + (value.action === "list" ? ` \xB7 \u672C\u6B21\u8FD4\u56DE ${value.returned} \u6761${value.truncated ? "\uFF08\u5DF2\u8FBE\u6761\u6570\u4E0A\u9650\uFF0C\u53EF\u8C03\u5927 limit \u6216\u52A0\u7B5B\u9009\u6761\u4EF6\u7F29\u5C0F\u8303\u56F4\uFF09" : ""}` : "\uFF08\u7EDF\u8BA1\u6A21\u5F0F\uFF0C\u4E0D\u5C55\u5F00\u660E\u7EC6\uFF1B\u8981\u660E\u7EC6\u6539 action=list\uFF09")
  );
  lines.push("");
  lines.push(`\u72B6\u6001\u5206\u5E03\uFF08\u540C\u4E00\u6279\u547D\u4E2D\uFF09\uFF1A\u5F85\u9A8C ${st.byStatus.pending} \xB7 \u5E94\u9A8C ${st.byStatus.hit} \xB7 \u672A\u5E94 ${st.byStatus.miss} \xB7 \u4F5C\u5E9F ${st.byStatus.void}`);
  const kindText = Object.entries(st.byKind).filter(([, n]) => n > 0).map(([k, n]) => `${k} ${n}`).join("\u3001");
  if (kindText !== "") lines.push(`\u5366\u7C7B\u5206\u5E03\uFF1A${kindText}`);
  if (st.byDirection.length > 0) {
    lines.push(`\u65B9\u5411\u5206\u5E03\uFF08\u524D ${st.byDirection.length}\uFF09\uFF1A${st.byDirection.map((b) => `${b.name} ${b.count}`).join("\u3001")}`);
  }
  if (st.topTags.length > 0) {
    lines.push(`\u9AD8\u9891\u6807\u7B7E\uFF08\u524D ${st.topTags.length}\uFF09\uFF1A${st.topTags.map((b) => `${b.name}(${b.count})`).join("\u3001")}`);
  }
  if (value.cases.length > 0) {
    lines.push("");
    lines.push("\u660E\u7EC6\uFF1A");
    const statusLabel = { pending: "\u5F85\u9A8C", hit: "\u5E94\u9A8C", miss: "\u672A\u5E94", void: "\u4F5C\u5E9F" };
    for (const entry of value.cases) {
      const bits = [
        `- [${statusLabel[entry.status] ?? entry.status}] ${entry.label}\uFF08${entry.at.slice(0, 10)}\uFF09`,
        entry.direction !== void 0 && entry.direction !== "" ? `\u65B9\u5411\uFF1A${entry.direction}` : "",
        entry.question !== "" ? `\u6240\u95EE\uFF1A${entry.question}` : "",
        entry.tags !== void 0 && entry.tags.length > 0 ? `\u6807\u7B7E\uFF1A${entry.tags.join("/")}` : "",
        entry.note !== void 0 && entry.note !== "" ? `\u5907\u6CE8\uFF1A${entry.note}` : "",
        entry.boardId !== void 0 ? `\u76D8\u9762ID\uFF1A${entry.boardId}` : ""
      ].filter(Boolean);
      lines.push(bits.join(" \xB7 "));
    }
  }
  lines.push("");
  lines.push(value.note);
  return lines.join("\n");
}

// src/commands.ts
function parseBaziArgs(raw) {
  const text = raw.trim();
  const args = {};
  if (text.length === 0) return args;
  if (/农历|阴历|lunar/i.test(text)) args.calendar = "lunar";
  if (/男|male/i.test(text)) args.gender = "male";
  else if (/女|female/i.test(text)) args.gender = "female";
  if (/流年|liunian/i.test(text)) args.liuNian = true;
  if (/流月|liuyue/i.test(text)) args.liuYue = true;
  const dateMatch = text.match(
    /(\d{4})[-/年](闰?)(\d{1,2})[-/月](\d{1,2})日?/
  );
  if (dateMatch !== null) {
    args.year = Number(dateMatch[1]);
    const monthNumber = Number(dateMatch[3]);
    args.month = dateMatch[2] === "\u95F0" ? -monthNumber : monthNumber;
    args.day = Number(dateMatch[4]);
  }
  const timeMatch = text.match(/(\d{1,2}):(\d{2})|(\d{1,2})点(?:半|(\d{1,2})分)?|(\d{1,2})时(\d{1,2})分?/);
  if (timeMatch !== null) {
    if (timeMatch[1] !== void 0) {
      args.hour = Number(timeMatch[1]);
      args.minute = Number(timeMatch[2]);
    } else if (timeMatch[3] !== void 0) {
      args.hour = Number(timeMatch[3]);
      args.minute = timeMatch[4] !== void 0 ? Number(timeMatch[4]) : timeMatch[0].includes("\u534A") ? 30 : 0;
    } else {
      args.hour = Number(timeMatch[5]);
      args.minute = Number(timeMatch[6] ?? 0);
    }
  }
  return args;
}
var DATE_TOKEN = /^\d{4}-\d{2}-\d{2}$/;
var ZODIAC_TOKEN = new RegExp(`^\u5C5E?(${ZODIAC_LIST.join("|")})$`);
function parsePickArgs(raw) {
  const tokens = raw.trim().split(/\s+/).filter((token) => token.length > 0);
  const dates = [];
  let zodiac;
  const eventTokens = [];
  for (const token of tokens) {
    if (DATE_TOKEN.test(token)) {
      dates.push(token);
      continue;
    }
    const zodiacMatch = token.match(ZODIAC_TOKEN);
    if (zodiacMatch !== null && zodiac === void 0) {
      zodiac = zodiacMatch[1];
      continue;
    }
    eventTokens.push(token);
  }
  return {
    event: eventTokens.join(" "),
    ...dates.length > 0 ? { startDate: dates[0] } : {},
    ...dates.length > 1 ? { endDate: dates[1] } : {},
    ...zodiac !== void 0 ? { zodiac } : {}
  };
}
function parseLiurenArgs(raw) {
  const text = raw.trim();
  const args = {};
  if (text.length === 0) return args;
  const dateMatch = text.match(/(\d{4})[-/年](\d{1,2})[-/月](\d{1,2})日?/);
  if (dateMatch !== null) {
    const pad = (value) => value.padStart(2, "0");
    args.date = `${dateMatch[1]}-${pad(dateMatch[2])}-${pad(dateMatch[3])}`;
  }
  const hourMatch = text.match(/(\d{1,2})\s*[点时]|(\d{1,2}):(\d{2})/);
  if (hourMatch !== null) {
    const hour = Number(hourMatch[1] ?? hourMatch[2]);
    if (Number.isInteger(hour) && hour >= 0 && hour <= 23) args.hour = hour;
  }
  return args;
}
function positiveIntOf(token) {
  const value = Number(token);
  return Number.isInteger(value) && value >= 1 && String(value) === token ? value : void 0;
}
function parseMeihuaCastArgs(raw) {
  const tokens = raw.trim().split(/[\s,，]+/).filter(Boolean);
  if (tokens.length === 0 || tokens[0] !== "\u62A5\u6570" && tokens[0] !== "\u6570") return null;
  const rest = tokens.slice(1);
  const addHour = rest.includes("\u52A0\u65F6") || rest.includes("\u52A0\u65F6\u8FB0");
  const nums = rest.filter((token) => token !== "\u52A0\u65F6" && token !== "\u52A0\u65F6\u8FB0").map(positiveIntOf);
  if (nums.length !== 2 || nums[0] === void 0 || nums[1] === void 0) {
    throw new Error("\u62A5\u6570\u8D77\u5366\u9700\u8981\u4E24\u4E2A\u6B63\u6574\u6570\uFF0C\u5982\uFF1A/gua \u62A5\u6570 3 5\uFF08\u672B\u5C3E\u52A0\u300C\u52A0\u65F6\u300D\u5219\u52A8\u723B\u52A0\u65F6\u8FB0\u6570\uFF09");
  }
  return { upper: nums[0], lower: nums[1], ...addHour ? { addHour: true } : {} };
}
function buildCommands() {
  return [
    {
      name: "huangli",
      description: "\u67E5\u9EC4\u5386\uFF1A\u4ECA\u5929\u7684\u5B9C\u5FCC\u3001\u5409\u65F6\u3001\u51B2\u715E\uFF08\u53EF\u5E26\u65E5\u671F\uFF0C\u5982 /huangli 2026-12-01\uFF09",
      hint: "\u53EF\u9009\u65E5\u671F YYYY-MM-DD",
      run(rawInput) {
        const date = rawInput.trim() === "" ? void 0 : rawInput.trim();
        return renderAlmanac(buildAlmanac(date));
      }
    },
    {
      name: "bazi",
      description: '\u6392\u516B\u5B57\uFF1A/bazi 1998-08-23 14:30 \u7537\uFF08\u652F\u6301 1998\u5E748\u670823\u65E514\u70B9\u534A\u3001\u519C\u5386\u5173\u952E\u8BCD\uFF1B\u672B\u5C3E\u52A0"\u6D41\u5E74"\u9644\u5341\u5E74\u6D41\u5E74\u3001\u52A0"\u6D41\u6708"\u9644\u5F53\u5E74\u5341\u4E8C\u6D41\u6708\uFF09',
      hint: "\u51FA\u751F\u65E5\u671F [\u65F6\u95F4] [\u7537/\u5973] [\u519C\u5386] [\u6D41\u5E74] [\u6D41\u6708]",
      run(rawInput) {
        const { year, month, day, hour, minute, calendar, gender, liuNian, liuYue } = parseBaziArgs(rawInput);
        if (year === void 0 || month === void 0 || day === void 0) {
          return [
            "\u7528\u6CD5\uFF1A/bazi \u51FA\u751F\u65E5\u671F [\u65F6\u95F4] [\u7537/\u5973] [\u519C\u5386] [\u6D41\u5E74] [\u6D41\u6708]",
            "\u4F8B\uFF1A/bazi 1998-08-23 14:30 \u7537",
            "\u4F8B\uFF1A/bazi 1998\u5E748\u670823\u65E514\u70B9\u534A \u7537",
            "\u4F8B\uFF1A/bazi \u519C\u5386 1998\u5E747\u67082\u65E5 14\u70B9 \u5973",
            "\u4F8B\uFF1A/bazi 1998-08-23 14:30 \u7537 \u6D41\u5E74\uFF08\u9644\u672A\u6765\u5341\u5E74\u6D41\u5E74\u5E72\u652F\uFF09",
            "\u4F8B\uFF1A/bazi 1998-08-23 14:30 \u6D41\u6708\uFF08\u9644\u5F53\u5E74\u7ACB\u6625\u8D77\u5341\u4E8C\u6D41\u6708\uFF0C\u65E0\u9700\u6027\u522B\uFF09",
            "\u6CA1\u6709\u65F6\u8FB0\u4E5F\u80FD\u6392\uFF08\u65F6\u67F1\u6309\u5360\u4F4D\u8BA1\u7B97\u5E76\u6807\u6CE8\u4E0D\u53EF\u9760\uFF09\uFF0C\u4F46\u5EFA\u8BAE\u5E26\u65F6\u95F4\u3002"
          ].join("\n");
        }
        return renderBazi(buildBazi({
          year,
          month,
          day,
          hour,
          minute,
          calendar,
          gender,
          // 流年必须有性别（挂在大运下）；没有性别时 buildBazi 会在 notes 里说明
          ...liuNian === true ? { liuNian: true, liuNianFrom: (/* @__PURE__ */ new Date()).getFullYear(), liuNianCount: 10 } : {},
          // 流月不需要性别（按流年干支与十二节交节推算）
          ...liuYue === true ? { liuYue: true } : {}
        }));
      }
    },
    {
      name: "zeji",
      description: "\u62E9\u5409\u65E5\uFF1A/zeji \u642C\u5BB6 \u5C5E\u9A6C 2026-12-01 2026-12-31\uFF08\u65E5\u671F\u53EF\u7701\uFF0C\u7701\u7565\u65F6\u4ECE\u4ECA\u5929\u5411\u540E\u627E\u524D\u51E0\u4E2A\u597D\u65E5\u5B50\uFF09",
      hint: "\u4E8B\u9879 [\u751F\u8096] [\u8D77\u59CB\u65E5 \u7ED3\u675F\u65E5]",
      run(rawInput) {
        const args = parsePickArgs(rawInput);
        if (args.event === "") {
          return [
            "\u7528\u6CD5\uFF1A/zeji \u4E8B\u9879 [\u751F\u8096] [\u8D77\u59CB\u65E5 \u7ED3\u675F\u65E5]",
            "\u4F8B\uFF1A/zeji \u642C\u5BB6\uFF08\u4ECE\u4ECA\u5929\u5411\u540E\u627E\uFF0C\u8FD4\u56DE\u524D 5 \u4E2A\u597D\u65E5\u5B50\uFF09",
            "\u4F8B\uFF1A/zeji \u642C\u5BB6 \u5C5E\u9A6C\uFF08\u81EA\u52A8\u5254\u9664\u51B2\u9A6C\u65E5\uFF09",
            "\u4F8B\uFF1A/zeji \u5F00\u4E1A 2027-01-01 2027-01-31\uFF08\u663E\u5F0F\u8303\u56F4\uFF0C\u6700\u957F 62 \u5929\uFF09"
          ].join("\n");
        }
        return renderPick(pickDays({
          event: args.event,
          ...args.startDate !== void 0 ? { startDate: args.startDate } : {},
          ...args.endDate !== void 0 ? { endDate: args.endDate } : {},
          ...args.zodiac !== void 0 ? { zodiac: args.zodiac } : {}
        }));
      }
    },
    {
      name: "lingqian",
      description: "\u62BD\u89C2\u97F3\u7075\u7B7E\uFF1A/lingqian \u4E8B\u4E1A\uFF08\u6240\u95EE\u4E4B\u4E8B\u53EF\u7701\uFF09",
      hint: "[\u6240\u95EE\u4E4B\u4E8B]",
      run(rawInput) {
        const question = rawInput.trim();
        return renderFortune(fortuneDraw("draw", question === "" ? {} : { question }));
      }
    },
    {
      name: "liuren",
      description: "\u5C0F\u516D\u58EC\u8D77\u8BFE\uFF1A/liuren \u6216 /liuren 2026-12-01 14\u70B9\uFF08\u6309\u519C\u5386\u6708/\u65E5/\u65F6\u4E09\u6B65\u987A\u6570\u516D\u795E\uFF0C\u9644\u63A8\u6F14\u8F68\u8FF9\uFF09",
      hint: "\u53EF\u9009 \u65E5\u671F [\u5C0F\u65F6]",
      run(rawInput) {
        const { date, hour } = parseLiurenArgs(rawInput);
        return renderXiaoLiuRen(buildXiaoLiuRen(date, hour));
      }
    },
    {
      name: "gua",
      description: "\u6885\u82B1\u6613\u6570\u8D77\u5366\uFF1A/gua \u6216 /gua 2026-12-01 14\u70B9\uFF08\u65F6\u95F4\u8D77\u5366\uFF09\uFF1B/gua \u62A5\u6570 3 5\uFF08\u62A5\u6570\u8D77\u5366\uFF0C\u672B\u5C3E\u52A0\u300C\u52A0\u65F6\u300D\u5219\u52A8\u723B\u52A0\u65F6\u8FB0\u6570\uFF09",
      hint: "\u53EF\u9009 \u65E5\u671F [\u5C0F\u65F6] \uFF5C \u62A5\u6570 \u4E0A\u6570 \u4E0B\u6570 [\u52A0\u65F6]",
      run(rawInput) {
        const cast = parseMeihuaCastArgs(rawInput);
        if (cast !== null) {
          return renderGua({ method: "meihua", meihua: buildMeihua(void 0, void 0, void 0, cast) });
        }
        const { date, hour } = parseLiurenArgs(rawInput);
        return renderGua({ method: "meihua", meihua: buildMeihua(date, hour) });
      }
    },
    {
      name: "liuyao",
      description: "\u516D\u723B\u6447\u5366\uFF1A/liuyao\uFF08\u7A0B\u5E8F\u6447\uFF09\u6216 /liuyao 9 7 8 6 7 8\uFF08\u81EA\u521D\u723B\u8D77\uFF0C6 \u8001\u9634 7 \u5C11\u9633 8 \u5C11\u9634 9 \u8001\u9633\uFF09",
      hint: "[\u516D\u723B\u6570\u503C\uFF0C\u7A7A\u683C\u5206\u9694]",
      run(rawInput) {
        const text = rawInput.trim();
        const values = text === "" ? void 0 : text.split(/[\s,，]+/).map(Number);
        const p = guaPillarsOf();
        const adjustment = castClockOf(void 0, void 0).adjustment;
        return renderGua({ method: "liuyao", liuyao: buildLiuyao(values, p.dayGan, adjustment, { monthGanZhi: p.monthGanZhi, dayGanZhi: p.dayGanZhi }) });
      }
    }
  ];
}
function registerCommands(ctx) {
  const lookup = ctx.get;
  let registry;
  try {
    registry = typeof lookup === "function" ? lookup.call(ctx, "commands", false) : void 0;
  } catch {
    registry = void 0;
  }
  if (registry === void 0 || typeof registry.register !== "function") {
    ctx.logger.info("dsh-almanac: command service not available \u2014 slash commands skipped");
    return;
  }
  for (const spec of buildCommands()) {
    try {
      registry.register({
        name: spec.name,
        description: spec.description,
        input: { hint: spec.hint },
        handler: async (invocation) => {
          const input = typeof invocation.rawInput === "string" ? invocation.rawInput : "";
          try {
            return { kind: "success", text: spec.run(input) };
          } catch (error) {
            return { kind: "error", text: `/${spec.name} \u6267\u884C\u5931\u8D25\uFF1A${error instanceof Error ? error.message : String(error)}` };
          }
        }
      });
    } catch (error) {
      ctx.logger.warn(`dsh-almanac: cannot register /${spec.name} \u2014 ${error instanceof Error ? error.message : String(error)}`);
    }
  }
}

// src/calendar-store.ts
import { randomUUID as randomUUID2 } from "node:crypto";
import { mkdirSync as mkdirSync2, readFileSync as readFileSync3, renameSync as renameSync2, writeFileSync as writeFileSync2 } from "node:fs";
import { homedir as homedir2 } from "node:os";
import { dirname as dirname2, join as join2 } from "node:path";

// src/reminder-store.ts
import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync as readFileSync2, renameSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
var PENDING_LIMIT = 20;
var PENDING_TTL_MS = 24 * 60 * 60 * 1e3;
function reminderStatePath() {
  const env = process.env.DSH_HOME;
  const home = typeof env === "string" && env.trim() !== "" ? env.trim() : join(homedir(), ".dsh");
  return join(home, "almanac-reminders.json");
}
function emptyReminderState() {
  return { version: 1, lastCheck: null, notified: {}, pending: [] };
}
function loadReminderState(file) {
  const target = file ?? reminderStatePath();
  let raw;
  try {
    raw = readFileSync2(target, "utf8");
  } catch {
    return emptyReminderState();
  }
  try {
    const parsed = JSON.parse(raw);
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) return emptyReminderState();
    const record = parsed;
    const lastCheck = typeof record.lastCheck === "number" && Number.isFinite(record.lastCheck) && record.lastCheck > 0 ? record.lastCheck : null;
    const notified = {};
    if (record.notified !== null && typeof record.notified === "object" && !Array.isArray(record.notified)) {
      for (const [key, value] of Object.entries(record.notified)) {
        if (value === true) notified[key] = true;
      }
    }
    const pending = [];
    if (Array.isArray(record.pending)) {
      for (const item of record.pending) {
        if (item === null || typeof item !== "object") continue;
        const entry = item;
        if (typeof entry.id !== "string" || typeof entry.at !== "string" || typeof entry.text !== "string") continue;
        if (Number.isNaN(Date.parse(entry.at))) continue;
        pending.push({ id: entry.id, at: entry.at, text: entry.text });
      }
    }
    return { version: 1, lastCheck, notified, pending: pending.slice(-PENDING_LIMIT) };
  } catch {
    return emptyReminderState();
  }
}
function saveReminderState(state, file) {
  const target = file ?? reminderStatePath();
  try {
    mkdirSync(dirname(target), { recursive: true });
    const tmp = `${target}.tmp`;
    writeFileSync(tmp, `${JSON.stringify(state, null, 2)}
`, "utf8");
    renameSync(tmp, target);
    return true;
  } catch {
    return false;
  }
}
function prunePending(state, nowMs) {
  const pending = state.pending.filter((item) => {
    const at = Date.parse(item.at);
    return Number.isFinite(at) && nowMs - at <= PENDING_TTL_MS;
  });
  return { ...state, pending };
}
function addPending(state, items, nowMs) {
  const pruned = prunePending(state, nowMs);
  const next = items.map((item) => ({
    id: item.id ?? randomUUID(),
    at: item.at,
    text: item.text
  }));
  return { ...pruned, pending: [...pruned.pending, ...next].slice(-PENDING_LIMIT) };
}
function ackPending(state, ids) {
  const remove = new Set(ids);
  return { ...state, pending: state.pending.filter((item) => !remove.has(item.id)) };
}

// src/calendar-store.ts
function fail(code, message) {
  return { ok: false, code, message };
}
function calendarFilePath() {
  const env = process.env.DSH_HOME;
  const home = typeof env === "string" && env.trim() !== "" ? env.trim() : join2(homedir2(), ".dsh");
  return join2(home, "almanac-calendar.json");
}
function loadCalendarEvents(file) {
  let raw;
  try {
    raw = readFileSync3(file, "utf8");
  } catch {
    return [];
  }
  try {
    const parsed = JSON.parse(raw);
    const list = Array.isArray(parsed) ? parsed : typeof parsed === "object" && parsed !== null && Array.isArray(parsed.events) ? parsed.events : [];
    return list.map(normalizeStoredEvent).filter((event) => event !== null);
  } catch {
    return [];
  }
}
function saveCalendarEvents(file, events) {
  mkdirSync2(dirname2(file), { recursive: true });
  const tmp = `${file}.tmp`;
  writeFileSync2(tmp, `${JSON.stringify({ version: 1, events }, null, 2)}
`, "utf8");
  renameSync2(tmp, file);
}
function listCalendarEvents(file) {
  return loadCalendarEvents(file ?? calendarFilePath());
}
function addCalendarEvent(input, file) {
  const target = file ?? calendarFilePath();
  const parsed = normalizeEventInput(input);
  if (!parsed.ok) return fail("calendar/invalid", parsed.message);
  const events = loadCalendarEvents(target);
  if (events.length >= MAX_EVENTS) return fail("calendar/full", `\u6700\u591A\u4FDD\u5B58 ${MAX_EVENTS} \u6761\u65E5\u7A0B`);
  const event = {
    id: `ev-${randomUUID2().slice(0, 8)}`,
    ...parsed.value,
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  saveCalendarEvents(target, [...events, event]);
  return { ok: true, event };
}
function updateCalendarEvent(id, patch, file) {
  if (typeof id !== "string" || id.trim() === "") return fail("calendar/invalid", "\u7F3A\u5C11\u65E5\u7A0B id");
  const target = file ?? calendarFilePath();
  const events = loadCalendarEvents(target);
  const index = events.findIndex((event) => event.id === id);
  if (index === -1) return fail("calendar/not-found", "\u65E5\u7A0B\u4E0D\u5B58\u5728");
  const existing = events[index];
  const merged = applyEventPatch(existing, patch);
  if (!merged.ok) return fail("calendar/invalid", merged.message);
  const updated = {
    id: existing.id,
    ...merged.value,
    createdAt: existing.createdAt
  };
  const next = events.slice();
  next[index] = updated;
  saveCalendarEvents(target, next);
  return { ok: true, event: updated };
}
function removeCalendarEvent(id, file) {
  if (typeof id !== "string" || id.trim() === "") return fail("calendar/invalid", "\u7F3A\u5C11\u65E5\u7A0B id");
  const target = file ?? calendarFilePath();
  const events = loadCalendarEvents(target);
  const next = events.filter((event) => event.id !== id);
  if (next.length === events.length) return fail("calendar/not-found", "\u65E5\u7A0B\u4E0D\u5B58\u5728");
  saveCalendarEvents(target, next);
  return { ok: true, removed: id };
}
function toRpc(result) {
  if (result.ok) {
    const { ok: _ok, ...value } = result;
    return { ok: true, value };
  }
  return { ok: false, error: { code: result.code, message: result.message, details: {} } };
}
function createCalendarRpcHandler(file, reminderStateFile) {
  return async (endpoint, payload) => {
    try {
      const target = file ?? calendarFilePath();
      if (endpoint === "list") {
        return { ok: true, value: { events: loadCalendarEvents(target) } };
      }
      if (endpoint === "reminders-pending") {
        const stateTarget = reminderStateFile ?? reminderStatePath();
        const state = loadReminderState(stateTarget);
        const pruned = prunePending(state, Date.now());
        if (pruned.pending.length !== state.pending.length) saveReminderState(pruned, stateTarget);
        return { ok: true, value: { reminders: pruned.pending } };
      }
      if (endpoint === "reminders-ack") {
        const record = typeof payload === "object" && payload !== null ? payload : {};
        const ids = Array.isArray(record.ids) ? record.ids.filter((item) => typeof item === "string") : [];
        const stateTarget = reminderStateFile ?? reminderStatePath();
        saveReminderState(ackPending(loadReminderState(stateTarget), ids), stateTarget);
        return { ok: true, value: { ok: true } };
      }
      if (endpoint === "add") {
        return toRpc(addCalendarEvent(payload, target));
      }
      if (endpoint === "update") {
        const record = typeof payload === "object" && payload !== null ? payload : {};
        return toRpc(updateCalendarEvent(record.id, record.patch, target));
      }
      if (endpoint === "remove") {
        const id = typeof payload === "object" && payload !== null ? payload.id : void 0;
        return toRpc(removeCalendarEvent(id, target));
      }
      return { ok: false, error: { code: "calendar/unknown-endpoint", message: `\u672A\u77E5\u64CD\u4F5C\uFF1A${endpoint}`, details: {} } };
    } catch (error) {
      return {
        ok: false,
        error: {
          code: "calendar/internal",
          message: error instanceof Error ? error.message : String(error),
          details: {}
        }
      };
    }
  };
}

// src/case-store.ts
import { mkdirSync as mkdirSync3, readFileSync as readFileSync4, renameSync as renameSync3, writeFileSync as writeFileSync3 } from "node:fs";
import { homedir as homedir3 } from "node:os";
import { dirname as dirname3, join as join3 } from "node:path";

// src/case-core.ts
var CASE_STATUSES = ["pending", "hit", "miss", "void"];
var CASE_KIND_LABELS = {
  liuyao: "\u516D\u723B",
  meihua: "\u6885\u82B1",
  xiaoliuren: "\u5C0F\u516D\u58EC",
  lingqian: "\u7075\u7B7E",
  ziwei: "\u7D2B\u5FAE"
};
var CASES_LIMIT = 480;
var CASE_TAGS_LIMIT = 8;
var CASE_TAG_MAX_LEN = 20;
var KIND_SET = new Set(Object.keys(CASE_KIND_LABELS));
var STATUS_SET = new Set(CASE_STATUSES);
function normalizeTags(input) {
  const raw = typeof input === "string" ? input.split(/[,，、;；\s]+/) : [...input];
  const out = [];
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const tag = item.trim().slice(0, CASE_TAG_MAX_LEN);
    if (tag !== "" && !out.includes(tag)) out.push(tag);
    if (out.length >= CASE_TAGS_LIMIT) break;
  }
  return out;
}
function validateCase(raw) {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) return null;
  const r = raw;
  if (typeof r.id !== "string" || r.id.trim() === "") return null;
  if (typeof r.at !== "string" || Number.isNaN(Date.parse(r.at))) return null;
  if (typeof r.kind !== "string" || !KIND_SET.has(r.kind)) return null;
  if (typeof r.label !== "string") return null;
  if (typeof r.question !== "string") return null;
  if (typeof r.status !== "string" || !STATUS_SET.has(r.status)) return null;
  if (r.direction !== void 0 && typeof r.direction !== "string") return null;
  if (r.note !== void 0 && typeof r.note !== "string") return null;
  if (r.tags !== void 0 && !Array.isArray(r.tags)) return null;
  if (r.params === null || typeof r.params !== "object" || Array.isArray(r.params)) return null;
  const params = {};
  for (const [key, value] of Object.entries(r.params)) {
    if (typeof value !== "string") return null;
    params[key] = value;
  }
  const out = {
    id: r.id,
    at: r.at,
    kind: r.kind,
    label: r.label,
    question: r.question,
    status: r.status,
    params
  };
  if (typeof r.direction === "string" && r.direction !== "") out.direction = r.direction;
  if (typeof r.note === "string" && r.note !== "") out.note = r.note;
  if (r.tags !== void 0) {
    const tags = normalizeTags(r.tags);
    if (tags.length > 0) out.tags = tags;
  }
  if (typeof r.boardId === "string" && r.boardId.trim() !== "") out.boardId = r.boardId.trim();
  return out;
}
function filterCases(cases, status, options) {
  const query = (options?.query ?? "").trim().toLowerCase();
  const tags = options?.tags ?? [];
  return cases.filter((entry) => {
    if (status !== "all" && entry.status !== status) return false;
    if (tags.length > 0) {
      const own = entry.tags ?? [];
      if (!tags.every((tag) => own.includes(tag))) return false;
    }
    if (query !== "") {
      const haystack = [entry.label, entry.question, entry.note ?? "", entry.direction ?? "", ...entry.tags ?? []].join("\n").toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}
function setCaseTags(cases, id, tags) {
  const normalized = normalizeTags(tags);
  return cases.map((entry) => {
    if (entry.id !== id) return entry;
    const next = { ...entry };
    if (normalized.length === 0) delete next.tags;
    else next.tags = normalized;
    return next;
  });
}
function filterCasesDetailed(cases, filter = {}) {
  const base = filterCases(cases, filter.status ?? "all", { ...filter.query === void 0 ? {} : { query: filter.query }, ...filter.tags === void 0 ? {} : { tags: filter.tags } });
  const direction = filter.direction?.trim() ?? "";
  return base.filter((entry) => {
    if (filter.kind !== void 0 && entry.kind !== filter.kind) return false;
    if (direction !== "" && entry.direction !== direction) return false;
    const day = entry.at.slice(0, 10);
    if (filter.since !== void 0 && filter.since !== "" && day < filter.since) return false;
    if (filter.until !== void 0 && filter.until !== "" && day > filter.until) return false;
    return true;
  });
}
function caseStatsOf(matched) {
  const byStatus = { pending: 0, hit: 0, miss: 0, void: 0 };
  const byKind = { liuyao: 0, meihua: 0, xiaoliuren: 0, ziwei: 0, lingqian: 0 };
  const dirCounts = /* @__PURE__ */ new Map();
  const tagCounts = /* @__PURE__ */ new Map();
  for (const entry of matched) {
    byStatus[entry.status] += 1;
    byKind[entry.kind] += 1;
    const dir = entry.direction !== void 0 && entry.direction.trim() !== "" ? entry.direction : "\u672A\u586B\u5199";
    dirCounts.set(dir, (dirCounts.get(dir) ?? 0) + 1);
    for (const tag of entry.tags ?? []) tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
  }
  const toTop = (map) => [...map.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "zh-Hans-CN")).slice(0, 10).map(([name2, count]) => ({ name: name2, count }));
  return { total: matched.length, byStatus, byKind, byDirection: toTop(dirCounts), topTags: toTop(tagCounts) };
}
function addCase(cases, entry, limit = CASES_LIMIT) {
  return [entry, ...cases.filter((item) => item.id !== entry.id)].slice(0, limit);
}
function setCaseStatus(cases, id, status) {
  return cases.map((entry) => entry.id === id ? { ...entry, status } : entry);
}
function setCaseNote(cases, id, note) {
  return cases.map((entry) => {
    if (entry.id !== id) return entry;
    const next = { ...entry };
    if (note.trim() === "") delete next.note;
    else next.note = note;
    return next;
  });
}
function removeCase(cases, id) {
  return cases.filter((entry) => entry.id !== id);
}

// src/case-store.ts
function fail2(code, message) {
  return { ok: false, code, message };
}
function casesFilePath() {
  const env = process.env.DSH_HOME;
  const home = typeof env === "string" && env.trim() !== "" ? env.trim() : join3(homedir3(), ".dsh");
  return join3(home, "almanac-cases.json");
}
function sortAndLimit(cases) {
  return [...cases].sort((a, b) => (Date.parse(b.at) || 0) - (Date.parse(a.at) || 0)).slice(0, CASES_LIMIT);
}
function loadStoredCases(file) {
  let raw;
  try {
    raw = readFileSync4(file, "utf8");
  } catch {
    return [];
  }
  try {
    const parsed = JSON.parse(raw);
    const list = Array.isArray(parsed) ? parsed : typeof parsed === "object" && parsed !== null && Array.isArray(parsed.cases) ? parsed.cases : [];
    const valid = [];
    for (const item of list) {
      const entry = validateCase(item);
      if (entry !== null) valid.push(entry);
    }
    return sortAndLimit(valid);
  } catch {
    return [];
  }
}
function listStoredCases(file) {
  return loadStoredCases(file ?? casesFilePath());
}
function saveStoredCases(file, cases) {
  mkdirSync3(dirname3(file), { recursive: true });
  const tmp = `${file}.tmp`;
  writeFileSync3(tmp, `${JSON.stringify({ version: 1, cases: sortAndLimit(cases) }, null, 2)}
`, "utf8");
  renameSync3(tmp, file);
}
function upsertStoredCase(entry, file) {
  const parsed = validateCase(entry);
  if (parsed === null) return fail2("case/invalid", "\u5366\u4F8B\u5B57\u6BB5\u4E0D\u5408\u6CD5\uFF08\u9700 id/at/kind/label/question/status/params\uFF09");
  const target = file ?? casesFilePath();
  const next = addCase(listStoredCases(target), parsed, CASES_LIMIT);
  saveStoredCases(target, next);
  return { ok: true, cases: sortAndLimit(next) };
}
function patchStoredCase(id, patch, file) {
  if (typeof id !== "string" || id.trim() === "") return fail2("case/invalid", "\u7F3A\u5C11\u5366\u4F8B id");
  const target = file ?? casesFilePath();
  const existing = listStoredCases(target);
  if (!existing.some((entry) => entry.id === id)) return fail2("case/not-found", "\u5366\u4F8B\u4E0D\u5B58\u5728");
  let next = existing;
  const p = typeof patch === "object" && patch !== null ? patch : {};
  if (p.status !== void 0) {
    if (typeof p.status !== "string" || !CASE_STATUSES.includes(p.status)) {
      return fail2("case/invalid", `status \u987B\u4E3A ${CASE_STATUSES.join("/")}`);
    }
    next = setCaseStatus(next, id, p.status);
  }
  if (p.note !== void 0) {
    if (typeof p.note !== "string") return fail2("case/invalid", "note \u987B\u4E3A\u5B57\u7B26\u4E32");
    next = setCaseNote(next, id, p.note);
  }
  if (p.tags !== void 0) {
    if (typeof p.tags !== "string" && !Array.isArray(p.tags)) return fail2("case/invalid", "tags \u987B\u4E3A\u5B57\u7B26\u4E32\u6216\u5B57\u7B26\u4E32\u6570\u7EC4");
    next = setCaseTags(next, id, p.tags);
  }
  saveStoredCases(target, next);
  return { ok: true, cases: sortAndLimit(next) };
}
function removeStoredCase(id, file) {
  if (typeof id !== "string" || id.trim() === "") return fail2("case/invalid", "\u7F3A\u5C11\u5366\u4F8B id");
  const target = file ?? casesFilePath();
  const existing = listStoredCases(target);
  if (!existing.some((entry) => entry.id === id)) return fail2("case/not-found", "\u5366\u4F8B\u4E0D\u5B58\u5728");
  const next = removeCase(existing, id);
  saveStoredCases(target, next);
  return { ok: true, cases: next };
}
function mergeStoredCases(incoming, file) {
  if (!Array.isArray(incoming)) return fail2("case/invalid", "merge \u7684 cases \u987B\u4E3A\u6570\u7EC4");
  const target = file ?? casesFilePath();
  const existing = listStoredCases(target);
  const existingIds = new Set(existing.map((entry) => entry.id));
  const additions = [];
  const seenNew = /* @__PURE__ */ new Set();
  for (const raw of incoming) {
    const entry = validateCase(raw);
    if (entry === null || existingIds.has(entry.id) || seenNew.has(entry.id)) continue;
    seenNew.add(entry.id);
    additions.push(entry);
  }
  const next = sortAndLimit([...existing, ...additions]);
  if (additions.length > 0) saveStoredCases(target, next);
  return { ok: true, cases: next, added: additions.length };
}
function toRpc2(result) {
  if (result.ok) {
    const { ok: _ok, ...value } = result;
    return { ok: true, value };
  }
  return { ok: false, error: { code: result.code, message: result.message, details: {} } };
}
function createCaseRpcHandler(file) {
  return async (endpoint, payload) => {
    try {
      const target = file ?? casesFilePath();
      const record = typeof payload === "object" && payload !== null ? payload : {};
      if (endpoint === "list") {
        return { ok: true, value: { cases: listStoredCases(target) } };
      }
      if (endpoint === "upsert") {
        return toRpc2(upsertStoredCase(record.entry, target));
      }
      if (endpoint === "patch") {
        return toRpc2(patchStoredCase(record.id, record, target));
      }
      if (endpoint === "remove") {
        return toRpc2(removeStoredCase(record.id, target));
      }
      if (endpoint === "merge") {
        return toRpc2(mergeStoredCases(record.cases, target));
      }
      return { ok: false, error: { code: "case/unknown-endpoint", message: `\u672A\u77E5\u64CD\u4F5C\uFF1A${endpoint}`, details: {} } };
    } catch (error) {
      return {
        ok: false,
        error: { code: "case/internal", message: error instanceof Error ? error.message : String(error), details: {} }
      };
    }
  };
}

// src/journal-store.ts
import { mkdirSync as mkdirSync4, readFileSync as readFileSync5, renameSync as renameSync4, writeFileSync as writeFileSync4 } from "node:fs";
import { homedir as homedir4 } from "node:os";
import { dirname as dirname4, join as join4 } from "node:path";

// src/journal-core.ts
var JOURNAL_EVENT_MAX = 600;
var JOURNAL_ENTRIES_LIMIT = 1500;
var LETTER_BODY_MAX = 4e3;
var LETTERS_LIMIT = 200;
function isValidJournalDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const probe = new Date(Date.UTC(y, m - 1, d));
  return probe.getUTCFullYear() === y && probe.getUTCMonth() === m - 1 && probe.getUTCDate() === d;
}
function validateJournalEntry(raw) {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw;
  if (typeof r.date !== "string" || !isValidJournalDate(r.date)) return null;
  if (r.mood !== void 0 && !Array.isArray(r.mood)) return null;
  const mood = [];
  for (const item of Array.isArray(r.mood) ? r.mood : []) {
    if (typeof item !== "string") continue;
    const tag = item.trim().slice(0, 8);
    if (tag !== "" && !mood.includes(tag) && mood.length < 4) mood.push(tag);
  }
  if (r.event !== void 0 && typeof r.event !== "string") return null;
  const event = (typeof r.event === "string" ? r.event : "").trim().slice(0, JOURNAL_EVENT_MAX);
  let need;
  if (r.need !== void 0) {
    if (typeof r.need !== "string") return null;
    const n = r.need.trim().slice(0, 16);
    if (n !== "") need = n;
  }
  if (typeof r.updatedAt !== "string" || !Number.isFinite(Date.parse(r.updatedAt))) return null;
  if (mood.length === 0 && event === "" && need === void 0) return null;
  return {
    date: r.date,
    mood,
    event,
    ...need !== void 0 ? { need } : {},
    updatedAt: new Date(Date.parse(r.updatedAt)).toISOString()
  };
}
function sortJournalEntries(list) {
  return [...list].sort((a, b) => b.date.localeCompare(a.date)).slice(0, JOURNAL_ENTRIES_LIMIT);
}
function upsertJournalEntry(list, entry, date) {
  const rest = list.filter((item) => item.date !== date);
  if (entry !== null) {
    const valid = validateJournalEntry(entry);
    if (valid !== null) rest.push(valid);
  }
  return sortJournalEntries(rest);
}
function mergeJournalEntries(remote, local) {
  const map = /* @__PURE__ */ new Map();
  for (const item of [...remote, ...local]) {
    const valid = validateJournalEntry(item);
    if (valid === null) continue;
    const prev = map.get(valid.date);
    if (prev === void 0 || Date.parse(valid.updatedAt) >= Date.parse(prev.updatedAt)) {
      map.set(valid.date, valid);
    }
  }
  return sortJournalEntries([...map.values()]);
}
var JOURNAL_SHARE_RULES = [
  "\u4EE5\u4E0A\u662F\u6211\u81EA\u5DF1\u6311\u9009\u5E76\u786E\u8BA4\u53D1\u7ED9\u4F60\u7684\u624B\u8D26\u7247\u6BB5\uFF08\u4F60\u770B\u4E0D\u5230\u6211\u6CA1\u9009\u7684\u5185\u5BB9\uFF09\u3002\u8BF7\u7528\u300C\u966A\u4F34\u503E\u542C\u300D\u7684\u65B9\u5F0F\u56DE\u5E94\uFF1A",
  "1. \u5148\u7528\u4E24\u4E09\u53E5\u81EA\u7136\u7684\u8BDD\u544A\u8BC9\u6211\u4F60\u8BFB\u61C2\u4E86\u6211\u6B63\u5728\u7ECF\u5386\u4EC0\u4E48\u3001\u611F\u53D7\u662F\u4EC0\u4E48\uFF08\u4E0D\u8BC4\u5224\u3001\u4E0D\u6025\u7740\u8BB2\u9053\u7406\u3001\u4E0D\u529D\u6211\u201C\u60F3\u5F00\u70B9\u201D\uFF09\u3002",
  "2. \u6309\u6211\u5199\u7684\u300C\u6700\u9700\u8981\u300D\u6765\u8C03\u6574\u56DE\u5E94\u65B9\u5F0F\uFF1A\u5982\u679C\u6211\u5199\u300C\u88AB\u542C\u4E00\u542C\u300D\u6216\u300C\u53EA\u662F\u5199\u4E0B\u6765\u300D\uFF0C\u4EE5\u8BA4\u771F\u503E\u542C\u548C\u56DE\u5E94\u611F\u53D7\u4E3A\u4E3B\uFF0C\u5C11\u7ED9\u5EFA\u8BAE\uFF1B\u5982\u679C\u6211\u5199\u300C\u4E00\u70B9\u529E\u6CD5\u300D\uFF0C\u518D\u7ED9\u6211 1\u20132 \u4E2A\u5177\u4F53\u3001\u591F\u5C0F\u3001\u4ECA\u5929\u6216\u660E\u5929\u80FD\u8BD5\u7684\u529E\u6CD5\uFF1B\u5982\u679C\u6211\u5199\u300C\u4F11\u606F\u300D\uFF0C\u63D0\u9192\u6211\u5141\u8BB8\u81EA\u5DF1\u5148\u6B47\u4E00\u6B47\u3002",
  "3. \u4E0D\u8981\u7ED9\u6211\u7B97\u547D\u3001\u770B\u98CE\u6C34\u6216\u63A8\u8350\u5316\u89E3\u7269\u54C1\uFF1B\u4E0D\u8981\u5206\u6790\u6211\u7684\u516B\u5B57\u547D\u76D8\u6765\u65AD\u5B9A\u6211\u7684\u60C5\u7EEA\u6839\u6E90\uFF1B\u4E0D\u7528\u5FC3\u7406\u5B66\u540D\u8BCD\u7ED9\u6211\u8D34\u75C5\u540D\u6807\u7B7E\u3002",
  "4. \u5982\u679C\u6211\u5199\u7684\u5185\u5BB9\u91CC\u6709\u4F24\u5BB3\u81EA\u5DF1\u7684\u5FF5\u5934\u6216\u6781\u5EA6\u7EDD\u671B\uFF0C\u8BF7\u6E29\u67D4\u4F46\u660E\u786E\u5730\u628A\u5F53\u4E0B\u7684\u5B89\u5168\u653E\u5728\u6700\u524D\u9762\uFF0C\u5EFA\u8BAE\u6211\u9A6C\u4E0A\u8054\u7CFB\u8EAB\u8FB9\u53EF\u4FE1\u4EFB\u7684\u4EBA\u6216\u5F53\u5730\u4E13\u4E1A\u63F4\u52A9/\u7D27\u6025\u670D\u52A1\uFF0C\u5E76\u613F\u610F\u5148\u966A\u6211\u804A\u773C\u524D\u8FD9\u4E00\u523B\u3002"
].join("\n");
function validateFutureLetter(raw) {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw;
  if (typeof r.id !== "string" || r.id.trim() === "" || r.id.length > 48) return null;
  if (typeof r.createdAt !== "string" || !Number.isFinite(Date.parse(r.createdAt))) return null;
  if (typeof r.openOn !== "string" || !isValidJournalDate(r.openOn)) return null;
  if (typeof r.body !== "string") return null;
  const body = r.body.trim().slice(0, LETTER_BODY_MAX);
  if (body === "") return null;
  let openedAt;
  if (r.openedAt !== void 0) {
    if (typeof r.openedAt !== "string" || !Number.isFinite(Date.parse(r.openedAt))) return null;
    openedAt = new Date(Date.parse(r.openedAt)).toISOString();
  }
  return {
    id: r.id.trim(),
    createdAt: new Date(Date.parse(r.createdAt)).toISOString(),
    openOn: r.openOn,
    body,
    ...openedAt !== void 0 ? { openedAt } : {}
  };
}
function sortFutureLetters(list) {
  return [...list].sort((a, b) => a.openOn.localeCompare(b.openOn) || a.createdAt.localeCompare(b.createdAt)).slice(0, LETTERS_LIMIT);
}
function mergeFutureLetters(remote, local) {
  const map = /* @__PURE__ */ new Map();
  for (const item of [...remote, ...local]) {
    const valid = validateFutureLetter(item);
    if (valid === null) continue;
    const prev = map.get(valid.id);
    if (prev === void 0) map.set(valid.id, valid);
    else map.set(valid.id, { ...valid, ...valid.openedAt !== void 0 || prev.openedAt !== void 0 ? { openedAt: valid.openedAt ?? prev.openedAt } : {} });
  }
  return sortFutureLetters([...map.values()]);
}

// src/journal-store.ts
function fail3(code, message) {
  return { ok: false, code, message };
}
function journalFilePath() {
  const env = process.env.DSH_HOME;
  const home = typeof env === "string" && env.trim() !== "" ? env.trim() : join4(homedir4(), ".dsh");
  return join4(home, "almanac-journal.json");
}
function loadStoredJournal(file) {
  const target = file ?? journalFilePath();
  let raw;
  try {
    raw = readFileSync5(target, "utf8");
  } catch {
    return { entries: [], letters: [] };
  }
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return { entries: [], letters: [] };
    const r = parsed;
    const entries = [];
    if (Array.isArray(r.entries)) {
      for (const item of r.entries) {
        const e = validateJournalEntry(item);
        if (e !== null) entries.push(e);
      }
    }
    const letters = [];
    if (Array.isArray(r.letters)) {
      for (const item of r.letters) {
        const l = validateFutureLetter(item);
        if (l !== null) letters.push(l);
      }
    }
    return { entries: sortJournalEntries(entries), letters: sortFutureLetters(letters) };
  } catch {
    return { entries: [], letters: [] };
  }
}
function saveStoredJournal(file, data) {
  mkdirSync4(dirname4(file), { recursive: true });
  const tmp = `${file}.tmp`;
  const payload = {
    version: 1,
    entries: sortJournalEntries(data.entries),
    letters: sortFutureLetters(data.letters)
  };
  writeFileSync4(tmp, `${JSON.stringify(payload, null, 2)}
`, "utf8");
  renameSync4(tmp, file);
}
function upsertStoredJournalEntry(raw, file) {
  if (typeof raw !== "object" || raw === null) return fail3("journal/invalid", "\u624B\u8D26\u987B\u4E3A\u5BF9\u8C61");
  const date = raw.date;
  if (typeof date !== "string" || !isValidJournalDate(date)) {
    return fail3("journal/invalid", "\u624B\u8D26 date \u987B\u4E3A\u6709\u6548 YYYY-MM-DD");
  }
  const target = file ?? journalFilePath();
  const cur = loadStoredJournal(target);
  const next = {
    entries: upsertJournalEntry(cur.entries, validateJournalEntry(raw), date),
    letters: cur.letters
  };
  saveStoredJournal(target, next);
  return { ok: true, ...next };
}
function deleteStoredJournalEntry(dateRaw, file) {
  if (typeof dateRaw !== "string" || !isValidJournalDate(dateRaw)) {
    return fail3("journal/invalid", "date \u987B\u4E3A\u6709\u6548 YYYY-MM-DD");
  }
  const target = file ?? journalFilePath();
  const cur = loadStoredJournal(target);
  const next = { entries: cur.entries.filter((e) => e.date !== dateRaw), letters: cur.letters };
  saveStoredJournal(target, next);
  return { ok: true, ...next };
}
function saveStoredLetter(raw, file) {
  const letter = validateFutureLetter(raw);
  if (letter === null) return fail3("journal/invalid-letter", "\u4FE1\u4EF6\u4E0D\u5408\u6CD5\uFF08\u9700 id/createdAt/openOn \u4E0E\u975E\u7A7A body\uFF09");
  const target = file ?? journalFilePath();
  const cur = loadStoredJournal(target);
  const next = {
    entries: cur.entries,
    letters: sortFutureLetters([...cur.letters.filter((l) => l.id !== letter.id), letter])
  };
  saveStoredJournal(target, next);
  return { ok: true, ...next };
}
function markStoredLetterOpened(idRaw, file) {
  if (typeof idRaw !== "string" || idRaw.trim() === "") return fail3("journal/invalid", "\u7F3A\u5C11\u4FE1\u4EF6 id");
  const target = file ?? journalFilePath();
  const cur = loadStoredJournal(target);
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  const letters = sortFutureLetters(cur.letters.map((l) => l.id === idRaw ? { ...l, openedAt: l.openedAt ?? nowIso } : l));
  if (letters.some((l) => l.id === idRaw) && JSON.stringify(letters) !== JSON.stringify(cur.letters)) {
    saveStoredJournal(target, { entries: cur.entries, letters });
  }
  return { ok: true, entries: cur.entries, letters };
}
function deleteStoredLetter(idRaw, file) {
  if (typeof idRaw !== "string" || idRaw.trim() === "") return fail3("journal/invalid", "\u7F3A\u5C11\u4FE1\u4EF6 id");
  const target = file ?? journalFilePath();
  const cur = loadStoredJournal(target);
  const next = { entries: cur.entries, letters: cur.letters.filter((l) => l.id !== idRaw) };
  saveStoredJournal(target, next);
  return { ok: true, ...next };
}
function mergeStoredJournal(entriesRaw, lettersRaw, file) {
  const target = file ?? journalFilePath();
  const cur = loadStoredJournal(target);
  const localEntries = Array.isArray(entriesRaw) ? entriesRaw : [];
  const localLetters = Array.isArray(lettersRaw) ? lettersRaw : [];
  const next = {
    entries: mergeJournalEntries(cur.entries, localEntries),
    letters: mergeFutureLetters(cur.letters, localLetters)
  };
  saveStoredJournal(target, next);
  return { ok: true, ...next };
}
function toRpc3(result) {
  if (result.ok) {
    const { ok: _ok, ...value } = result;
    return { ok: true, value };
  }
  return { ok: false, error: { code: result.code, message: result.message, details: {} } };
}
function createJournalRpcHandler(file) {
  return async (endpoint, payload) => {
    try {
      const target = file ?? journalFilePath();
      const record = typeof payload === "object" && payload !== null ? payload : {};
      if (endpoint === "list") return { ok: true, value: loadStoredJournal(target) };
      if (endpoint === "upsertEntry") return toRpc3(upsertStoredJournalEntry(record.entry, target));
      if (endpoint === "deleteEntry") return toRpc3(deleteStoredJournalEntry(record.date, target));
      if (endpoint === "saveLetter") return toRpc3(saveStoredLetter(record.letter, target));
      if (endpoint === "markLetterOpened") return toRpc3(markStoredLetterOpened(record.id, target));
      if (endpoint === "deleteLetter") return toRpc3(deleteStoredLetter(record.id, target));
      if (endpoint === "merge") return toRpc3(mergeStoredJournal(record.entries, record.letters, target));
      return { ok: false, error: { code: "journal/unknown-endpoint", message: `\u672A\u77E5\u64CD\u4F5C\uFF1A${endpoint}`, details: {} } };
    } catch (error) {
      return {
        ok: false,
        error: { code: "journal/internal", message: error instanceof Error ? error.message : String(error), details: {} }
      };
    }
  };
}

// src/reminders-server.ts
import { randomUUID as randomUUID3 } from "node:crypto";

// src/reminder-core.ts
var REMINDER_GRACE_MS = 10 * 60 * 1e3;
var REMINDER_LOOKBACK_MS = 24 * 60 * 60 * 1e3;
var REMINDER_KEEP_KEYS = 200;
function formatRemindBefore(minutes) {
  if (minutes <= 0) return "\u51C6\u65F6";
  if (minutes % 1440 === 0) return `\u63D0\u524D ${minutes / 1440} \u5929`;
  if (minutes % 60 === 0) return `\u63D0\u524D ${minutes / 60} \u5C0F\u65F6`;
  return `\u63D0\u524D ${minutes} \u5206\u949F`;
}
function latestDueOccurrence(event, since, now) {
  const nowMs = now.getTime();
  const remindBeforeMs = event.remindBefore * 6e4;
  const occurrenceLimit = nowMs + remindBeforeMs;
  let cursor = since;
  let due = null;
  for (let i = 0; i < 10; i++) {
    const occurrence = nextOccurrence(event, cursor);
    if (occurrence === null || occurrence.getTime() > occurrenceLimit) break;
    const remindAt = occurrence.getTime() - remindBeforeMs;
    if (remindAt <= nowMs && remindAt >= since.getTime() - 1e3) due = occurrence;
    cursor = new Date(occurrence.getTime() + 1e3);
  }
  return due;
}
function computeSinceMs(nowMs, lastCheckMs) {
  let sinceMs = nowMs - REMINDER_GRACE_MS;
  if (lastCheckMs !== null && Number.isFinite(lastCheckMs)) sinceMs = Math.min(sinceMs, lastCheckMs);
  return Math.max(sinceMs, nowMs - REMINDER_LOOKBACK_MS);
}
function collectDueReminders(events, options) {
  const since = new Date(options.sinceMs);
  const now = new Date(options.nowMs);
  const notified = { ...options.notified };
  const fires = [];
  for (const event of events) {
    const occurrence = latestDueOccurrence(event, since, now);
    if (occurrence === null) continue;
    const remindAt = occurrence.getTime() - event.remindBefore * 6e4;
    const key = `${event.id}|${ymdOfLocalDate(occurrence)}|${event.time ?? "allday"}`;
    if (notified[key] === true) continue;
    notified[key] = true;
    const late = options.nowMs - remindAt > REMINDER_GRACE_MS;
    const when = event.time ?? "\u5168\u5929";
    fires.push({
      key,
      eventId: event.id,
      title: event.title,
      occurrence,
      remindAt,
      late,
      text: `${late ? "\u8865\u63D0\u9192 \xB7 " : ""}${ymdOfLocalDate(occurrence)} ${when} \xB7 ${event.title}${event.remindBefore > 0 ? `\uFF08${formatRemindBefore(event.remindBefore)}\u63D0\u9192\uFF09` : ""}`
    });
  }
  return { fires, notified };
}
function trimNotified(notified, keep = REMINDER_KEEP_KEYS) {
  const keys = Object.keys(notified);
  if (keys.length <= keep) return { ...notified };
  const trimmed = {};
  for (const key of keys.slice(keys.length - keep)) trimmed[key] = true;
  return trimmed;
}

// src/notify.ts
import { execFile } from "node:child_process";
function buildNotifyCommand(platform, title, body) {
  if (platform === "win32") {
    const titleB64 = Buffer.from(title, "utf8").toString("base64");
    const bodyB64 = Buffer.from(body, "utf8").toString("base64");
    const script = [
      "$ErrorActionPreference = 'SilentlyContinue'",
      `$title = [System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String('${titleB64}'))`,
      `$body = [System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String('${bodyB64}'))`,
      "$ok = $false",
      "try {",
      "  [Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] | Out-Null",
      "  [Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom.XmlDocument, ContentType = WindowsRuntime] | Out-Null",
      `  $xmlText = '<toast activationType="protocol" launch="dsh://open"><visual><binding template="ToastGeneric"><text>' + [System.Security.SecurityElement]::Escape($title) + '</text><text>' + [System.Security.SecurityElement]::Escape($body) + '</text></binding></visual></toast>'`,
      "  $xml = New-Object Windows.Data.Xml.Dom.XmlDocument",
      "  $xml.LoadXml($xmlText)",
      "  $toast = New-Object Windows.UI.Notifications.ToastNotification $xml",
      "  [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier('electron.app.DeepSeek Harness').Show($toast)",
      "  $ok = $true",
      "} catch {}",
      "if (-not $ok) {",
      "  Add-Type -AssemblyName System.Windows.Forms",
      "  Add-Type -AssemblyName System.Drawing",
      "  $n = New-Object System.Windows.Forms.NotifyIcon",
      "  $n.Icon = [System.Drawing.SystemIcons]::Information",
      "  $n.Visible = $true",
      "  $n.ShowBalloonTip(8000, $title, $body, [System.Windows.Forms.ToolTipIcon]::Info)",
      "  Start-Sleep -Milliseconds 9000",
      "  $n.Dispose()",
      "}"
    ].join("; ");
    const encoded = Buffer.from(script, "utf16le").toString("base64");
    return {
      command: "powershell.exe",
      args: ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-EncodedCommand", encoded]
    };
  }
  if (platform === "darwin") {
    const esc = (text) => text.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
    return {
      command: "osascript",
      args: ["-e", `display notification "${esc(body)}" with title "${esc(title)}"`]
    };
  }
  if (platform === "linux") {
    return { command: "notify-send", args: [title, body] };
  }
  return null;
}
function notifyOs(title, body, platform = process.platform) {
  const command = buildNotifyCommand(platform, title, body);
  if (command === null) return Promise.resolve({ ok: false, channel: String(platform), error: "unsupported platform" });
  const channel = platform === "win32" ? "powershell-balloon" : platform === "darwin" ? "osascript" : "notify-send";
  return new Promise((resolve) => {
    try {
      execFile(command.command, command.args, { windowsHide: true, timeout: 15e3 }, (error) => {
        if (error !== null) resolve({ ok: false, channel, error: error.message });
        else resolve({ ok: true, channel });
      });
    } catch (error) {
      resolve({ ok: false, channel, error: error instanceof Error ? error.message : String(error) });
    }
  });
}

// src/reminders-server.ts
function runReminderTick(deps = {}) {
  const nowMs = deps.now !== void 0 ? deps.now() : Date.now();
  const calendarFile = deps.calendarFile ?? calendarFilePath();
  const stateFile = deps.stateFile ?? reminderStatePath();
  const state = loadReminderState(stateFile);
  const events = listCalendarEvents(calendarFile);
  const sinceMs = computeSinceMs(nowMs, state.lastCheck);
  const { fires, notified } = collectDueReminders(events, { sinceMs, nowMs, notified: state.notified });
  let next = { ...state, notified: trimNotified(notified), lastCheck: nowMs };
  if (fires.length > 0) {
    next = addPending(
      next,
      fires.map((fire) => ({ id: randomUUID3(), at: new Date(nowMs).toISOString(), text: fire.text })),
      nowMs
    );
    saveReminderState(next, stateFile);
    const notify = deps.notify ?? ((title, body) => {
      void notifyOs(title, body).then((result) => {
        if (!result.ok) deps.logger?.warn(`dsh-almanac: reminder notification failed \u2014 ${result.error ?? result.channel}`);
      });
    });
    for (const fire of fires) {
      try {
        const maybe = notify("\u9EC4\u5386\u65E5\u7A0B", fire.text);
        if (maybe !== void 0 && typeof maybe.catch === "function") {
          void maybe.catch((error) => {
            deps.logger?.warn(`dsh-almanac: reminder notification failed \u2014 ${error instanceof Error ? error.message : String(error)}`);
          });
        }
      } catch (error) {
        deps.logger?.warn(`dsh-almanac: reminder notification failed \u2014 ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  } else if (state.lastCheck === null || nowMs - state.lastCheck >= 6e4) {
    saveReminderState(next, stateFile);
  }
  return { fired: fires.length, pending: next.pending.length };
}
function startReminderScheduler(deps = {}) {
  const intervalMs = deps.intervalMs ?? 2e4;
  const tick = () => {
    try {
      runReminderTick(deps);
    } catch (error) {
      deps.logger?.warn(`dsh-almanac: reminder tick failed \u2014 ${error instanceof Error ? error.message : String(error)}`);
    }
  };
  tick();
  const timer = setInterval(tick, intervalMs);
  if (typeof timer.unref === "function") timer.unref();
  return () => {
    clearInterval(timer);
  };
}

// src/my-almanac-store.ts
import { randomUUID as randomUUID4 } from "node:crypto";
import { mkdirSync as mkdirSync5, readFileSync as readFileSync6, renameSync as renameSync5, writeFileSync as writeFileSync5 } from "node:fs";
import { homedir as homedir5 } from "node:os";
import { dirname as dirname5, join as join5 } from "node:path";

// src/my-almanac-core.ts
import lunarPkg4 from "lunar-javascript";
var { LunarUtil: LunarUtil2 } = lunarPkg4;
var WU_XING_LIST = ["\u6728", "\u706B", "\u571F", "\u91D1", "\u6C34"];
var MAX_RELATIVES = 12;
var BIRTH_MIN = "1920-01-01";
var BIRTH_MAX = "2100-12-31";
var ZODIAC_TO_BRANCH = {
  \u9F20: "\u5B50",
  \u725B: "\u4E11",
  \u864E: "\u5BC5",
  \u5154: "\u536F",
  \u9F99: "\u8FB0",
  \u86C7: "\u5DF3",
  \u9A6C: "\u5348",
  \u7F8A: "\u672A",
  \u7334: "\u7533",
  \u9E21: "\u9149",
  \u72D7: "\u620C",
  \u732A: "\u4EA5"
};
var TEN_GOD_NOTES = {
  \u6BD4\u80A9: "\u540C\u8F88\u3001\u81EA\u4E3B\u4E0E\u5E76\u80A9\u534F\u4F5C",
  \u52AB\u8D22: "\u540C\u8F88\u7ADE\u4E89\u3001\u8D44\u6E90\u5206\u914D\u4E0E\u884C\u52A8\u529B",
  \u98DF\u795E: "\u8868\u8FBE\u3001\u4F5C\u54C1\u4EA7\u51FA\u4E0E\u65E5\u5E38\u6ECB\u517B",
  \u4F24\u5B98: "\u521B\u610F\u8868\u73B0\u3001\u7A81\u7834\u5E38\u89C4\u4E0E\u8868\u8FBE\u6B32",
  \u504F\u8D22: "\u6D41\u52A8\u8D22\u52A1\u3001\u5916\u90E8\u673A\u4F1A\u4E0E\u8D44\u6E90",
  \u6B63\u8D22: "\u7A33\u5B9A\u6536\u5165\u3001\u5B9E\u52A1\u7ECF\u8425\u4E0E\u8D23\u4EFB",
  \u4E03\u6740: "\u538B\u529B\u6311\u6218\u3001\u7ADE\u4E89\u4E0E\u679C\u65AD\u51B3\u65AD",
  \u6B63\u5B98: "\u89C4\u5219\u3001\u804C\u8D23\u3001\u540D\u5206\u4E0E\u79E9\u5E8F",
  \u504F\u5370: "\u504F\u95E8\u601D\u8003\u3001\u72EC\u7ACB\u94BB\u7814\u4E0E\u7075\u611F",
  \u6B63\u5370: "\u5B66\u4E60\u6587\u4E66\u3001\u5E87\u62A4\u652F\u6301\u4E0E\u8D35\u4EBA"
};
function branchOfZodiac(zodiac) {
  return ZODIAC_TO_BRANCH[zodiac];
}
function zodiacOfBranch(branch) {
  const index = EARTH_BRANCHES.indexOf(branch);
  const names = ["\u9F20", "\u725B", "\u864E", "\u5154", "\u9F99", "\u86C7", "\u9A6C", "\u7F8A", "\u7334", "\u9E21", "\u72D7", "\u732A"];
  return index >= 0 ? names[index] : "";
}
function validateBirthDate(raw, label) {
  if (typeof raw !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return { ok: false, message: `${label}\u9700\u4E3A\u516C\u5386\u65E5\u671F YYYY-MM-DD\uFF08\u5982 1990-06-15\uFF09` };
  }
  if (raw < BIRTH_MIN || raw > BIRTH_MAX) {
    return { ok: false, message: `${label}\u9700\u5728 ${BIRTH_MIN} \u81F3 ${BIRTH_MAX} \u4E4B\u95F4\uFF0C\u5F53\u524D\u4E3A ${raw}` };
  }
  try {
    resolveSolar(raw, label);
  } catch {
    return { ok: false, message: `${label}\u4E0D\u662F\u6709\u6548\u7684\u516C\u5386\u65E5\u671F\uFF1A${raw}` };
  }
  return { ok: true, value: raw };
}
function zodiacFromBirthDate(birthDate, hour) {
  const [year, month, day] = birthDate.split("-").map(Number);
  const chart = buildBazi({ year, month, day, ...hour !== void 0 ? { hour } : {} });
  return chart.shengXiao;
}
var personChartCache = /* @__PURE__ */ new Map();
function computePersonChart(self) {
  const cacheKey = `${self.birthDate}|${self.birthHour ?? ""}`;
  const hit = personChartCache.get(cacheKey);
  if (hit !== void 0) return hit;
  const [year, month, day] = self.birthDate.split("-").map(Number);
  const chart = buildBazi({
    year,
    month,
    day,
    ...self.birthHour !== void 0 ? { hour: self.birthHour } : {}
  });
  const yearGanZhi = chart.pillars.year;
  const dayGanZhi = chart.pillars.day;
  const brief = {
    zodiac: chart.shengXiao,
    yearBranch: branchOfGanZhi(yearGanZhi),
    yearGanZhi,
    dayGanZhi,
    dayMaster: dayGanZhi.slice(0, 1),
    dayBranch: branchOfGanZhi(dayGanZhi),
    dayWuXing: chart.wuXing.day,
    timeKnown: chart.timeKnown
  };
  if (personChartCache.size >= 64) personChartCache.clear();
  personChartCache.set(cacheKey, brief);
  return brief;
}
function normalizeProfile(input, makeId = () => Math.random().toString(36).slice(2, 10)) {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return { ok: false, message: "\u6863\u6848\u9700\u4E3A\u5BF9\u8C61\uFF08{ self?, relatives? }\uFF09" };
  }
  const record = input;
  const result = { relatives: [] };
  if (record.self !== void 0 && record.self !== null) {
    const s = record.self;
    if (typeof s !== "object" || Array.isArray(s)) {
      return { ok: false, message: "self \u9700\u4E3A\u5BF9\u8C61\uFF08{ birthDate, birthHour?, xiYongWuXing? }\uFF09" };
    }
    const sr = s;
    const birth = validateBirthDate(sr.birthDate, "\u672C\u4EBA\u51FA\u751F\u65E5\u671F");
    if (!birth.ok) return birth;
    let birthHour;
    if (sr.birthHour !== void 0 && sr.birthHour !== null && sr.birthHour !== "") {
      const h = Number(sr.birthHour);
      if (!Number.isInteger(h) || h < 0 || h > 23) {
        return { ok: false, message: "\u51FA\u751F\u65F6\u8FB0\u5C0F\u65F6\u9700\u4E3A 0-23 \u7684\u6574\u6570\uFF08\u4E0D\u586B\u8868\u793A\u65F6\u8FB0\u672A\u77E5\uFF09" };
      }
      birthHour = h;
    }
    let xiYong;
    if (sr.xiYongWuXing !== void 0 && sr.xiYongWuXing !== null && sr.xiYongWuXing !== "") {
      if (typeof sr.xiYongWuXing !== "string" || !WU_XING_LIST.includes(sr.xiYongWuXing)) {
        return { ok: false, message: `\u559C\u7528\u4E94\u884C\u9700\u4E3A ${WU_XING_LIST.join("/")} \u4E4B\u4E00` };
      }
      xiYong = sr.xiYongWuXing;
    }
    result.self = {
      birthDate: birth.value,
      ...birthHour !== void 0 ? { birthHour } : {},
      ...xiYong !== void 0 ? { xiYongWuXing: xiYong } : {}
    };
  }
  const rawList = record.relatives === void 0 ? [] : record.relatives;
  if (!Array.isArray(rawList)) {
    return { ok: false, message: "relatives \u9700\u4E3A\u6570\u7EC4" };
  }
  if (rawList.length > MAX_RELATIVES) {
    return { ok: false, message: `\u4EB2\u53CB\u6700\u591A\u4FDD\u5B58 ${MAX_RELATIVES} \u4EBA\uFF08\u5F53\u524D ${rawList.length} \u4EBA\uFF09` };
  }
  const usedIds = /* @__PURE__ */ new Set();
  for (let i = 0; i < rawList.length; i += 1) {
    const item = rawList[i];
    if (typeof item !== "object" || item === null || Array.isArray(item)) {
      return { ok: false, message: `\u7B2C ${i + 1} \u4F4D\u4EB2\u53CB\u9700\u4E3A\u5BF9\u8C61` };
    }
    const r = item;
    const label = typeof r.label === "string" ? r.label.trim() : "";
    if (label === "" || label.length > 20) {
      return { ok: false, message: `\u7B2C ${i + 1} \u4F4D\u4EB2\u53CB\u7684\u79F0\u547C\u9700\u4E3A 1-20 \u4E2A\u5B57\uFF08\u5982\u300C\u5988\u5988\u300D\u300C\u5408\u4F19\u4EBA\u300D\uFF09` };
    }
    let birthDate;
    let zodiac;
    if (r.birthDate !== void 0 && r.birthDate !== null && r.birthDate !== "") {
      const bd = validateBirthDate(r.birthDate, `\u300C${label}\u300D\u51FA\u751F\u65E5\u671F`);
      if (!bd.ok) return bd;
      birthDate = bd.value;
      zodiac = zodiacFromBirthDate(birthDate);
    } else {
      const z = typeof r.zodiac === "string" ? r.zodiac.trim() : "";
      if (branchOfZodiac(z) === void 0) {
        return { ok: false, message: `\u300C${label}\u300D\u672A\u586B\u51FA\u751F\u65E5\u671F\u65F6\uFF0C\u9700\u9009\u62E9\u751F\u8096\uFF08${Object.keys(ZODIAC_TO_BRANCH).join("/")}\uFF09` };
      }
      zodiac = z;
    }
    let id = typeof r.id === "string" && r.id.trim() !== "" ? r.id.trim().slice(0, 40) : makeId();
    while (usedIds.has(id)) id = `${id}-${i}`;
    usedIds.add(id);
    result.relatives.push({
      id,
      label,
      ...birthDate !== void 0 ? { birthDate } : {},
      zodiac
    });
  }
  return { ok: true, value: result };
}
function toneOfRelation(relation) {
  if (relation === "\u516D\u5408" || relation === "\u4E09\u5408") return "harmony";
  if (relation !== void 0) return "clash";
  return "neutral";
}
function relationText(subject, branch, relation) {
  if (relation === void 0) return `${subject}\uFF08${branch}\uFF09\uFF1A\u4E0E\u4ECA\u65E5\u65E5\u652F\u65E0\u7279\u6B8A\u51B2\u5408`;
  if (relation === "\u516D\u51B2") return `${subject}\uFF08${branch}\uFF09\uFF1A\u4ECA\u65E5\u65E5\u652F\u4E0E\u4E4B\u516D\u51B2`;
  return `${subject}\uFF08${branch}\uFF09\uFF1A\u4E0E\u4ECA\u65E5\u65E5\u652F\u4E3A${relation}`;
}
function taiSuiOf(branch, yearGanZhi) {
  const yearBranch = branchOfGanZhi(yearGanZhi);
  const relations = taiSuiRelations(branch, yearBranch);
  const who = `\u5E74\u652F${branch}\uFF08${zodiacOfBranch(branch)}\uFF09\u5BF9\u6D41\u5E74${yearGanZhi}\uFF08${zodiacOfBranch(yearBranch)}\uFF09`;
  return {
    yearGanZhi,
    yearBranch,
    taiSuiZodiac: zodiacOfBranch(yearBranch),
    branch,
    relations,
    isFan: relations.length > 0,
    note: relations.length === 0 ? `${who}\uFF1A\u65E0\u503C/\u51B2/\u5211/\u5BB3/\u7834\u5173\u7CFB\uFF0C\u4E0D\u72AF\u592A\u5C81` : `${who}\uFF1A${relations.join("\u3001")}\uFF08${relations.map((item) => TAI_SUI_NOTES[item]).join("\uFF1B")}\uFF09`
  };
}
var STEM_WU_XING = {
  \u7532: "\u6728",
  \u4E59: "\u6728",
  \u4E19: "\u706B",
  \u4E01: "\u706B",
  \u620A: "\u571F",
  \u5DF1: "\u571F",
  \u5E9A: "\u91D1",
  \u8F9B: "\u91D1",
  \u58EC: "\u6C34",
  \u7678: "\u6C34"
};
var BRANCH_WU_XING = {
  \u5B50: "\u6C34",
  \u4E11: "\u571F",
  \u5BC5: "\u6728",
  \u536F: "\u6728",
  \u8FB0: "\u571F",
  \u5DF3: "\u706B",
  \u5348: "\u706B",
  \u672A: "\u571F",
  \u7533: "\u91D1",
  \u9149: "\u91D1",
  \u620C: "\u571F",
  \u4EA5: "\u6C34"
};
function dayWuXingPair(dayGanZhi) {
  const gan = dayGanZhi.slice(0, 1);
  const zhi = branchOfGanZhi(dayGanZhi);
  return { gan: STEM_WU_XING[gan] ?? "", zhi: BRANCH_WU_XING[zhi] ?? "" };
}
function personalDayInsight(profile, date, options) {
  const solar = resolveSolar(date, "date");
  const lunar = solar.getLunar();
  const dayGanZhi = lunar.getDayInGanZhi();
  const dayGan = dayGanZhi.slice(0, 1);
  const dayBranch = branchOfGanZhi(dayGanZhi);
  const ymd = `${solar.getYear()}-${String(solar.getMonth()).padStart(2, "0")}-${String(solar.getDay()).padStart(2, "0")}`;
  const includeTaiSui = options?.taiSui !== false;
  const yearGanZhi = includeTaiSui ? lunar.getYearInGanZhi() : "";
  const notes = [
    "\u5173\u7CFB\u5747\u6309\u516B\u5B57\u7ACB\u6625\u53E3\u5F84\u4E0E\u4F20\u7EDF\u5730\u652F/\u5341\u795E\u89C4\u5219\u5217\u51FA\uFF0C\u53EA\u63CF\u8FF0\u4F20\u7EDF\u8BF4\u6CD5\uFF0C\u4E0D\u5224\u65AD\u5409\u51F6\u3002"
  ];
  const summaryLines = [];
  const out = {
    date: ymd,
    dayGanZhi,
    dayWuXing: dayWuXingPair(dayGanZhi),
    relatives: [],
    summaryLines,
    notes
  };
  if (profile.self !== void 0) {
    const chart = computePersonChart(profile.self);
    const tenGod = LunarUtil2.SHI_SHEN[`${chart.dayMaster}${dayGan}`] ?? "";
    const yearRel = branchRelation(dayBranch, chart.yearBranch);
    const dayRel = branchRelation(dayBranch, chart.dayBranch);
    const yearItem = {
      subject: `\u672C\u4EBA\u5E74\u652F\uFF08${chart.yearBranch}\xB7\u8096${chart.zodiac}\uFF09`,
      branch: chart.yearBranch,
      ...yearRel !== void 0 ? { relation: yearRel } : {},
      tone: toneOfRelation(yearRel),
      text: relationText(`\u672C\u4EBA\u5E74\u652F\uFF08${chart.yearBranch}\xB7\u8096${chart.zodiac}\uFF09`, chart.yearBranch, yearRel)
    };
    const dayItem = {
      subject: `\u672C\u4EBA\u65E5\u652F\uFF08${chart.dayBranch}\uFF09`,
      branch: chart.dayBranch,
      ...dayRel !== void 0 ? { relation: dayRel } : {},
      tone: toneOfRelation(dayRel),
      text: relationText(`\u672C\u4EBA\u65E5\u652F\uFF08${chart.dayBranch}\uFF09`, chart.dayBranch, dayRel)
    };
    let xiYongNote;
    if (profile.self.xiYongWuXing !== void 0) {
      const pair = out.dayWuXing;
      const present = pair.gan === profile.self.xiYongWuXing || pair.zhi === profile.self.xiYongWuXing;
      xiYongNote = present ? `\u4ECA\u65E5\u5E72\u652F\u672C\u6C14\u4E94\u884C\uFF08${pair.gan}\u3001${pair.zhi}\uFF09\u542B\u4F60\u81EA\u586B\u7684\u559C\u7528\u4E94\u884C\u300C${profile.self.xiYongWuXing}\u300D` : `\u4ECA\u65E5\u5E72\u652F\u672C\u6C14\u4E94\u884C\uFF08${pair.gan}\u3001${pair.zhi}\uFF09\u672A\u51FA\u73B0\u4F60\u81EA\u586B\u7684\u559C\u7528\u4E94\u884C\u300C${profile.self.xiYongWuXing}\u300D\uFF08\u672A\u8BA1\u85CF\u5E72\u4E0E\u65FA\u8870\uFF09`;
    }
    out.self = {
      zodiac: chart.zodiac,
      dayMaster: chart.dayMaster,
      dayMasterWuXing: chart.dayWuXing.slice(0, 1),
      tenGod,
      tenGodNote: TEN_GOD_NOTES[tenGod] ?? "",
      yearRelation: yearItem,
      dayBranchRelation: dayItem,
      ...xiYongNote !== void 0 ? { xiYongNote } : {},
      ...includeTaiSui ? { taiSui: taiSuiOf(chart.yearBranch, yearGanZhi) } : {}
    };
    const yearShort = yearRel !== void 0 ? `\u4E0E\u4F60\u751F\u8096\uFF08${chart.zodiac}\uFF09${yearRel}` : `\u4E0E\u4F60\u751F\u8096\uFF08${chart.zodiac}\uFF09\u65E0\u7279\u6B8A\u51B2\u5408`;
    summaryLines.push(`${tenGod !== "" ? `\u4ECA\u65E5\u4E3A\u300C${tenGod}\u300D\u65E5\uFF08${out.self.tenGodNote.split("\u3001")[0]}\uFF09\xB7 ` : ""}${yearShort}`);
    if (dayRel !== void 0) {
      summaryLines.push(`\u4E0E\u4F60\u65E5\u652F\uFF08${chart.dayBranch}\uFF09\u4E3A${dayRel}${dayRel === "\u516D\u51B2" ? "\uFF08\u4F20\u7EDF\u4E0A\u91CD\u65E5\u652F\u9022\u51B2\uFF09" : ""}`);
    } else if (xiYongNote !== void 0) {
      summaryLines.push(xiYongNote);
    }
  }
  for (const rel of profile.relatives) {
    const branch = branchOfZodiac(rel.zodiac) ?? "";
    const relation = branchRelation(dayBranch, branch);
    const isChong = relation === "\u516D\u51B2";
    const note = isChong ? `\u4ECA\u65E5\uFF08${dayBranch}\u65E5\uFF09\u51B2\u300C${rel.label}\u300D\u751F\u8096\uFF08${rel.zodiac}\xB7${branch}\uFF09` : relation !== void 0 ? `\u4ECA\u65E5\u4E0E\u300C${rel.label}\u300D\u751F\u8096\u4E3A${relation}` : `\u4ECA\u65E5\u4E0E\u300C${rel.label}\u300D\u751F\u8096\u65E0\u7279\u6B8A\u51B2\u5408`;
    out.relatives.push({
      id: rel.id,
      label: rel.label,
      zodiac: rel.zodiac,
      branch,
      ...relation !== void 0 ? { relation } : {},
      isChong,
      note,
      ...includeTaiSui && branch !== "" ? { taiSui: taiSuiOf(branch, yearGanZhi) } : {}
    });
  }
  if (includeTaiSui && (profile.self !== void 0 || profile.relatives.length > 0)) {
    notes.push("\u72AF\u592A\u5C81\u6309\u6D41\u5E74\u5730\u652F\uFF08\u7ACB\u6625\u6362\u5E74\uFF09\u4E0E\u672C\u547D\u5E74\u652F\u7684\u503C/\u51B2/\u5211/\u5BB3/\u7834\u5173\u7CFB\u5217\u51FA\uFF1B\u81EA\u5211\u6309\u7ECF\u5178\u5B9A\u4E49\u53EA\u8BA4\u540C\u652F\uFF08\u5373\u503C\u592A\u5C81\uFF09\uFF0C\u90E8\u5206\u5386\u4E66\u628A\u8FB0\u5348\u9149\u4EA5\u4E92\u89C1\u4E5F\u8BB0\u4F5C\u5211\u592A\u5C81\uFF0C\u53E3\u5F84\u4E0D\u540C\u3002\u53EA\u63CF\u8FF0\u4F20\u7EDF\u8BF4\u6CD5\uFF0C\u4E0D\u5224\u65AD\u5409\u51F6\uFF1B\u300C\u5B89\u592A\u5C81\u300D\u662F\u6C11\u95F4\u4E60\u4FD7\u3002");
  }
  const clashed = out.relatives.filter((item) => item.isChong);
  if (clashed.length > 0) {
    summaryLines.push(`\u4ECA\u65E5\u51B2\u4EB2\u53CB\uFF1A${clashed.map((item) => `${item.label}\uFF08\u8096${item.zodiac}\uFF09`).join("\u3001")}`);
  } else if (out.relatives.length > 0) {
    summaryLines.push("\u4ECA\u65E5\u65E0\u4EB2\u53CB\u751F\u8096\u9022\u51B2");
  }
  if (profile.self === void 0) {
    notes.push("\u5C1A\u672A\u586B\u5199\u672C\u4EBA\u51FA\u751F\u65E5\u671F\uFF1A\u53EA\u663E\u793A\u4EB2\u53CB\u907F\u51B2\uFF1B\u586B\u672C\u4EBA\u51FA\u751F\u65E5\u671F\u540E\u53EF\u770B\u4ECA\u65E5\u5341\u795E\u4E0E\u672C\u4EBA\u5E74\u652F/\u65E5\u652F\u5173\u7CFB\u3002");
  } else if (profile.self.birthHour === void 0) {
    notes.push("\u672A\u586B\u672C\u4EBA\u51FA\u751F\u5C0F\u65F6\uFF1A\u5E74\u67F1\u751F\u8096\u4E0E\u65E5\u67F1\u4E0D\u53D7\u5F71\u54CD\uFF1B\u82E5\u751F\u4E8E\u7ACB\u6625\u4EA4\u8282\u5F53\u65E5\u4E34\u754C\u65F6\u523B\uFF0C\u5E74\u67F1\u9700\u53E6\u6838\u65F6\u523B\u3002");
  }
  if (profile.self?.xiYongWuXing !== void 0) {
    notes.push("\u559C\u7528\u4E94\u884C\u4E3A\u4F60\u624B\u52A8\u586B\u5199\uFF08\u559C\u7528\u795E\u5404\u6D41\u6D3E\u5224\u5B9A\u4E0D\u4E00\uFF0C\u63D2\u4EF6\u4E0D\u81EA\u52A8\u65AD\u5B9A\uFF09\uFF1B\u672A\u586B\u559C\u7528\u5219\u53EA\u5217\u5341\u795E\u4E0E\u5730\u652F\u5173\u7CFB\u3002");
  }
  return out;
}

// src/my-almanac-store.ts
function profileFilePath() {
  const env = process.env.DSH_HOME;
  const home = typeof env === "string" && env.trim() !== "" ? env.trim() : join5(homedir5(), ".dsh");
  return join5(home, "almanac-profile.json");
}
function emptyProfile() {
  return { relatives: [] };
}
function loadProfile(file) {
  const target = file ?? profileFilePath();
  let text;
  try {
    text = readFileSync6(target, "utf8");
  } catch {
    return emptyProfile();
  }
  try {
    const parsed = JSON.parse(text);
    const normalized = normalizeProfile(parsed, () => randomUUID4().slice(0, 8));
    return normalized.ok ? normalized.value : emptyProfile();
  } catch {
    return emptyProfile();
  }
}
function saveProfile(profile, file) {
  const target = file ?? profileFilePath();
  mkdirSync5(dirname5(target), { recursive: true });
  const tmp = `${target}.tmp`;
  writeFileSync5(tmp, `${JSON.stringify({ version: 1, ...profile }, null, 2)}
`, "utf8");
  renameSync5(tmp, target);
}
function updateProfile(input, file) {
  const parsed = normalizeProfile(input, () => randomUUID4().slice(0, 8));
  if (!parsed.ok) return { ok: false, code: "profile/invalid", message: parsed.message };
  try {
    saveProfile(parsed.value, file);
  } catch (error) {
    return { ok: false, code: "profile/io", message: `\u4FDD\u5B58\u6863\u6848\u5931\u8D25\uFF1A${error instanceof Error ? error.message : String(error)}` };
  }
  return { ok: true, profile: parsed.value };
}
function createProfileRpcHandler(file) {
  return async (endpoint, payload) => {
    if (endpoint === "get") {
      return { ok: true, value: { profile: loadProfile(file) } };
    }
    if (endpoint === "save") {
      const result = updateProfile(payload, file);
      if (result.ok) return { ok: true, value: { profile: result.profile } };
      return { ok: false, error: { code: result.code, message: result.message, details: {} } };
    }
    return { ok: false, error: { code: "profile/unknown-endpoint", message: `\u672A\u77E5\u7AEF\u70B9\uFF1A${endpoint}`, details: {} } };
  };
}

// src/pick-workbench-core.ts
var PLAN_MAX_DAYS = 180;
var PLAN_DEFAULT_DAYS = 60;
var PLAN_MAX_LIMIT = 12;
var PLAN_DEFAULT_LIMIT = 6;
var HOUR_RANGES = {
  \u5B50: "23:00\u201301:00",
  \u4E11: "01:00\u201303:00",
  \u5BC5: "03:00\u201305:00",
  \u536F: "05:00\u201307:00",
  \u8FB0: "07:00\u201309:00",
  \u5DF3: "09:00\u201311:00",
  \u5348: "11:00\u201313:00",
  \u672A: "13:00\u201315:00",
  \u7533: "15:00\u201317:00",
  \u9149: "17:00\u201319:00",
  \u620C: "19:00\u201321:00",
  \u4EA5: "21:00\u201323:00"
};
var JIANCHU_SCORES = {
  \u6210: 10,
  \u5F00: 10,
  \u9664: 6,
  \u5B9A: 6,
  \u6267: 6,
  \u5371: 3,
  \u5EFA: -3,
  \u6EE1: -3,
  \u5E73: -3,
  \u6536: -3,
  \u95ED: -3,
  \u7834: -3
};
var JIANCHU_RULE_TEXT = "\u5EFA\u9664\u53E3\u8BC0\u300C\u5EFA\u6EE1\u5E73\u6536\u9ED1\uFF0C\u9664\u5371\u5B9A\u6267\u9EC4\uFF0C\u6210\u5F00\u7686\u53EF\u7528\uFF0C\u95ED\u7834\u4E0D\u76F8\u5F53\u300D";
var PLAN_SCORING_NOTES = [
  "\u9EC4\u5386\u5B9C\u8BE5\u4E8B\u9879 +30\uFF08\u9009\u300C\u53EA\u8981\u9EC4\u5386\u5B9C\u8BE5\u4E8B\u9879\u300D\u65F6\u672A\u660E\u786E\u65E5\u5DF2\u5148\u88AB\u5254\u9664\uFF09",
  "\u503C\u795E\u9EC4\u9053\u65E5 +10\uFF1B\u9ED1\u9053\u65E5 -5",
  `\u5EFA\u9664\u5341\u4E8C\u795E\u6309${JIANCHU_RULE_TEXT}\uFF1A\u6210\u3001\u5F00 +10\uFF1B\u9664\u3001\u5B9A\u3001\u6267 +6\uFF1B\u5371 +3\uFF1B\u5EFA\u3001\u6EE1\u3001\u5E73\u3001\u6536\u3001\u95ED\u3001\u7834 -3`,
  "\u6240\u9009\u65F6\u6BB5\u5185\u9EC4\u9053\u5409\u65F6 \u22652 \u4E2A +8\uFF1B1 \u4E2A +4\uFF08\u5DF2\u5254\u9664\u4E0E\u53C2\u4E0E\u8005\u751F\u8096\u516D\u51B2\u7684\u65F6\u8FB0\uFF09",
  "\u504F\u597D\u5468\u672B +8\uFF08\u4EC5\u8F6F\u504F\u597D\uFF1B\u300C\u53EA\u8981\u5468\u672B\u300D\u662F\u786C\u6761\u4EF6\uFF09",
  "\u4E0E\u53C2\u4E0E\u8005\u751F\u8096\u516D\u5408/\u4E09\u5408\uFF1A\u6BCF\u4EBA +4\uFF0C\u6700\u591A +8",
  "\u5173\u95ED\u300C\u907F\u5F00\u51B2\u53C2\u4E0E\u8005\u751F\u8096\u300D\u540E\uFF1A\u5F53\u65E5\u51B2\u53C2\u4E0E\u8005\u751F\u8096 -20 \u5E76\u6807\u300C\u5DF2\u4FDD\u7559\u300D"
];
function participantsFromProfile(profile, options) {
  const out = [];
  const includeSelf = options?.includeSelf !== false;
  if (includeSelf && profile.self !== void 0) {
    try {
      const chart = computePersonChart(profile.self);
      out.push({ label: "\u672C\u4EBA\uFF08\u6211\uFF09", branch: chart.yearBranch });
    } catch {
    }
  }
  const ids = options?.relativeIds ?? null;
  for (const rel of profile.relatives) {
    if (ids !== null && !ids.includes(rel.id)) continue;
    const branch = branchOfZodiac(rel.zodiac);
    if (branch !== void 0) out.push({ label: rel.label, branch });
  }
  return out;
}
function startHourOf(start) {
  const h = Number(start.slice(0, 2));
  return Number.isFinite(h) ? h : 0;
}
function inTimeWindow(start, window) {
  if (window === "any") return true;
  const h = startHourOf(start);
  return window === "morning" ? h >= 7 && h < 12 : h >= 12 && h < 18;
}
function luckyHoursFor(day, options) {
  const window = options.timeWindow ?? "any";
  const participants = options.participants ?? [];
  const avoidClash = options.avoidClash !== false;
  const out = [];
  for (const slot of day.times) {
    if (slot.tianShenLuck !== "\u5409") continue;
    if (!inTimeWindow(slot.start, window)) continue;
    if (avoidClash && participants.some((p) => branchRelation(slot.name, p.branch) === "\u516D\u51B2")) continue;
    const range = HOUR_RANGES[slot.name] ?? "";
    out.push({
      start: slot.start,
      name: slot.name,
      ganZhi: slot.ganZhi,
      label: range !== "" ? `${slot.name}\u65F6\uFF08${range}\uFF09` : `${slot.name}\u65F6`
    });
    if (out.length >= 4) break;
  }
  return out;
}
function normalizeDate(raw, label) {
  const solar = resolveSolar(raw, label);
  return solar.toYmd();
}
function planPickDays(options) {
  const event = typeof options.event === "string" ? options.event.trim() : "";
  if (event === "") throw new Error("event is required (e.g. \u642C\u5BB6 / \u7ED3\u5A5A / \u5F00\u4E1A / \u7B7E\u7EA6)");
  const startRaw = options.startDate !== void 0 && options.startDate !== "" ? options.startDate : void 0;
  const endRaw = options.endDate !== void 0 && options.endDate !== "" ? options.endDate : void 0;
  const startSolar = resolveSolar(startRaw, "startDate");
  const startYmd = startSolar.toYmd();
  let span;
  if (endRaw !== void 0) {
    const endYmd = normalizeDate(endRaw, "endDate");
    span = daysBetween(startYmd, endYmd) + 1;
    if (span < 1) throw new Error(`endDate (${endYmd}) must be on or after startDate (${startYmd})`);
  } else {
    span = options.days ?? PLAN_DEFAULT_DAYS;
  }
  if (!Number.isInteger(span) || span < 1 || span > PLAN_MAX_DAYS) {
    throw new Error(`date range must be 1-${PLAN_MAX_DAYS} days, got ${span}`);
  }
  const limit = Math.min(Math.max(Math.floor(options.limit ?? PLAN_DEFAULT_LIMIT), 1), PLAN_MAX_LIMIT);
  const avoidClash = options.avoidClash !== false;
  const requireYi = options.requireYi !== false;
  const weekendOnly = options.weekendOnly === true;
  const preferWeekend = options.preferWeekend === true;
  const timeWindow = options.timeWindow ?? "any";
  const participants = (options.participants ?? []).filter((p) => p.branch !== "" && p.label !== "");
  const excludeSet = /* @__PURE__ */ new Set();
  for (const raw of options.excludeDates ?? []) {
    if (typeof raw === "string" && raw.trim() !== "") excludeSet.add(normalizeDate(raw.trim(), "excludeDates"));
  }
  const resolvedTerms = judgeEvent(buildAlmanac(startYmd), event).resolvedTerms;
  const endSolar = startSolar.next(span - 1);
  const rangeEnd = endSolar.toYmd();
  const excluded = {
    scanned: span,
    byEventJi: 0,
    notYi: 0,
    byClash: 0,
    byWeekend: 0,
    manualExcluded: 0,
    kept: 0
  };
  const result = {
    event,
    matchedEvent: resolvedTerms.length > 0,
    resolvedTerms,
    rangeStart: startYmd,
    rangeEnd,
    totalDays: span,
    participants,
    options: { avoidClash, requireYi, weekendOnly, preferWeekend, timeWindow, limit },
    excluded,
    totalCandidates: 0,
    candidates: [],
    scoringNotes: [...PLAN_SCORING_NOTES],
    notes: [],
    disclaimer: DISCLAIMER
  };
  if (resolvedTerms.length === 0) {
    result.availableTerms = [...ALMANAC_TERMS.filter(
      (term) => term.length >= 2 && term !== "\u8BF8\u4E8B\u4E0D\u5B9C" && term !== "\u65E0" && term !== "\u9980\u4E8B\u52FF\u53D6"
    )];
    result.notes.push(`\u4E8B\u9879 "${event}" \u672A\u5339\u914D\u5230\u9EC4\u5386\u8BCD\u6761\uFF1B\u8BF7\u4ECE availableTerms \u9009\u4E00\u4E2A\u6807\u51C6\u8BF4\u6CD5\uFF08\u5982 \u79FB\u5F99/\u5165\u5B85/\u5AC1\u5A36/\u5F00\u5E02/\u7ACB\u5238/\u51FA\u884C\uFF09\u3002`);
    return result;
  }
  const scored = [];
  for (let i = 0; i < span; i += 1) {
    const solar = startSolar.next(i);
    const date = solar.toYmd();
    if (excludeSet.has(date)) {
      excluded.manualExcluded += 1;
      continue;
    }
    const almanac = buildAlmanac(date);
    const verdict = judgeEvent(almanac, event);
    if (verdict.verdict === "\u5FCC" || verdict.verdict === "\u4E0D\u5B9C") {
      excluded.byEventJi += 1;
      continue;
    }
    if (verdict.verdict === "\u672A\u660E\u786E" && requireYi) {
      excluded.notYi += 1;
      continue;
    }
    const weekday = `\u5468${solar.getWeekInChinese()}`;
    if (weekendOnly && weekday !== "\u5468\u516D" && weekday !== "\u5468\u65E5") {
      excluded.byWeekend += 1;
      continue;
    }
    const dayBranch = branchOfGanZhi(almanac.ganzhi.day);
    const clashed = participants.filter((p) => branchRelation(dayBranch, p.branch) === "\u516D\u51B2");
    if (clashed.length > 0 && avoidClash) {
      excluded.byClash += 1;
      continue;
    }
    excluded.kept += 1;
    const factors = [];
    const notes = [];
    if (verdict.verdict === "\u5B9C") {
      factors.push({ label: `\u9EC4\u5386\u5B9C\u300C${resolvedTerms.join(" / ")}\u300D`, points: 30 });
    } else {
      factors.push({ label: "\u9EC4\u5386\u672A\u660E\u786E\u5217\u5165\u5B9C\u9879", points: 0 });
    }
    if (almanac.tianShenType === "\u9EC4\u9053") {
      factors.push({ label: `\u9EC4\u9053\u65E5\uFF08\u503C\u795E ${almanac.tianShen}\uFF09`, points: 10 });
    } else {
      factors.push({ label: `\u9ED1\u9053\u65E5\uFF08\u503C\u795E ${almanac.tianShen}\uFF09`, points: -5 });
    }
    const jianchu = JIANCHU_SCORES[almanac.zhiXing] ?? 0;
    if (jianchu !== 0) {
      factors.push({ label: `\u5EFA\u9664 ${almanac.zhiXing}\u65E5\uFF08${JIANCHU_RULE_TEXT}\uFF09`, points: jianchu });
    }
    const luckyHours = luckyHoursFor(almanac, { timeWindow, participants, avoidClash });
    if (luckyHours.length >= 2) {
      factors.push({ label: `\u6240\u9009\u65F6\u6BB5\u5185\u9EC4\u9053\u5409\u65F6 ${luckyHours.length} \u4E2A`, points: 8 });
    } else if (luckyHours.length === 1) {
      factors.push({ label: "\u6240\u9009\u65F6\u6BB5\u5185\u9EC4\u9053\u5409\u65F6 1 \u4E2A", points: 4 });
    }
    const isWeekend = weekday === "\u5468\u516D" || weekday === "\u5468\u65E5";
    if (preferWeekend && !weekendOnly && isWeekend) {
      factors.push({ label: "\u5468\u672B\uFF08\u504F\u597D\u52A0\u5206\uFF09", points: 8 });
    }
    let harmonyPoints = 0;
    for (const p of participants) {
      const rel = branchRelation(dayBranch, p.branch);
      if ((rel === "\u516D\u5408" || rel === "\u4E09\u5408") && harmonyPoints < 8) {
        factors.push({ label: `\u4E0E\u300C${p.label}\u300D\u751F\u8096${rel}`, points: 4 });
        harmonyPoints += 4;
      }
    }
    if (clashed.length > 0) {
      const names = clashed.map((p) => `${p.label}\uFF08${p.branch}\uFF09`).join("\u3001");
      factors.push({ label: `\u4ECA\u65E5\u51B2 ${names}\uFF08\u5DF2\u6309\u8BBE\u7F6E\u4FDD\u7559\uFF09`, points: -20 });
      notes.push(`\u4ECA\u65E5\u65E5\u652F ${dayBranch} \u4E0E ${names} \u751F\u8096\u516D\u51B2\u2014\u2014\u4F60\u5173\u95ED\u4E86\u300C\u907F\u5F00\u51B2\u751F\u8096\u300D\uFF0C\u4EC5\u4F5C\u63D0\u793A\u3002`);
    }
    const score = factors.reduce((sum, f) => sum + f.points, 0);
    scored.push({
      date,
      weekday,
      lunarText: almanac.lunarText,
      dayGanZhi: almanac.ganzhi.day,
      zhiXing: almanac.zhiXing,
      tianShen: almanac.tianShen,
      tianShenType: almanac.tianShenType,
      chongZodiac: almanac.chongSha.zodiac,
      verdict: verdict.verdict === "\u5B9C" ? "\u5B9C" : "\u672A\u660E\u786E",
      score,
      factors,
      luckyHours,
      notes
    });
  }
  scored.sort((a, b) => b.score - a.score || a.date.localeCompare(b.date));
  result.totalCandidates = scored.length;
  result.candidates = scored.slice(0, limit);
  if (scored.length === 0) {
    result.notes.push(
      `\u8303\u56F4\u5185 ${span} \u5929\u6CA1\u6709\u6EE1\u8DB3\u5168\u90E8\u786C\u6761\u4EF6\u7684\u5019\u9009\uFF1A\u9EC4\u5386\u5FCC/\u4E0D\u5B9C ${excluded.byEventJi} \u5929\u3001\u672A\u660E\u786E ${excluded.notYi} \u5929\u3001\u51B2\u53C2\u4E0E\u8005\u751F\u8096 ${excluded.byClash} \u5929\u3001\u975E\u5468\u672B ${excluded.byWeekend} \u5929\u3001\u624B\u52A8\u6392\u9664 ${excluded.manualExcluded} \u5929\u3002\u53EF\u4EE5\u653E\u5BBD\u300C\u53EA\u8981\u9EC4\u5386\u5B9C\u8BE5\u4E8B\u9879\u300D\uFF08requireYi=false\uFF09\u3001\u6269\u5927\u65E5\u671F\u8303\u56F4\u6216\u5173\u95ED\u300C\u53EA\u8981\u5468\u672B\u300D\u3002`
    );
  } else {
    result.notes.push(`\u5171\u626B\u63CF ${span} \u5929\uFF0C\u8FDB\u5165\u6253\u5206\u7684\u5019\u9009 ${scored.length} \u5929\uFF0C\u6309\u900F\u660E\u5206\u503C\u5217\u51FA\u524D ${result.candidates.length} \u5929\u3002`);
    if (excluded.byClash > 0) {
      result.notes.push(`\u5DF2\u5254\u9664\u51B2\u53C2\u4E0E\u8005\u751F\u8096\uFF08${participants.map((p) => `${p.label}\xB7${p.branch}`).join("\u3001")}\uFF09\u7684\u65E5\u671F ${excluded.byClash} \u5929\u3002`);
    }
  }
  return result;
}

// src/index.ts
var name = "almanac";
var inject = ["tools"];
var DEFAULT_NAMES = {
  today: "almanac_today",
  pickDay: "almanac_pick_day",
  bazi: "bazi_chart",
  fortune: "fortune_draw",
  range: "almanac_range",
  liuRen: "xiaoliuren",
  gua: "gua_divine",
  calendarEvent: "calendar_event",
  myAlmanac: "my_almanac",
  pickPlan: "almanac_pick_plan",
  cases: "divination_cases"
};
function resolveConfig(config) {
  if (config === void 0) return { ...DEFAULT_NAMES, developerView: false, backgroundReminders: true };
  const unknown = Object.keys(config).filter(
    (key) => key !== "toolNames" && key !== "developerView" && key !== "backgroundReminders"
  );
  if (unknown.length > 0) {
    throw new Error(
      `dsh-almanac config has unknown key(s) ${unknown.join(", ")} \u2014 config is { toolNames?: { today?, pickDay?, bazi?, fortune? }, developerView?: boolean, backgroundReminders?: boolean }`
    );
  }
  if (config.developerView !== void 0 && typeof config.developerView !== "boolean") {
    throw new Error("dsh-almanac config.developerView must be a boolean");
  }
  if (config.backgroundReminders !== void 0 && typeof config.backgroundReminders !== "boolean") {
    throw new Error("dsh-almanac config.backgroundReminders must be a boolean");
  }
  const names = config.toolNames ?? {};
  const unknownNames = Object.keys(names).filter(
    (key) => key !== "today" && key !== "pickDay" && key !== "bazi" && key !== "fortune" && key !== "range" && key !== "liuRen" && key !== "gua" && key !== "calendarEvent" && key !== "myAlmanac" && key !== "pickPlan" && key !== "cases"
  );
  if (unknownNames.length > 0) {
    throw new Error(
      `dsh-almanac config.toolNames has unknown key(s) ${unknownNames.join(", ")}`
    );
  }
  for (const [key, value] of Object.entries(names)) {
    if (value !== void 0 && (typeof value !== "string" || value.trim() === "")) {
      throw new Error(`dsh-almanac config.toolNames.${key} must be a non-empty string`);
    }
  }
  return {
    today: names.today?.trim() ?? DEFAULT_NAMES.today,
    pickDay: names.pickDay?.trim() ?? DEFAULT_NAMES.pickDay,
    bazi: names.bazi?.trim() ?? DEFAULT_NAMES.bazi,
    fortune: names.fortune?.trim() ?? DEFAULT_NAMES.fortune,
    range: names.range?.trim() ?? DEFAULT_NAMES.range,
    liuRen: names.liuRen?.trim() ?? DEFAULT_NAMES.liuRen,
    gua: names.gua?.trim() ?? DEFAULT_NAMES.gua,
    calendarEvent: names.calendarEvent?.trim() ?? DEFAULT_NAMES.calendarEvent,
    myAlmanac: names.myAlmanac?.trim() ?? DEFAULT_NAMES.myAlmanac,
    pickPlan: names.pickPlan?.trim() ?? DEFAULT_NAMES.pickPlan,
    cases: names.cases?.trim() ?? DEFAULT_NAMES.cases,
    developerView: config.developerView === true,
    backgroundReminders: config.backgroundReminders !== false
  };
}
var DESCRIBE_TODAY = 'Query the Chinese almanac (\u9EC4\u5386) for one Gregorian date (defaults to today): lunar date, GanZhi, \u5B9C/\u5FCC lists, \u51B2\u715E, \u9EC4\u9053/\u9ED1\u9053 deity, 12-day officer (\u5EFA\u9664), lucky-god directions, NaYin, PengZu taboos, 28 lunar mansions, festivals, plus a 13-slot \u65F6\u8FB0 grid (\u5409\u65F6/\u51F6\u65F6 per hour). Also carries calendar-library pass-throughs: \u4E09\u4F0F/\u6570\u4E5D status (`fu`/`shuJiu`, present only inside those periods, e.g. "\u521D\u4F0F\u7B2C1\u5929"), \u516D\u66DC (`liuYao`), \u6708\u76F8 (`yueXiang`), \u7D2B\u767D\u4E5D\u661F (`nineStar` year/month/day + per-slot `times[].nineStar`), \u592A\u5C81\u65B9\u4F4D (`taiSui`) and \u8D35\u4EBA\u65B9\u4F4D (`guiRen`) \u2014 report them verbatim, never turn them into predictions. Pass `hour` (0-23) to also get that \u65F6\u8FB0\'s full \u5B9C/\u5FCC lists in hourDetail. Pass `event` (e.g. \u7B7E\u7EA6/\u642C\u5BB6/\u7ED3\u5A5A) to also get a verdict for that one activity: \u5B9C / \u5FCC / \u4E0D\u5B9C (\u9980\u4E8B\u52FF\u53D6 day) / \u672A\u660E\u786E (not on that day\'s lists) / \u672A\u6536\u5F55 (unknown term), with an hour-level recheck in eventVerdict.hourCheck when `hour` is also given. Use for questions like "\u4ECA\u5929\u5B9C\u4EC0\u4E48 / \u660E\u5929\u9002\u5408\u7B7E\u7EA6\u5417 / \u9EC4\u5386 / \u5B9C\u5FCC / \u5409\u65F6 / \u519C\u5386 / \u9EC4\u9053\u5409\u65E5\u5F53\u5929\u600E\u4E48\u6837" Chinese public-holiday status (\u6CD5\u5B9A\u8282\u5047\u65E5/\u8C03\u4F11\uFF0C\u653E\u5047 or \u8865\u73ED) is included as `holiday` when the date hits one, sourced from an embedded State Council schedule; years not yet announced are marked source="estimated". When the developerView option is enabled the response also carries devHints: \u5B9C/\u5FCC terms translated into developer actions (entertainment mapping, not engineering advice). To find good days for a future event use almanac_pick_day instead. Offline computation, entertainment/reference only.';
var DESCRIBE_PICK = "Pick auspicious days (\u62E9\u5409\u65E5 / \u9EC4\u9053\u5409\u65E5) for an event by scanning each day's \u5B9C list. `event` accepts colloquial Chinese (\u642C\u5BB6/\u7ED3\u5A5A/\u5F00\u4E1A/\u7B7E\u7EA6...) or a standard almanac term (\u79FB\u5F99/\u5AC1\u5A36/\u5F00\u5E02...). Two scan modes: give BOTH `startDate`+`endDate` (inclusive, max 62 days) for an explicit window, or give NEITHER to scan forward from today and return the first `limit` (default 5, max 10) hits within 180 days. `weekendOnly` keeps \u5468\u516D/\u5468\u65E5 matches only \u2014 use it when guests are involved (weddings, openings). Pass `zodiac` (the asker's zodiac) to exclude days clashing them \u2014 ask for the zodiac when picking for a person. When `matchedEvent` is false the event matched no almanac term and the response carries the full vocabulary list \u2014 ask the user to rephrase, never guess a date. For a single day's details or verdict use almanac_today.";
var DESCRIBE_RANGE = 'Show 1-7 consecutive days of almanac at once (\u533A\u95F4\u9EC4\u5386 / \u8FDE\u7EED\u51E0\u5929), for comparing a week or a short trip: each day gets date, weekday, lunar date, day GanZhi, \u5B9C/\u5FCC (up to 6 each), \u51B2\u715E, \u9EC4\u9053/\u9ED1\u9053 and public-holiday status. Use when the user asks "\u8FD9\u5468\u54EA\u51E0\u5929\u9002\u5408\u2026" across several days. For one single day use almanac_today; for scanning a longer window for one activity use almanac_pick_day. Offline computation, entertainment/reference only.';
var DESCRIBE_BAZI = 'BaZi (\u516B\u5B57/\u56DB\u67F1) chart from a birth date (+ optional time): four GanZhi pillars, WuXing counts, NaYin, Ten Gods (\u5341\u795E), hidden stems, per-pillar \u65EC\u7A7A (`xunKong`, the two void branches of each pillar\'s decade), \u80CE\u5143/\u547D\u5BAB/\u8EAB\u5BAB, and \u5927\u8FD0 (DaYun) when `gender` is provided. Accepts solar or lunar birth dates (lunar leap months use negative month, e.g. 2023 leap 2nd month -> month -2). Without `hour` the hour pillar is a 12:00 placeholder flagged unreliable \u2014 ask the user for birth time first, then call. Pass `liuNian: true` (requires `gender`) to also get future yearly pillars (\u6D41\u5E74: year/age/ganZhi/the DaYun segment). `liuNian` returns objective data only \u2014 never invent a fortune rating from it. Pass `liuYue: true` (NO gender required; target year via `liuYueYear`) to get 12 \u6D41\u6708 for that \u6D41\u5E74 (\u7ACB\u6625 to next \u7ACB\u6625, switching at exact \u8282 solar-term moments, not lunar month 1) with ganZhi/wuXing/shiShen and start/end times. `boneWeight: true` adds \u79F0\u9AA8\u7B97\u547D, which only sums the traditional weight table (no verse: copies differ). `partner: {...}` adds \u5408\u5A5A, reporting only branch relations and WuXing distribution \u2014 never turn that into "you two are compatible/incompatible". True solar time: pass `longitude` (east positive) to correct the hour by 4 min per degree from 120\xB0E; China 1986\u20131991 summer DST is rewound 60 min automatically unless `dst: off`. Correction can move the date, and the day pillar follows the corrected date. Every response carries a short `handle` (bz-\u2026): pass it in follow-up calls INSTEAD of year/month/day to reuse the same birth data (add liuNian/ziwei/boneWeight or supply gender/longitude without re-asking); explicit fields override the stored ones. Handles live in the current plugin process only and expire on restart. Entertainment/reference only.';
var DESCRIBE_XIAOLIUREN = '\u5C0F\u516D\u58EC (\u9A6C\u524D\u8BFE, "counting the six palaces"): a traditional time-based divination using lunar month, day and hour. Returns the full three-step derivation (\u8D77\u6708 / \u8D77\u65E5 / \u8D77\u65F6, each with the palace it lands on) plus the final palace \u2014 \u5927\u5B89 / \u7559\u8FDE / \u901F\u559C / \u8D64\u53E3 / \u5C0F\u5409 / \u7A7A\u4EA1 \u2014 with its traditional verse, element, direction and colour. The rules are fully deterministic, so the user can hand-check every step. Use it when the user asks \u5C0F\u516D\u58EC / \u9A6C\u524D\u8BFE / \u6390\u6307\u4E00\u7B97 / \u6309\u65F6\u8FB0\u8D77\u4E00\u5366; for drawing a Guanyin lot use fortune_draw instead. True solar time: pass `longitude` (east positive) to correct the casting moment by 4 min per degree from 120\xB0E (China 1986\u20131991 summer DST rewinds 60 min unless `dst: off`); omitted = clock time. Folk custom, entertainment only \u2014 never turn the verse into a factual prediction.';
var DESCRIBE_GUA = "Cast a hexagram (\u8D77\u5366), two methods. meihua = \u6885\u82B1\u6613\u6570. Default is time-based casting: from lunar year-branch number, lunar month, lunar day and \u65F6\u8FB0 number it derives \u4E0A\u5366/\u4E0B\u5366/\u52A8\u723B. Alternatively number-based (\u62A5\u6570\u8D77\u5366): pass `numbers: [a, b]`, the two integers the user reports \u2014 a \xF7 8 remainder = \u4E0A\u5366, b \xF7 8 remainder = \u4E0B\u5366 (remainder 0 \u2192 8), (a + b) \xF7 6 remainder = \u52A8\u723B (remainder 0 \u2192 6); `addHour: true` adds the \u65F6\u8FB0 number of the casting moment to the moving-line sum (a school variant, default off). When the user wants \u62A5\u6570, ask them for two numbers \u2014 never invent the numbers yourself. Both return \u672C\u5366/\u4E92\u5366/\u53D8\u5366 with \u4F53/\u7528 and their WuXing relation. liuyao = \u516D\u723B coin tossing: pass 6 line values (6=\u8001\u9634, 7=\u5C11\u9633, 8=\u5C11\u9634, 9=\u8001\u9633, bottom-up) or omit them to let the program toss; returns full \u88C5\u5366 \u2014 \u516B\u5BAB\u5F52\u5C5E, \u7EB3\u7532, \u516D\u4EB2, \u4E16\u5E94, \u516D\u795E, plus \u53D8\u5366 \u88C5\u597D\uFF08\u516D\u4EB2\u6309\u53D8\u5366\u81EA\u8EAB\u5BAB\uFF09, and a `trace` chain (\u516B\u5BAB\u2192\u4E16\u5E94\u2192\u7EB3\u7532\u2192\u516D\u4EB2\u2192\u516D\u795E\u2192\u53D8\u5366) explaining how each piece is derived so the user can hand-check it. By default only the chart is computed (no \u7528\u795E/\u65FA\u8870/\u5E94\u671F, no verdict). Pass `schoolReading: true` (optional `direction` \u7EFC\u5408/\u8D22\u8FD0/\u4E8B\u4E1A/\u611F\u60C5/\u5065\u5EB7/\u5B66\u4E1A/\u51FA\u884C) to append a SEPARATE traditional-school reading layer (`schoolReading`): for liuyao, \u300A\u589E\u5220\u535C\u6613\u300B \u7528\u795E/\u5143\u795E/\u5FCC\u795E/\u4EC7\u795E, \u6697\u52A8/\u65E5\u7834, \u5E94\u671F\u5019\u9009 with chapter citations; for meihua, \u300A\u6885\u82B1\u6613\u6570\xB7\u4F53\u7528\u603B\u8BC0\u300B \u5366\u6C14\u76DB\u8870/\u4ED6\u5366\u751F\u514B/\u4F53\u515A\u7528\u515A (0.43.0). It is folk interpretation with sources \u2014 never present it as a prediction or as objective fact. For liuyao, `sect: 2` keeps the current day pillar in \u665A\u5B50\u65F6 (23:00\u201324:00); default 1 = day changes at 23:00. Explain the structure and let the user read it; never claim the hexagram predicts an outcome. True solar time: pass `longitude` (east positive) to correct the casting moment by 4 min per degree from 120\xB0E (China 1986\u20131991 summer DST rewinds 60 min unless `dst: off`); omitted = clock time. For liuyao the corrected moment decides the day stem that starts \u516D\u795E. Folk custom, entertainment only.";
var DESCRIBE_FORTUNE = "Guanyin oracle lots (\u89C2\u97F3\u7075\u7B7E, 100 lots, offline) and per-zodiac daily fortune. mode=draw: draw one lot (optionally with the user's question); mode=daily: day-level fortune for a zodiac, derived from that day's \u9EC4\u9053/\u9ED1\u9053, 12-day officer and \u51B2\u715E (deterministic for the same day+zodiac, not pure random). Entertainment only.";
var CARD_TITLES = {
  today: "Query almanac (\u9EC4\u5386)",
  pickDay: "Pick auspicious days (\u62E9\u5409\u65E5)",
  bazi: "BaZi chart (\u516B\u5B57\u6392\u76D8)",
  fortune: "Fortune (\u8FD0\u52BF/\u62BD\u7B7E)",
  range: "Range almanac (\u533A\u95F4\u9EC4\u5386)",
  liuRen: "Xiao Liu Ren (\u5C0F\u516D\u58EC)",
  gua: "Gua divination (\u6885\u82B1/\u516D\u723B)",
  calendar: "Calendar events (\u65E5\u7A0B)",
  myAlmanac: "My almanac (\u6211\u7684\u9EC4\u5386)",
  pickPlan: "Pick-day workbench (\u5927\u4E8B\u62E9\u65E5\u5DE5\u4F5C\u53F0)"
};
var SOLAR_TIME_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    notes: { type: "array", required: true, items: { type: "string" } },
    deltaMinutes: { type: "number", required: true },
    dstApplied: { type: "boolean", required: true }
  }
};
function solarCorrectionOf(args) {
  if (args.longitude === void 0 && args.dst === void 0 && args.equationOfTime === void 0) return void 0;
  return {
    ...args.longitude === void 0 ? {} : { longitude: args.longitude },
    ...args.dst === void 0 ? {} : { dst: args.dst },
    ...args.equationOfTime === void 0 ? {} : { equationOfTime: args.equationOfTime }
  };
}
function buildTodayTool(toolName, developerView) {
  return defineTool({
    name: toolName,
    description: DESCRIBE_TODAY,
    parameters: {
      date: {
        type: "string",
        description: 'Gregorian date "YYYY-MM-DD" (e.g. 2026-01-15). Omit for today.'
      },
      hour: {
        type: "integer",
        description: "Optional hour 0-23 (24h clock): when given, the response adds hourDetail with that \u65F6\u8FB0's full \u5B9C/\u5FCC lists. The 13-slot \u5409\u65F6 grid is always included."
      },
      event: {
        type: "string",
        description: "Optional activity to judge for that day (\u53E3\u8BED\u8BCD\u6216\u8BCD\u6761, e.g. \u7B7E\u7EA6/\u642C\u5BB6/\u7ED3\u5A5A). The response adds eventVerdict: \u5B9C | \u5FCC | \u4E0D\u5B9C (\u9980\u4E8B\u52FF\u53D6 day) | \u672A\u660E\u786E (not on that day's lists) | \u672A\u6536\u5F55 (unknown term); with `hour` also given, eventVerdict.hourCheck rechecks that \u65F6\u8FB0's \u5B9C/\u5FCC."
      }
    },
    output: {
      schema: {
        type: "object",
        additionalProperties: false,
        properties: {
          date: { type: "string", required: true },
          weekday: { type: "string", required: true },
          lunarText: { type: "string", required: true },
          ganzhi: {
            type: "object",
            required: true,
            additionalProperties: false,
            properties: {
              year: { type: "string", required: true },
              month: { type: "string", required: true },
              day: { type: "string", required: true }
            }
          },
          shengXiao: { type: "string", required: true },
          jieQi: { type: "string", required: true },
          // 0.16.0：今日物候（如 "大雪 三候 · 荔挺出"），取不到时为空串
          wuHou: { type: "string", required: true },
          nextJieQi: {
            type: "object",
            required: true,
            additionalProperties: false,
            properties: {
              name: { type: "string", required: true },
              date: { type: "string", required: true }
            }
          },
          yi: { type: "array", required: true, items: { type: "string" } },
          ji: { type: "array", required: true, items: { type: "string" } },
          // 0.17.0：吉神宜趋 / 凶神宜忌（lunar-javascript 同源）
          jiShen: { type: "array", required: true, items: { type: "string" } },
          xiongSha: { type: "array", required: true, items: { type: "string" } },
          chongSha: {
            type: "object",
            required: true,
            additionalProperties: false,
            properties: {
              desc: { type: "string", required: true },
              zodiac: { type: "string", required: true },
              sha: { type: "string", required: true }
            }
          },
          zhiXing: { type: "string", required: true },
          tianShen: { type: "string", required: true },
          tianShenType: { type: "string", required: true },
          tianShenLuck: { type: "string", required: true },
          positions: {
            type: "object",
            required: true,
            additionalProperties: false,
            properties: {
              xi: { type: "string", required: true },
              cai: { type: "string", required: true },
              fu: { type: "string", required: true }
            }
          },
          naYin: {
            type: "object",
            required: true,
            additionalProperties: false,
            properties: {
              year: { type: "string", required: true },
              month: { type: "string", required: true },
              day: { type: "string", required: true }
            }
          },
          pengZu: {
            type: "object",
            required: true,
            additionalProperties: false,
            properties: {
              gan: { type: "string", required: true },
              zhi: { type: "string", required: true }
            }
          },
          dayLu: { type: "string", required: true },
          positionTai: { type: "string", required: true },
          xiu28: {
            type: "object",
            required: true,
            additionalProperties: false,
            properties: {
              xiu: { type: "string", required: true },
              zheng: { type: "string", required: true },
              animal: { type: "string", required: true },
              gong: { type: "string", required: true },
              shou: { type: "string", required: true }
            }
          },
          xunKong: { type: "string", required: true },
          // 0.38.0 补全：历法库本来就算、此前没接出。fu / shuJiu 只在三伏 / 数九期内出现（可选，同 holiday）。
          liuYao: { type: "string", required: true },
          yueXiang: { type: "string", required: true },
          fu: { type: "string" },
          shuJiu: { type: "string" },
          nineStar: {
            type: "object",
            required: true,
            additionalProperties: false,
            properties: {
              year: { type: "string", required: true },
              month: { type: "string", required: true },
              day: { type: "string", required: true }
            }
          },
          taiSui: {
            type: "object",
            required: true,
            additionalProperties: false,
            properties: {
              year: { type: "string", required: true },
              month: { type: "string", required: true },
              day: { type: "string", required: true }
            }
          },
          guiRen: {
            type: "object",
            required: true,
            additionalProperties: false,
            properties: {
              yang: { type: "string", required: true },
              yin: { type: "string", required: true }
            }
          },
          festivals: { type: "array", required: true, items: { type: "string" } },
          otherFestivals: { type: "array", required: true, items: { type: "string" } },
          // 0.6.0 可选字段：节日 + 一句习俗（0.38.0 起主表节日也出现）
          folkFestivals: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              properties: {
                name: { type: "string", required: true },
                custom: { type: "string", required: true }
              }
            }
          },
          // 0.5.0 可选字段：仅在 config.developerView=true 且词条命中映射表时出现。
          // 不加 required —— 关闭开关时该字段整体缺失，宿主校验按可选处理。
          devHints: {
            type: "object",
            additionalProperties: false,
            properties: {
              yi: {
                type: "array",
                required: true,
                items: {
                  type: "object",
                  additionalProperties: false,
                  properties: {
                    term: { type: "string", required: true },
                    hint: { type: "string", required: true }
                  }
                }
              },
              ji: {
                type: "array",
                required: true,
                items: {
                  type: "object",
                  additionalProperties: false,
                  properties: {
                    term: { type: "string", required: true },
                    hint: { type: "string", required: true }
                  }
                }
              }
            }
          },
          // 0.5.0 可选字段：法定节假日/调休，仅命中时出现。
          holiday: {
            type: "object",
            additionalProperties: false,
            properties: {
              status: { type: "string", required: true, enum: ["\u4F11", "\u73ED"] },
              label: { type: "string", required: true },
              dayIndex: { type: "integer" },
              totalDays: { type: "integer" },
              source: { type: "string", required: true, enum: ["announced", "estimated"] }
            }
          },
          times: {
            type: "array",
            required: true,
            items: {
              type: "object",
              additionalProperties: false,
              properties: {
                start: { type: "string", required: true },
                name: { type: "string", required: true },
                ganZhi: { type: "string", required: true },
                tianShenType: { type: "string", required: true },
                tianShenLuck: { type: "string", required: true },
                // 0.38.0：该时辰的紫白九星（时九星按格放，日级不放——不带时刻的日级"时九星"只是早子时的值）
                nineStar: { type: "string", required: true }
              }
            }
          },
          hourDetail: {
            type: "object",
            additionalProperties: false,
            properties: {
              start: { type: "string", required: true },
              name: { type: "string", required: true },
              ganZhi: { type: "string", required: true },
              tianShen: { type: "string", required: true },
              tianShenType: { type: "string", required: true },
              tianShenLuck: { type: "string", required: true },
              nineStar: { type: "string", required: true },
              yi: { type: "array", required: true, items: { type: "string" } },
              ji: { type: "array", required: true, items: { type: "string" } }
            }
          },
          eventVerdict: {
            type: "object",
            additionalProperties: false,
            properties: {
              event: { type: "string", required: true },
              resolvedTerms: { type: "array", required: true, items: { type: "string" } },
              verdict: { type: "string", required: true, enum: ["\u5B9C", "\u5FCC", "\u4E0D\u5B9C", "\u672A\u660E\u786E", "\u672A\u6536\u5F55"] },
              reason: { type: "string", required: true },
              hourCheck: {
                type: "object",
                additionalProperties: false,
                properties: {
                  start: { type: "string", required: true },
                  name: { type: "string", required: true },
                  verdict: { type: "string", required: true, enum: ["\u5B9C", "\u5FCC", "\u672A\u660E\u786E"] },
                  reason: { type: "string", required: true }
                }
              }
            }
          },
          disclaimer: { type: "string", required: true },
          // 0.15.0 可选字段：今日一句古语（与卡片同日同句），供对话引用原文与出处。
          quote: {
            type: "object",
            additionalProperties: false,
            properties: {
              text: { type: "string", required: true },
              source: { type: "string", required: true }
            }
          }
        }
      },
      render: (_args, value) => [{ type: "text", text: renderAlmanac(value) }]
    },
    execute(args) {
      const day = buildAlmanac(args.date, args.hour, args.event, { developerView });
      return Promise.resolve({ ...day, quote: dailyQuote(day.date) });
    },
    presentCall: () => ({ card: "generic", title: CARD_TITLES.today, kind: "other" })
  });
}
function buildPickTool(toolName) {
  return defineTool({
    name: toolName,
    description: DESCRIBE_PICK,
    parameters: {
      event: {
        type: "string",
        required: true,
        description: "The activity to find good days for. Colloquial Chinese (\u642C\u5BB6/\u7ED3\u5A5A/\u5F00\u4E1A...) or a standard almanac term (\u79FB\u5F99/\u5AC1\u5A36/\u5F00\u5E02...)."
      },
      startDate: {
        type: "string",
        description: 'Explicit range start, Gregorian "YYYY-MM-DD". Give BOTH startDate and endDate for an explicit window (max 62 days) \u2014 or give NEITHER to scan forward from today (returns the first `limit` hits within 180 days).'
      },
      endDate: {
        type: "string",
        description: 'Explicit range end (inclusive), Gregorian "YYYY-MM-DD". Must be given together with startDate.'
      },
      zodiac: {
        type: "string",
        enum: [...ZODIAC_LIST],
        description: "Optional asker zodiac (\u9F20\u725B\u864E\u5154\u9F99\u86C7\u9A6C\u7F8A\u7334\u9E21\u72D7\u732A): days clashing that zodiac (\u5F53\u65E5\u51B2X) are excluded from matches and counted in excludedByClash. Ask for the zodiac when picking days for a person."
      },
      weekendOnly: {
        type: "boolean",
        description: "Keep \u5468\u516D/\u5468\u65E5 matches only (skipped non-weekend hits are counted in excludedByWeekend). Use when guests are involved \u2014 weddings, openings, gatherings."
      },
      limit: {
        type: "integer",
        description: "Forward scan only (no startDate/endDate): stop after this many hits, 1-10, default 5."
      }
    },
    output: {
      schema: {
        type: "object",
        additionalProperties: false,
        properties: {
          event: { type: "string", required: true },
          mode: { type: "string", required: true, enum: ["range", "forward"] },
          matchedEvent: { type: "boolean", required: true },
          resolvedTerms: { type: "array", required: true, items: { type: "string" } },
          rangeStart: { type: "string", required: true },
          rangeEnd: { type: "string", required: true },
          totalDays: { type: "integer", required: true },
          matched: { type: "integer", required: true },
          days: {
            type: "array",
            required: true,
            items: {
              type: "object",
              additionalProperties: false,
              properties: {
                date: { type: "string", required: true },
                weekday: { type: "string", required: true },
                lunarText: { type: "string", required: true },
                dayGanZhi: { type: "string", required: true },
                tianShen: { type: "string", required: true },
                tianShenType: { type: "string", required: true },
                zhiXing: { type: "string", required: true },
                chongZodiac: { type: "string", required: true },
                yi: { type: "array", required: true, items: { type: "string" } }
              }
            }
          },
          weekendOnly: { type: "boolean" },
          excludedByWeekend: { type: "integer" },
          limit: { type: "integer" },
          zodiac: { type: "string" },
          excludedByClash: { type: "integer" },
          notes: { type: "array", items: { type: "string" } },
          availableTerms: { type: "array", items: { type: "string" } },
          disclaimer: { type: "string", required: true }
        }
      },
      render: (_args, value) => [{ type: "text", text: renderPick(value) }]
    },
    execute(args) {
      return Promise.resolve(pickDays({
        event: args.event,
        startDate: args.startDate,
        endDate: args.endDate,
        zodiac: args.zodiac,
        weekendOnly: args.weekendOnly,
        limit: args.limit
      }));
    },
    presentCall: (args) => ({ card: "generic", title: CARD_TITLES.pickDay, kind: "other" })
  });
}
function buildRangeTool(toolName) {
  return defineTool({
    name: toolName,
    description: DESCRIBE_RANGE,
    parameters: {
      startDate: {
        type: "string",
        description: 'First day "YYYY-MM-DD". Omit for today.'
      },
      days: {
        type: "integer",
        description: "How many consecutive days, 1-7 (default 5)."
      }
    },
    output: {
      schema: {
        type: "object",
        additionalProperties: false,
        properties: {
          startDate: { type: "string", required: true },
          endDate: { type: "string", required: true },
          days: { type: "integer", required: true },
          items: {
            type: "array",
            required: true,
            items: {
              type: "object",
              additionalProperties: false,
              properties: {
                date: { type: "string", required: true },
                weekday: { type: "string", required: true },
                lunarText: { type: "string", required: true },
                dayGanZhi: { type: "string", required: true },
                yi: { type: "array", required: true, items: { type: "string" } },
                ji: { type: "array", required: true, items: { type: "string" } },
                chongSha: {
                  type: "object",
                  required: true,
                  additionalProperties: false,
                  properties: {
                    desc: { type: "string", required: true },
                    zodiac: { type: "string", required: true },
                    sha: { type: "string", required: true }
                  }
                },
                tianShenType: { type: "string", required: true },
                tianShenLuck: { type: "string", required: true },
                // 0.6.0 可选字段：仅法定假日/调休日出现
                holiday: {
                  type: "object",
                  additionalProperties: false,
                  properties: {
                    status: { type: "string", required: true, enum: ["\u4F11", "\u73ED"] },
                    label: { type: "string", required: true },
                    dayIndex: { type: "integer" },
                    totalDays: { type: "integer" },
                    source: { type: "string", required: true, enum: ["announced", "estimated"] }
                  }
                }
              }
            }
          },
          disclaimer: { type: "string", required: true }
        }
      },
      render: (_args, value) => [{ type: "text", text: renderRange(value) }]
    },
    execute(args) {
      return Promise.resolve(buildRange(args.startDate, args.days ?? 5));
    },
    presentCall: () => ({ card: "generic", title: CARD_TITLES.range, kind: "other" })
  });
}
var BAZI_CORE_KEYS = [
  "year",
  "month",
  "day",
  "hour",
  "minute",
  "calendar",
  "gender",
  "sect",
  "longitude",
  "dst",
  "equationOfTime"
];
var BAZI_FLAG_KEYS = ["liuNian", "liuNianFrom", "liuNianCount", "liuYue", "liuYueYear", "boneWeight", "partner", "ziwei", "ziweiLeapMonth"];
var BAZI_HANDLE_LIMIT = 64;
var baziHandles = /* @__PURE__ */ new Map();
function fnv1a(text) {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}
function pickBaziKeys(source, keys) {
  const picked = {};
  const record = source;
  for (const key of keys) {
    const value = record[key];
    if (value !== void 0) picked[key] = value;
  }
  return picked;
}
function baziHandleOf(core) {
  const normalized = {
    ...core,
    minute: core.minute ?? 0,
    calendar: core.calendar ?? "solar",
    sect: core.sect ?? 2,
    dst: core.dst ?? "auto",
    equationOfTime: core.equationOfTime === true
  };
  const canonical = BAZI_CORE_KEYS.map((key) => `${key}=${String(normalized[key] ?? "")}`).join("|");
  return `bz-${fnv1a(canonical)}`;
}
function rememberBaziHandle(core) {
  const handle = baziHandleOf(core);
  baziHandles.delete(handle);
  baziHandles.set(handle, core);
  while (baziHandles.size > BAZI_HANDLE_LIMIT) {
    const oldest = baziHandles.keys().next().value;
    if (oldest === void 0) break;
    baziHandles.delete(oldest);
  }
  return handle;
}
function resolveBaziToolArgs(args) {
  const overrides = pickBaziKeys(args, BAZI_CORE_KEYS);
  const flags = pickBaziKeys(args, BAZI_FLAG_KEYS);
  const handle = args.handle;
  if (handle !== void 0 && handle !== "") {
    const stored = baziHandles.get(handle);
    if (stored === void 0) {
      throw new Error(
        `\u6392\u76D8\u53E5\u67C4\u300C${handle}\u300D\u5DF2\u5931\u6548\uFF08\u63D2\u4EF6\u91CD\u542F\u6216\u53E5\u67C4\u8D85\u8FC7 ${BAZI_HANDLE_LIMIT} \u6761\u88AB\u6DD8\u6C70\uFF09 \u2014 \u8BF7\u91CD\u65B0\u63D0\u4F9B\u51FA\u751F\u5E74\u6708\u65E5\u65F6\uFF0C\u6216\u5148\u4E0D\u5E26 handle \u6392\u4E00\u6B21\u62FF\u5230\u65B0\u53E5\u67C4`
      );
    }
    return { ...stored, ...overrides, ...flags };
  }
  if (args.year === void 0 || args.month === void 0 || args.day === void 0) {
    throw new Error("bazi_chart \u9700\u8981 year\u3001month\u3001day\uFF1B\u540C\u4E00\u4EBA\u8FFD\u95EE\u65F6\u53EF\u6539\u4F20\u4E4B\u524D\u8FD4\u56DE\u7684 handle \u53E5\u67C4");
  }
  return { ...overrides, ...flags };
}
function buildBaziTool(toolName) {
  return defineTool({
    name: toolName,
    description: DESCRIBE_BAZI,
    parameters: {
      handle: {
        type: "string",
        description: 'Chart handle returned by a previous bazi_chart call (e.g. "bz-3f9a2c1d"). Pass it INSTEAD of year/month/day to reuse the same birth data in a follow-up (add liuNian/ziwei/boneWeight, or supply gender/longitude without re-asking). Explicit fields override the stored ones; process-local, expires on restart.'
      },
      year: { type: "integer", description: "Birth year, e.g. 1998. Required unless `handle` is given." },
      month: { type: "integer", description: "Birth month 1-12; lunar leap months use NEGATIVE month (2023 leap 2nd month -> -2). Required unless `handle` is given." },
      day: { type: "integer", description: "Birth day of month. Required unless `handle` is given." },
      hour: { type: "integer", description: "Birth hour 0-23 (24h clock). Omitting it makes the hour pillar a placeholder \u2014 ask first." },
      minute: { type: "integer", description: "Birth minute 0-59, default 0." },
      calendar: {
        type: "string",
        enum: ["solar", "lunar"],
        description: "Calendar of the input date: solar (default) or lunar."
      },
      gender: {
        type: "string",
        enum: ["male", "female"],
        description: "Required for DaYun (\u5927\u8FD0): direction depends on gender + year-stem polarity; also sets \u957F\u751F/\u535A\u58EB\u5341\u4E8C\u795E\u3001\u5927\u9650 direction and \u5C0F\u9650 direction in Ziwei (omitted -> those layers are omitted)."
      },
      sect: {
        type: "integer",
        enum: [1, 2],
        description: "Zi-hour convention: 1 = 23:00 counts as NEXT day pillar; 2 = late Zi-hour keeps current day (default)."
      },
      longitude: {
        type: "number",
        description: "True-solar-time correction: local longitude, east positive / west negative. Each degree away from 120\xB0E shifts 4 minutes (0.11.0); Urumqi 87.6 \u2248 \u2212130 min. Omit to use clock time. Correcting may move the date \u2014 day pillar follows the corrected date."
      },
      dst: {
        type: "string",
        enum: ["auto", "off"],
        description: "Daylight saving: auto (default) rewinds 60 min for the China 1986\u20131991 summer periods; off if the user already did the conversion themselves."
      },
      equationOfTime: {
        type: "boolean",
        description: "Also apply the equation of time (\xB116 min) on top of the longitude correction. Off by default: most almanacs use mean solar time, longitude-only."
      },
      liuNian: {
        type: "boolean",
        description: "When true (needs `gender`, since \u6D41\u5E74 hang off the DaYun list), add future yearly pillars (\u6D41\u5E74): year, age, ganZhi, and the DaYun segment it belongs to. Objective data only \u2014 no fortune rating."
      },
      liuNianFrom: {
        type: "integer",
        description: "First \u6D41\u5E74 year (e.g. 2026). Defaults to the current year."
      },
      liuNianCount: {
        type: "integer",
        description: "How many \u6D41\u5E74 to return, 1-10 (default 10)."
      },
      liuYue: {
        type: "boolean",
        description: "When true, add \u6D41\u6708 (12 monthly pillars for one \u6D41\u5E74, target year via liuYueYear, default current year): each item has \u8D77\u6B62\u300C\u8282\u300D\u4EA4\u8282\u65F6\u523B startSolar/endSolar, \u8282\u540D jie, \u6708\u652F branch, \u6708\u5E72\u652F ganZhi, \u4E94\u884C wuXing, \u76F8\u5BF9\u65E5\u4E3B\u7684\u6708\u5E72\u5341\u795E shiShen, \u6240\u5C5E\u6D41\u5E74\u865A\u5C81 age. Does NOT require gender (unlike liuNian). Objective data only \u2014 never rate fortune from it."
      },
      liuYueYear: {
        type: "integer",
        description: "Target \u6D41\u5E74 solar year for \u6D41\u6708 (only when `liuYue: true`; default current year; \u7ACB\u6625 as year boundary)."
      },
      boneWeight: {
        type: "boolean",
        description: "When true, add \u79F0\u9AA8\u7B97\u547D (bone weight): year GanZhi, lunar month, lunar day and hour each convert to a weight in \u94B1 and get summed. Weight table only \u2014 the matching verse is NOT included because the surviving copies differ in wording."
      },
      partner: {
        type: "object",
        description: "Add \u5408\u5A5A (marriage compatibility) against another birth date: returns year/day branch relations and the WuXing distribution of both sides. Deliberately no score and no verdict.",
        additionalProperties: false,
        properties: {
          year: { type: "integer", required: true, description: "Partner birth year." },
          month: { type: "integer", required: true, description: "Partner birth month 1-12 (lunar leap month -> negative)." },
          day: { type: "integer", required: true, description: "Partner birth day." },
          hour: { type: "integer", description: "Partner birth hour 0-23." },
          minute: { type: "integer", description: "Partner birth minute 0-59." },
          calendar: { type: "string", enum: ["solar", "lunar"], description: "Calendar of the partner date." }
        }
      },
      ziwei: {
        type: "boolean",
        description: "When true, add a \u7D2B\u5FAE\u6597\u6570 chart: \u547D\u5BAB/\u8EAB\u5BAB, \u4E94\u884C\u5C40, twelve palaces, fourteen major stars (with \u5E99\u65FA\u5229\u9677 brightness), \u56DB\u5316, \u516D\u5409/\u7984\u5B58/\u7F8A\u9640, \u706B\u661F/\u94C3\u661F/\u5730\u7A7A/\u5730\u52AB/\u5929\u9A6C and \u547D\u4E3B/\u8EAB\u4E3B; palaces also carry \u56DB\u5C42\u5341\u4E8C\u795E (changSheng/boShi need gender; jiangQian/suiQian always), \u5927\u9650 daxian (needs gender), \u81EA\u5316 selfHua / \u98DE\u5316 feiHua (\u5BAB\u5E72\u56DB\u5316); chart-level liuNian (\u6D41\u5E74\u5E72\u652F/\u865A\u5C81/\u6D41\u5E74\u547D\u5BAB/\u6D41\u5E74\u56DB\u5316, target year via ziweiYear), xiaoXian (\u5C0F\u9650, needs gender) and laiYinGong (\u6765\u56E0\u5BAB). No \u683C\u5C40."
      },
      ziweiLeapMonth: {
        type: "string",
        enum: ["split", "current", "next"],
        description: "Ziwei leap-month convention (only when `ziwei: true` and the lunar birth month is a leap month): split = default \u6298\u4E2D\u6CD5 (days 1-15 use the current month, 16-30 the next month), current = whole leap month uses the current month, next = whole leap month uses the next month."
      },
      ziweiYear: {
        type: "integer",
        description: "Target solar year for \u7D2B\u5FAE \u6D41\u5E74 (only when `ziwei: true`; default current year): outputs liuNian (\u6D41\u5E74\u5E72\u652F/\u865A\u5C81/\u6D41\u5E74\u547D\u5BAB/\u6D41\u5E74\u56DB\u5316) and xiaoXian (\u5C0F\u9650)."
      }
    },
    output: {
      schema: {
        type: "object",
        additionalProperties: false,
        properties: {
          calendar: { type: "string", required: true },
          solarText: { type: "string", required: true },
          lunarText: { type: "string", required: true },
          pillars: {
            type: "object",
            required: true,
            additionalProperties: false,
            properties: {
              year: { type: "string", required: true },
              month: { type: "string", required: true },
              day: { type: "string", required: true },
              time: { type: "string", required: true }
            }
          },
          wuXing: {
            type: "object",
            required: true,
            additionalProperties: false,
            properties: {
              year: { type: "string", required: true },
              month: { type: "string", required: true },
              day: { type: "string", required: true },
              time: { type: "string", required: true }
            }
          },
          wuXingCounts: {
            type: "object",
            required: true,
            additionalProperties: false,
            properties: {
              \u6728: { type: "integer", required: true },
              \u706B: { type: "integer", required: true },
              \u571F: { type: "integer", required: true },
              \u91D1: { type: "integer", required: true },
              \u6C34: { type: "integer", required: true }
            }
          },
          naYin: {
            type: "object",
            required: true,
            additionalProperties: false,
            properties: {
              year: { type: "string", required: true },
              month: { type: "string", required: true },
              day: { type: "string", required: true },
              time: { type: "string", required: true }
            }
          },
          shiShenGan: {
            type: "object",
            required: true,
            additionalProperties: false,
            properties: {
              year: { type: "string", required: true },
              month: { type: "string", required: true },
              time: { type: "string", required: true }
            }
          },
          shiShenZhi: {
            type: "object",
            required: true,
            additionalProperties: false,
            properties: {
              year: { type: "array", required: true, items: { type: "string" } },
              month: { type: "array", required: true, items: { type: "string" } },
              day: { type: "array", required: true, items: { type: "string" } },
              time: { type: "array", required: true, items: { type: "string" } }
            }
          },
          hideGan: {
            type: "object",
            required: true,
            additionalProperties: false,
            properties: {
              year: { type: "array", required: true, items: { type: "string" } },
              month: { type: "array", required: true, items: { type: "string" } },
              day: { type: "array", required: true, items: { type: "string" } },
              time: { type: "array", required: true, items: { type: "string" } }
            }
          },
          // 0.38.0：四柱旬空（每柱所在旬的两个空亡地支）
          xunKong: {
            type: "object",
            required: true,
            additionalProperties: false,
            properties: {
              year: { type: "string", required: true },
              month: { type: "string", required: true },
              day: { type: "string", required: true },
              time: { type: "string", required: true }
            }
          },
          shengXiao: { type: "string", required: true },
          taiYuan: { type: "string", required: true },
          mingGong: { type: "string", required: true },
          shenGong: { type: "string", required: true },
          timeKnown: { type: "boolean", required: true },
          sect: { type: "integer", required: true },
          yun: {
            type: "object",
            additionalProperties: false,
            properties: {
              startSolar: { type: "string", required: true },
              startYearOffset: { type: "integer", required: true },
              startMonthOffset: { type: "integer", required: true },
              startDayOffset: { type: "integer", required: true },
              forward: { type: "boolean", required: true },
              dayun: {
                type: "array",
                required: true,
                items: {
                  type: "object",
                  additionalProperties: false,
                  properties: {
                    ganZhi: { type: "string", required: true },
                    startAge: { type: "integer", required: true },
                    endAge: { type: "integer", required: true },
                    startYear: { type: "integer", required: true },
                    endYear: { type: "integer", required: true }
                  }
                }
              }
            }
          },
          // 0.6.0 可选字段：流年（仅 gender + liuNian 时出现）
          liuNian: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              properties: {
                year: { type: "integer", required: true },
                age: { type: "integer", required: true },
                ganZhi: { type: "string", required: true },
                daYunGanZhi: { type: "string", required: true }
              }
            }
          },
          // 0.42.0 可选字段：流月（请求 liuYue 时出现，不需要 gender；立春至次年立春共 12 个流月）
          liuYue: {
            type: "object",
            additionalProperties: false,
            properties: {
              year: { type: "integer", required: true },
              ganZhi: { type: "string", required: true },
              items: {
                type: "array",
                required: true,
                items: {
                  type: "object",
                  additionalProperties: false,
                  properties: {
                    jie: { type: "string", required: true },
                    branch: { type: "string", required: true },
                    ganZhi: { type: "string", required: true },
                    wuXing: { type: "string", required: true },
                    shiShen: { type: "string", required: true },
                    startSolar: { type: "string", required: true },
                    endSolar: { type: "string", required: true },
                    age: { type: "integer", required: true }
                  }
                }
              }
            }
          },
          // 0.6.0 可选字段：称骨（只含重量，不含歌诀）
          boneWeight: {
            type: "object",
            additionalProperties: false,
            properties: {
              items: {
                type: "array",
                required: true,
                items: {
                  type: "object",
                  additionalProperties: false,
                  properties: {
                    label: { type: "string", required: true },
                    key: { type: "string", required: true },
                    qian: { type: "integer", required: true },
                    text: { type: "string", required: true }
                  }
                }
              },
              totalQian: { type: "integer", required: true },
              totalText: { type: "string", required: true },
              note: { type: "string", required: true }
            }
          },
          // 0.6.0 可选字段：合婚（只含关系与互补，不含评分）
          compatibility: {
            type: "object",
            additionalProperties: false,
            properties: {
              partnerPillars: {
                type: "object",
                required: true,
                additionalProperties: false,
                properties: {
                  year: { type: "string", required: true },
                  day: { type: "string", required: true }
                }
              },
              yearBranches: {
                type: "object",
                required: true,
                additionalProperties: false,
                properties: {
                  self: { type: "string", required: true },
                  partner: { type: "string", required: true },
                  relation: { type: "string" },
                  note: { type: "string", required: true }
                }
              },
              dayBranches: {
                type: "object",
                required: true,
                additionalProperties: false,
                properties: {
                  self: { type: "string", required: true },
                  partner: { type: "string", required: true },
                  relation: { type: "string" },
                  note: { type: "string", required: true }
                }
              },
              wuXingComplement: { type: "array", required: true, items: { type: "string" } },
              wuXingNote: { type: "string", required: true },
              notes: { type: "array", required: true, items: { type: "string" } }
            }
          },
          // 0.6.0 可选字段：紫微盘（只含命身宫/五行局/十二宫/主星四化与部分辅星）
          ziwei: {
            type: "object",
            additionalProperties: false,
            properties: {
              wuXingJu: { type: "string", required: true },
              ju: { type: "integer", required: true },
              mingGong: { type: "string", required: true },
              shenGong: { type: "string", required: true },
              mingGanZhi: { type: "string", required: true },
              mingZhu: { type: "string", required: true },
              shenZhu: { type: "string", required: true },
              palaces: {
                type: "array",
                required: true,
                items: {
                  type: "object",
                  additionalProperties: false,
                  properties: {
                    name: { type: "string", required: true },
                    branch: { type: "string", required: true },
                    ganZhi: { type: "string", required: true },
                    stars: {
                      type: "array",
                      required: true,
                      items: {
                        type: "object",
                        additionalProperties: false,
                        properties: {
                          name: { type: "string", required: true },
                          type: { type: "string", required: true },
                          hua: { type: "string" },
                          brightness: { type: "string" }
                        }
                      }
                    },
                    changSheng: { type: "string" },
                    boShi: { type: "string" },
                    jiangQian: { type: "string" },
                    suiQian: { type: "string" },
                    daxian: { type: "string" },
                    selfHua: { type: "array", items: { type: "string" } },
                    feiHua: {
                      type: "array",
                      items: {
                        type: "object",
                        additionalProperties: false,
                        properties: {
                          hua: { type: "string", required: true },
                          target: { type: "string", required: true },
                          star: { type: "string", required: true }
                        }
                      }
                    }
                  }
                }
              },
              liuNian: {
                type: "object",
                additionalProperties: false,
                properties: {
                  year: { type: "integer", required: true },
                  ganZhi: { type: "string", required: true },
                  age: { type: "integer", required: true },
                  mingGong: { type: "string", required: true },
                  siHua: {
                    type: "object",
                    required: true,
                    additionalProperties: false,
                    properties: {
                      lu: { type: "string", required: true },
                      quan: { type: "string", required: true },
                      ke: { type: "string", required: true },
                      ji: { type: "string", required: true }
                    }
                  }
                }
              },
              xiaoXian: {
                type: "object",
                additionalProperties: false,
                properties: {
                  age: { type: "integer", required: true },
                  branch: { type: "string", required: true }
                }
              },
              laiYinGong: { type: "string" },
              notes: { type: "array", required: true, items: { type: "string" } },
              disclaimer: { type: "string", required: true }
            }
          },
          notes: { type: "array", items: { type: "string" } },
          // 0.14.0 可选字段：排盘句柄（追问时传回 handle 即可沿用生辰）
          handle: { type: "string" },
          disclaimer: { type: "string", required: true }
        }
      },
      render: (_args, value) => [{ type: "text", text: renderBazi(value) }]
    },
    execute(args) {
      const input = resolveBaziToolArgs(args);
      const chart = buildBazi(input);
      const handle = rememberBaziHandle(pickBaziKeys(input, BAZI_CORE_KEYS));
      return Promise.resolve({ ...chart, handle });
    },
    presentCall: () => ({ card: "generic", title: CARD_TITLES.bazi, kind: "other" })
  });
}
function buildFortuneTool(toolName) {
  return defineTool({
    name: toolName,
    description: DESCRIBE_FORTUNE,
    parameters: {
      mode: {
        type: "string",
        required: true,
        enum: ["daily", "draw"],
        description: "daily = per-zodiac day fortune (deterministic per day+zodiac); draw = draw one Guanyin lot."
      },
      date: {
        type: "string",
        description: 'daily only: Gregorian "YYYY-MM-DD", omit for today.'
      },
      zodiac: {
        type: "string",
        enum: [...ZODIAC_LIST],
        description: "daily only: the asker's zodiac (\u9F20\u725B\u864E\u5154\u9F99\u86C7\u9A6C\u7F8A\u7334\u9E21\u72D7\u732A). Enables \u51B2\u715E-specific advice."
      },
      question: {
        type: "string",
        description: "draw only: what the user is asking about, echoed on the lot."
      },
      seed: {
        type: "integer",
        description: "draw only: explicit seed reproduces the same lot (debug/testing)."
      }
    },
    output: {
      schema: {
        type: "object",
        additionalProperties: false,
        properties: {
          mode: { type: "string", required: true, enum: ["daily", "draw"] },
          date: { type: "string" },
          zodiac: { type: "string" },
          score: { type: "integer" },
          stars: { type: "string" },
          rating: { type: "string" },
          summary: { type: "string" },
          advice: { type: "array", items: { type: "string" } },
          basis: {
            type: "object",
            additionalProperties: false,
            properties: {
              tianShen: { type: "string", required: true },
              tianShenType: { type: "string", required: true },
              zhiXing: { type: "string", required: true },
              chongZodiac: { type: "string", required: true },
              sha: { type: "string", required: true }
            }
          },
          seed: { type: "integer", required: true },
          sign: {
            type: "object",
            additionalProperties: false,
            properties: {
              number: { type: "integer", required: true },
              title: { type: "string", required: true },
              level: { type: "string", required: true },
              poem: { type: "array", required: true, items: { type: "string" } },
              gloss: { type: "string", required: true },
              xiang: { type: "string", required: true },
              items: {
                type: "array",
                required: true,
                items: {
                  type: "object",
                  additionalProperties: false,
                  properties: {
                    key: { type: "string", required: true },
                    value: { type: "string", required: true }
                  }
                }
              }
            }
          },
          question: { type: "string" },
          // 0.15.0 可选字段：daily 分支附今日一句古语（与 almanac_today / 卡片同日同句）。
          quote: {
            type: "object",
            additionalProperties: false,
            properties: {
              text: { type: "string", required: true },
              source: { type: "string", required: true }
            }
          },
          disclaimer: { type: "string", required: true }
        }
      },
      // render 入参来自 schema 推断（字段全可选的扁平形状），运行时就是
      // FortuneResult 的两种分支之一；这里显式收窄交给渲染器。
      render: (_args, value) => [{ type: "text", text: renderFortune(value) }]
    },
    execute(args) {
      return Promise.resolve(fortuneDraw(args.mode, args));
    },
    presentCall: (args) => ({ card: "generic", title: CARD_TITLES.fortune, kind: "other" })
  });
}
function buildXiaoLiuRenTool(toolName) {
  return defineTool({
    name: toolName,
    description: DESCRIBE_XIAOLIUREN,
    parameters: {
      date: {
        type: "string",
        description: 'Gregorian "YYYY-MM-DD" of the moment to cast; omit for today.'
      },
      hour: {
        type: "integer",
        description: "Hour 0-23 of the moment to cast; omit for the current hour. 23:00 and 00:00 both belong to \u5B50\u65F6."
      },
      longitude: {
        type: "number",
        description: "True-solar-time correction (0.14.0): local longitude, east positive / west negative. Each degree away from 120\xB0E shifts 4 minutes; Urumqi 87.6 \u2248 \u2212130 min. Omit to use clock time."
      },
      dst: {
        type: "string",
        enum: ["auto", "off"],
        description: "Daylight saving: auto (default) rewinds 60 min for the China 1986\u20131991 summer periods; off if the user already converted."
      },
      equationOfTime: {
        type: "boolean",
        description: "Also apply the equation of time (\xB116 min) on top of the longitude correction. Off by default."
      }
    },
    output: {
      schema: {
        type: "object",
        additionalProperties: false,
        properties: {
          solarText: { type: "string", required: true },
          lunarText: { type: "string", required: true },
          lunarMonth: { type: "integer", required: true },
          lunarDay: { type: "integer", required: true },
          shiChen: { type: "string", required: true },
          hour: { type: "integer", required: true },
          steps: {
            type: "array",
            required: true,
            items: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", required: true },
                detail: { type: "string", required: true },
                from: { type: "string", required: true, enum: ["\u5927\u5B89", "\u7559\u8FDE", "\u901F\u559C", "\u8D64\u53E3", "\u5C0F\u5409", "\u7A7A\u4EA1"] },
                to: { type: "string", required: true, enum: ["\u5927\u5B89", "\u7559\u8FDE", "\u901F\u559C", "\u8D64\u53E3", "\u5C0F\u5409", "\u7A7A\u4EA1"] },
                position: { type: "integer", required: true }
              }
            }
          },
          result: {
            type: "object",
            required: true,
            additionalProperties: false,
            properties: {
              name: { type: "string", required: true, enum: ["\u5927\u5B89", "\u7559\u8FDE", "\u901F\u559C", "\u8D64\u53E3", "\u5C0F\u5409", "\u7A7A\u4EA1"] },
              wuXing: { type: "string", required: true },
              direction: { type: "string", required: true },
              color: { type: "string", required: true },
              summary: { type: "string", required: true },
              verse: { type: "string", required: true }
            }
          },
          // 0.14.0 可选字段：真太阳时/夏令时校正摘要（给了经度或触发夏令时回拨时出现）
          solarTime: SOLAR_TIME_SCHEMA,
          disclaimer: { type: "string", required: true }
        }
      },
      render: (_args, value) => [{ type: "text", text: renderXiaoLiuRen(value) }]
    },
    execute(args) {
      return Promise.resolve(buildXiaoLiuRen(args.date, args.hour, solarCorrectionOf(args)));
    },
    presentCall: () => ({ card: "generic", title: CARD_TITLES.liuRen, kind: "other" })
  });
}
function buildGuaTool(toolName) {
  const hexagram = {
    type: "object",
    required: true,
    additionalProperties: false,
    properties: {
      name: { type: "string", required: true },
      symbol: { type: "string", required: true },
      upper: { type: "string", required: true },
      lower: { type: "string", required: true },
      lines: { type: "string", required: true }
    }
  };
  const hexagramOptional = {
    type: "object",
    additionalProperties: false,
    properties: {
      name: { type: "string", required: true },
      symbol: { type: "string", required: true },
      upper: { type: "string", required: true },
      lower: { type: "string", required: true },
      lines: { type: "string", required: true }
    }
  };
  const schoolReadingSchema = {
    type: "object",
    additionalProperties: false,
    properties: {
      school: { type: "string", required: true },
      summary: { type: "array", required: true, items: { type: "string" } },
      details: { type: "array", required: true, items: { type: "string" } },
      candidates: { type: "array", required: true, items: { type: "string" } },
      basis: { type: "array", required: true, items: { type: "string" } },
      disclaimer: { type: "string", required: true }
    }
  };
  return defineTool({
    name: toolName,
    description: DESCRIBE_GUA,
    parameters: {
      method: {
        type: "string",
        required: true,
        enum: ["meihua", "liuyao"],
        description: "meihua = \u6885\u82B1\u6613\u6570 (time-based by default, or \u62A5\u6570\u8D77\u5366 with `numbers`); liuyao = \u516D\u723B coin tossing."
      },
      date: {
        type: "string",
        description: 'meihua only: Gregorian "YYYY-MM-DD"; omit for today.'
      },
      hour: {
        type: "integer",
        description: "meihua only: hour 0-23; omit for the current hour."
      },
      numbers: {
        type: "array",
        items: { type: "integer" },
        description: "meihua only \u2014 \u62A5\u6570\u8D77\u5366 (0.38.0): exactly two positive integers the user reports (e.g. [3, 5]). first \xF7 8 remainder = \u4E0A\u5366, second \xF7 8 remainder = \u4E0B\u5366 (remainder 0 \u2192 8); (first + second) \xF7 6 remainder = \u52A8\u723B (remainder 0 \u2192 6). Replaces the time-based casting; date/hour then only record the casting moment (and feed addHour)."
      },
      addHour: {
        type: "boolean",
        description: "meihua \u62A5\u6570 only (0.38.0): add the \u65F6\u8FB0 number (\u5B50=1 \u2026 \u4EA5=12) of the casting moment to the two numbers before taking the \u52A8\u723B \u2014 a school-dependent variant; default false."
      },
      lines: {
        type: "array",
        items: { type: "integer" },
        description: "liuyao only: 6 values 6/7/8/9 bottom-up (6 \u8001\u9634\u30017 \u5C11\u9633\u30018 \u5C11\u9634\u30019 \u8001\u9633). Omit to have the program toss."
      },
      sect: {
        type: "integer",
        enum: [1, 2],
        description: "liuyao only: \u665A\u5B50\u65F6 (23:00\u201324:00) day-pillar convention. 1 (default) = day changes at 23:00 (\u665A\u5B50\u65F6\u7B97\u6B21\u65E5); 2 = \u665A\u5B50\u65F6\u65E5\u67F1\u4ECD\u7B97\u5F53\u5929 (aligns with bazi default sect=2). Month pillar always switches at the exact \u8282."
      },
      direction: {
        type: "string",
        enum: ["\u7EFC\u5408", "\u8D22\u8FD0", "\u4E8B\u4E1A", "\u611F\u60C5", "\u5065\u5EB7", "\u5B66\u4E1A", "\u51FA\u884C"],
        description: "Only used when schoolReading is true: what the user is asking about; it decides which \u516D\u4EB2 is taken as \u7528\u795E per \u300A\u589E\u5220\u535C\u6613\xB7\u7528\u795E\u7AE0\u300B (default \u7EFC\u5408 = \u4E16\u723B)."
      },
      schoolReading: {
        type: "boolean",
        description: "When true, append a traditional-school reading layer in `schoolReading` (0.43.0): for liuyao, \u300A\u589E\u5220\u535C\u6613\u300B \u7528\u795E/\u5143\u795E/\u5FCC\u795E/\u4EC7\u795E, \u6697\u52A8/\u65E5\u7834, \u5E94\u671F\u5019\u9009, with chapter citations; for meihua, \u300A\u6885\u82B1\u6613\u6570\xB7\u4F53\u7528\u603B\u8BC0\u300B \u5366\u6C14\u76DB\u8870\u4E0E\u4F53\u7528\u751F\u514B (0.43.0). It is folk interpretation with sources \u2014 NOT a prediction. Default false."
      },
      longitude: {
        type: "number",
        description: "True-solar-time correction (0.14.0): local longitude, east positive / west negative. Each degree away from 120\xB0E shifts 4 minutes (Urumqi 87.6 \u2248 \u2212130 min). Applies to the casting moment of both methods; for liuyao it decides the day stem used for \u516D\u795E. Omit to use clock time."
      },
      dst: {
        type: "string",
        enum: ["auto", "off"],
        description: "Daylight saving: auto (default) rewinds 60 min for the China 1986\u20131991 summer periods; off if the user already converted."
      },
      equationOfTime: {
        type: "boolean",
        description: "Also apply the equation of time (\xB116 min) on top of the longitude correction. Off by default."
      }
    },
    output: {
      schema: {
        type: "object",
        additionalProperties: false,
        properties: {
          method: { type: "string", required: true, enum: ["meihua", "liuyao"] },
          meihua: {
            type: "object",
            additionalProperties: false,
            properties: {
              // 0.38.0：起卦方式（time = 年月日时起卦，number = 报数起卦）
              mode: { type: "string", required: true, enum: ["time", "number"] },
              solarText: { type: "string", required: true },
              lunarText: { type: "string", required: true },
              yearBranch: { type: "string", required: true },
              lunarMonth: { type: "integer", required: true },
              lunarDay: { type: "integer", required: true },
              shiChen: { type: "string", required: true },
              hour: { type: "integer", required: true },
              numbers: {
                type: "object",
                required: true,
                additionalProperties: false,
                properties: {
                  year: { type: "integer", required: true },
                  month: { type: "integer", required: true },
                  day: { type: "integer", required: true },
                  hour: { type: "integer", required: true },
                  upperSum: { type: "integer", required: true },
                  totalSum: { type: "integer", required: true }
                }
              },
              // 0.38.0 可选字段：报数起卦时出现
              castNumbers: {
                type: "object",
                additionalProperties: false,
                properties: {
                  upper: { type: "integer", required: true },
                  lower: { type: "integer", required: true },
                  hourAdded: { type: "integer", required: true }
                }
              },
              upperNum: { type: "integer", required: true },
              lowerNum: { type: "integer", required: true },
              movingLine: { type: "integer", required: true },
              original: hexagram,
              mutual: hexagram,
              changed: hexagram,
              ti: { type: "string", required: true },
              yong: { type: "string", required: true },
              tiWuXing: { type: "string", required: true },
              yongWuXing: { type: "string", required: true },
              relation: { type: "string", required: true },
              solarTime: SOLAR_TIME_SCHEMA,
              note: { type: "string", required: true }
            }
          },
          liuyao: {
            type: "object",
            additionalProperties: false,
            properties: {
              lines: {
                type: "array",
                required: true,
                items: {
                  type: "object",
                  additionalProperties: false,
                  properties: {
                    position: { type: "integer", required: true },
                    value: { type: "integer", required: true },
                    yinYang: { type: "string", required: true, enum: ["\u9633", "\u9634"] },
                    moving: { type: "boolean", required: true },
                    description: { type: "string", required: true },
                    ganZhi: { type: "string", required: true },
                    wuXing: { type: "string", required: true },
                    liuQin: { type: "string", required: true },
                    liuShen: { type: "string", required: true },
                    shiYing: { type: "string", enum: ["\u4E16", "\u5E94"] },
                    // 0.42.0 可选客观标记：月令旺相休囚死 / 月破 / 逢日冲 / 旬空（纯查表与六冲，不含吉凶断语）
                    yueState: { type: "string", enum: ["\u65FA", "\u76F8", "\u4F11", "\u56DA", "\u6B7B"] },
                    yuePo: { type: "boolean" },
                    riChong: { type: "boolean" },
                    xunKong: { type: "boolean" }
                  }
                }
              },
              original: hexagram,
              changed: hexagramOptional,
              movingLines: { type: "array", required: true, items: { type: "integer" } },
              random: { type: "boolean", required: true },
              palace: { type: "string", required: true },
              palaceWuXing: { type: "string", required: true },
              positionName: { type: "string", required: true },
              shi: { type: "integer", required: true },
              ying: { type: "integer", required: true },
              dayGan: { type: "string", required: true },
              monthGanZhi: { type: "string" },
              dayGanZhi: { type: "string" },
              xunKong: { type: "string" },
              changedPalace: { type: "string" },
              changedLines: {
                type: "array",
                items: {
                  type: "object",
                  additionalProperties: false,
                  properties: {
                    ganZhi: { type: "string", required: true },
                    wuXing: { type: "string", required: true },
                    liuQin: { type: "string", required: true }
                  }
                }
              },
              // 0.14.0 可选字段：装卦推导链（八宫/世应/纳甲/六亲/六神/变卦）
              trace: {
                type: "array",
                items: {
                  type: "object",
                  additionalProperties: false,
                  properties: {
                    label: { type: "string", required: true },
                    detail: { type: "string", required: true }
                  }
                }
              },
              solarTime: SOLAR_TIME_SCHEMA,
              note: { type: "string", required: true }
            }
          },
          schoolReading: schoolReadingSchema
        }
      },
      render: (_args, value) => [{ type: "text", text: renderGua(value) }]
    },
    execute(args) {
      const correction = solarCorrectionOf(args);
      const pillarOptions = args.sect === 2 ? { ...correction, sect: 2 } : correction;
      if (args.method === "liuyao") {
        const clock = castClockOf(void 0, void 0, correction);
        const pillars = guaPillarsOf(void 0, void 0, pillarOptions);
        const liuyao = buildLiuyao(args.lines, pillars.dayGan, clock.adjustment, { monthGanZhi: pillars.monthGanZhi, dayGanZhi: pillars.dayGanZhi });
        const reading = args.schoolReading === true ? liuyaoSchoolReading(liuyao, args.direction !== void 0 ? { direction: args.direction } : {}) : null;
        const schoolReading = reading === null ? void 0 : {
          school: reading.school,
          summary: reading.summary,
          details: reading.details,
          candidates: reading.yingQi.map((q) => q.text),
          basis: reading.basis,
          disclaimer: reading.disclaimer
        };
        return Promise.resolve({
          method: "liuyao",
          liuyao,
          ...schoolReading !== void 0 ? { schoolReading } : {}
        });
      }
      let cast;
      if (args.numbers !== void 0) {
        if (!Array.isArray(args.numbers) || args.numbers.length !== 2) {
          throw new Error("numbers \u9700\u4E3A\u7528\u6237\u6240\u62A5\u7684\u4E24\u4E2A\u6574\u6570\uFF08\u5982 [3, 5]\uFF09");
        }
        const [upper, lower] = args.numbers;
        cast = { upper, lower, ...args.addHour !== void 0 ? { addHour: args.addHour } : {} };
      }
      const meihua = buildMeihua(args.date, args.hour, correction, cast);
      const mReading = args.schoolReading === true ? meihuaSchoolReading(meihua) : null;
      const mSchoolReading = mReading === null ? void 0 : {
        school: mReading.school,
        summary: mReading.summary,
        details: mReading.details,
        candidates: [],
        basis: mReading.basis,
        disclaimer: mReading.disclaimer
      };
      return Promise.resolve({ method: "meihua", meihua, ...mSchoolReading !== void 0 ? { schoolReading: mSchoolReading } : {} });
    },
    presentCall: () => ({ card: "generic", title: CARD_TITLES.gua, kind: "other" })
  });
}
var DESCRIBE_CALENDAR = `Manage local calendar events shown in the desktop almanac card (\u65E5\u7A0B): action = add | list | update | remove. Events are stored on this machine only (no network); background reminders are checked by the host process every 20s (still work when the window is closed to tray; not after fully quitting the app). Dates are Gregorian YYYY-MM-DD; optional time HH:mm (omit for all-day; all-day reminders use 09:00 local). repeat: none = one-off; yearly-solar = every year on the same Gregorian month-day; yearly-lunar = every year on the same lunar month-day derived from the base date (e.g. lunar birthdays; leap months match the same month by default, or pass lunarLeap="skip" to skip leap-month occurrences). remindBefore = minutes before the event (0 = on time; e.g. 10, 60, 1440). Use this for the user's own appointments and anniversaries; for scheduled agent tasks use the host schedule tools instead.`;
var CALENDAR_EVENT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    id: { type: "string", required: true },
    title: { type: "string", required: true },
    date: { type: "string", required: true },
    time: { type: "string" },
    repeat: { type: "string", required: true, enum: ["none", "yearly-solar", "yearly-lunar"] },
    lunarLeap: { type: "string", enum: ["same", "skip"] },
    remindBefore: { type: "integer", required: true },
    note: { type: "string" },
    createdAt: { type: "string", required: true }
  }
};
function buildCalendarTool(toolName) {
  return defineTool({
    name: toolName,
    description: DESCRIBE_CALENDAR,
    parameters: {
      action: {
        type: "string",
        required: true,
        enum: ["add", "list", "update", "remove"],
        description: "Operation to perform on local calendar events."
      },
      id: {
        type: "string",
        description: "Event id (required for update / remove; ids come from add or list)."
      },
      title: {
        type: "string",
        description: "Event title (required for add; optional for update)."
      },
      date: {
        type: "string",
        description: 'Gregorian date "YYYY-MM-DD" (required for add; for yearly-lunar this is the base date used to derive the lunar month/day).'
      },
      time: {
        type: "string",
        description: 'Optional "HH:mm" 24-hour time; omit for an all-day event. On update pass an empty string to clear the time.'
      },
      repeat: {
        type: "string",
        enum: ["none", "yearly-solar", "yearly-lunar"],
        description: "Repeat rule (default none). yearly-lunar repeats on the same lunar month/day each year."
      },
      lunarLeap: {
        type: "string",
        enum: ["same", "skip"],
        description: "For yearly-lunar only: same (default) = leap month counts as the same month and still reminds; skip = skip leap-month occurrences."
      },
      remindBefore: {
        type: "integer",
        description: "Minutes before the event to remind (0 = on time; default 0)."
      },
      note: {
        type: "string",
        description: "Optional note (on update pass an empty string to clear it)."
      }
    },
    output: {
      schema: {
        type: "object",
        additionalProperties: false,
        properties: {
          action: { type: "string", required: true, enum: ["add", "list", "update", "remove"] },
          ok: { type: "boolean", required: true },
          message: { type: "string", required: true },
          event: CALENDAR_EVENT_SCHEMA,
          events: { type: "array", items: CALENDAR_EVENT_SCHEMA }
        }
      },
      render: (_args, value) => [{ type: "text", text: renderCalendarEvent(value) }]
    },
    execute(args) {
      if (args.action === "list") {
        const events = listCalendarEvents();
        return Promise.resolve({
          action: "list",
          ok: true,
          message: events.length === 0 ? "\u5F53\u524D\u6CA1\u6709\u65E5\u7A0B" : `\u5171 ${events.length} \u6761\u65E5\u7A0B`,
          events
        });
      }
      if (args.action === "add") {
        const result = addCalendarEvent({
          title: args.title,
          date: args.date,
          ...args.time !== void 0 ? { time: args.time } : {},
          ...args.repeat !== void 0 ? { repeat: args.repeat } : {},
          ...args.lunarLeap !== void 0 ? { lunarLeap: args.lunarLeap } : {},
          ...args.remindBefore !== void 0 ? { remindBefore: args.remindBefore } : {},
          ...args.note !== void 0 ? { note: args.note } : {}
        });
        if (!result.ok) {
          return Promise.resolve({ action: "add", ok: false, message: result.message });
        }
        return Promise.resolve({
          action: "add",
          ok: true,
          message: `\u5DF2\u6DFB\u52A0\u65E5\u7A0B\uFF1A${describeCalendarEvent(result.event)}`,
          event: result.event
        });
      }
      if (args.action === "update") {
        if (typeof args.id !== "string" || args.id.trim() === "") {
          return Promise.resolve({ action: "update", ok: false, message: "\u7F3A\u5C11\u65E5\u7A0B id" });
        }
        const patch = {};
        if (args.title !== void 0) patch.title = args.title;
        if (args.date !== void 0) patch.date = args.date;
        if (args.time !== void 0) patch.time = args.time;
        if (args.repeat !== void 0) patch.repeat = args.repeat;
        if (args.lunarLeap !== void 0) patch.lunarLeap = args.lunarLeap;
        if (args.remindBefore !== void 0) patch.remindBefore = args.remindBefore;
        if (args.note !== void 0) patch.note = args.note;
        const result = updateCalendarEvent(args.id, patch);
        if (!result.ok) {
          return Promise.resolve({ action: "update", ok: false, message: result.message });
        }
        return Promise.resolve({
          action: "update",
          ok: true,
          message: `\u5DF2\u4FEE\u6539\u65E5\u7A0B\uFF1A${describeCalendarEvent(result.event)}`,
          event: result.event
        });
      }
      if (args.action === "remove") {
        if (typeof args.id !== "string" || args.id.trim() === "") {
          return Promise.resolve({ action: "remove", ok: false, message: "\u7F3A\u5C11\u65E5\u7A0B id" });
        }
        const result = removeCalendarEvent(args.id);
        if (!result.ok) {
          return Promise.resolve({ action: "remove", ok: false, message: result.message });
        }
        return Promise.resolve({
          action: "remove",
          ok: true,
          message: `\u5DF2\u5220\u9664\u65E5\u7A0B\uFF08id: ${result.removed}\uFF09`
        });
      }
      return Promise.resolve({ action: args.action, ok: false, message: "\u672A\u77E5\u64CD\u4F5C" });
    },
    presentCall: () => ({ card: "generic", title: CARD_TITLES.calendar, kind: "other" })
  });
}
var DESCRIBE_MY_ALMANAC = "Personalized almanac (\"\u6211\u7684\u9EC4\u5386\"): save the user's own birth info (self) and important people's zodiac/birth dates (relatives, e.g. \u5988\u5988/\u5408\u4F19\u4EBA), and check how a day relates to them. action: get (read saved profile), save (update profile; omitted self/relatives keep existing values, clearSelf=true clears self, removeRelativeId deletes one person), day (personal insight for date, default today), range (daily insights over startDate..endDate, max 31 days). Zodiac uses the BaZi LiChun (\u7ACB\u6625) year-pillar boundary, NOT Chinese New Year. Ten Gods use the same LunarUtil table as bazi_chart. XiYong (\u559C\u7528\u4E94\u884C) is NEVER inferred by the plugin \u2014 it is only reported when the user explicitly supplies xiYongWuXing. Output lists verifiable branch relations and Ten God meanings only; never turn them into deterministic good/bad verdicts. For action=day, each person also carries `taiSui`: whether their year branch \u503C/\u51B2/\u5211/\u5BB3/\u7834 the Tai Sui (the year branch, LiChun boundary; the same-branch case is \u503C\u592A\u5C81 = \u672C\u547D\u5E74). Report the relation and its literal meaning; \u5B89\u592A\u5C81 is a folk custom, not advice \u2014 never predict misfortune from it. Profile is stored locally in $DSH_HOME/almanac-profile.json and shared with the desktop card. Pure local computation, no network.";
var PROFILE_SELF_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    birthDate: { type: "string", required: true },
    birthHour: { type: "integer" },
    xiYongWuXing: { type: "string", enum: [...WU_XING_LIST] }
  }
};
var PROFILE_RELATIVE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    id: { type: "string", required: true },
    label: { type: "string", required: true },
    birthDate: { type: "string" },
    zodiac: { type: "string", required: true }
  }
};
var RELATION_HIT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    subject: { type: "string", required: true },
    branch: { type: "string", required: true },
    relation: { type: "string", enum: ["\u516D\u5408", "\u4E09\u5408", "\u516D\u51B2", "\u516D\u5BB3", "\u76F8\u5211", "\u81EA\u5211"] },
    tone: { type: "string", required: true, enum: ["harmony", "clash", "neutral"] },
    text: { type: "string", required: true }
  }
};
var TAI_SUI_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    yearGanZhi: { type: "string", required: true },
    yearBranch: { type: "string", required: true },
    taiSuiZodiac: { type: "string", required: true },
    branch: { type: "string", required: true },
    relations: { type: "array", required: true, items: { type: "string", enum: [...TAI_SUI_RELATIONS] } },
    isFan: { type: "boolean", required: true },
    note: { type: "string", required: true }
  }
};
var INSIGHT_ITEM_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    date: { type: "string", required: true },
    dayGanZhi: { type: "string", required: true },
    dayWuXing: {
      type: "object",
      required: true,
      additionalProperties: false,
      properties: {
        gan: { type: "string", required: true },
        zhi: { type: "string", required: true }
      }
    },
    self: {
      type: "object",
      additionalProperties: false,
      properties: {
        zodiac: { type: "string", required: true },
        dayMaster: { type: "string", required: true },
        dayMasterWuXing: { type: "string", required: true },
        tenGod: { type: "string", required: true },
        tenGodNote: { type: "string", required: true },
        yearRelation: RELATION_HIT_SCHEMA,
        dayBranchRelation: RELATION_HIT_SCHEMA,
        xiYongNote: { type: "string" },
        taiSui: TAI_SUI_SCHEMA
      }
    },
    relatives: {
      type: "array",
      required: true,
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          id: { type: "string", required: true },
          label: { type: "string", required: true },
          zodiac: { type: "string", required: true },
          branch: { type: "string", required: true },
          relation: { type: "string", enum: ["\u516D\u5408", "\u4E09\u5408", "\u516D\u51B2", "\u516D\u5BB3", "\u76F8\u5211", "\u81EA\u5211"] },
          isChong: { type: "boolean", required: true },
          note: { type: "string", required: true },
          taiSui: TAI_SUI_SCHEMA
        }
      }
    },
    summaryLines: { type: "array", required: true, items: { type: "string" } },
    notes: { type: "array", required: true, items: { type: "string" } }
  }
};
function toSelfChartBrief(self) {
  const c = computePersonChart(self);
  return {
    zodiac: c.zodiac,
    yearGanZhi: c.yearGanZhi,
    dayGanZhi: c.dayGanZhi,
    dayMaster: c.dayMaster,
    dayBranch: c.dayBranch,
    timeKnown: c.timeKnown
  };
}
function buildMyAlmanacTool(toolName) {
  return defineTool({
    name: toolName,
    description: DESCRIBE_MY_ALMANAC,
    parameters: {
      action: {
        type: "string",
        required: true,
        enum: ["get", "save", "day", "range"],
        description: "get = read profile; save = update profile (merge by default); day = personal insight for one day; range = personal insights for startDate..endDate (max 31 days)."
      },
      self: {
        type: "object",
        additionalProperties: false,
        description: "For save: own birth info. Omit to keep current self. birthDate required when there is no existing self.",
        properties: {
          birthDate: { type: "string", description: 'Gregorian birth date "YYYY-MM-DD" (1920-01-01..2100-12-31).' },
          birthHour: { type: "integer", description: "Birth hour 0-23 (clock time). Omit if unknown; year/day pillars do not depend on it except LiChun boundary instants." },
          xiYongWuXing: { type: "string", enum: [...WU_XING_LIST], description: "User-specified favorable element (only when the user states it; never guess it for them)." }
        }
      },
      clearSelf: { type: "boolean", description: "For save: set true to clear own birth info." },
      relatives: {
        type: "array",
        description: `For save: full replacement list of relatives (max ${MAX_RELATIVES}). Omit to keep current list.`,
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            id: { type: "string", description: "Keep existing id when editing an item; omit for new people." },
            label: { type: "string", required: true, description: "Display label, e.g. \u5988\u5988, \u5408\u4F19\u4EBA (1-20 chars)." },
            birthDate: { type: "string", description: 'Gregorian birth date "YYYY-MM-DD". If given, zodiac is derived via LiChun rule and overrides zodiac field.' },
            zodiac: { type: "string", enum: [...ZODIAC_LIST], description: "Zodiac short name (\u9F20..\u732A), required when birthDate is omitted." }
          }
        }
      },
      removeRelativeId: { type: "string", description: "For save: delete one relative by id." },
      date: { type: "string", description: 'For day: Gregorian date "YYYY-MM-DD" (default today).' },
      startDate: { type: "string", description: 'For range: start date "YYYY-MM-DD" (required for range).' },
      endDate: { type: "string", description: 'For range: end date "YYYY-MM-DD" inclusive, within 31 days of startDate (required for range).' }
    },
    output: {
      schema: {
        type: "object",
        additionalProperties: false,
        properties: {
          action: { type: "string", required: true, enum: ["get", "save", "day", "range"] },
          ok: { type: "boolean", required: true },
          message: { type: "string", required: true },
          profile: {
            type: "object",
            additionalProperties: false,
            properties: {
              self: PROFILE_SELF_SCHEMA,
              relatives: { type: "array", required: true, items: PROFILE_RELATIVE_SCHEMA }
            }
          },
          selfChart: {
            type: "object",
            additionalProperties: false,
            properties: {
              zodiac: { type: "string", required: true },
              yearGanZhi: { type: "string", required: true },
              dayGanZhi: { type: "string", required: true },
              dayMaster: { type: "string", required: true },
              dayBranch: { type: "string", required: true },
              timeKnown: { type: "boolean", required: true }
            }
          },
          day: INSIGHT_ITEM_SCHEMA,
          days: { type: "array", items: INSIGHT_ITEM_SCHEMA },
          notes: { type: "array", items: { type: "string" } },
          disclaimer: { type: "string" }
        }
      },
      render: (_args, value) => [{ type: "text", text: renderMyAlmanac(value) }]
    },
    execute(args) {
      if (args.action === "get") {
        const profile2 = loadProfile();
        const selfChart = profile2.self !== void 0 ? toSelfChartBrief(profile2.self) : void 0;
        return Promise.resolve({
          action: "get",
          ok: true,
          message: profile2.self === void 0 && profile2.relatives.length === 0 ? "\u5C1A\u672A\u4FDD\u5B58\u6211\u7684\u9EC4\u5386\u6863\u6848" : "\u5DF2\u8BFB\u53D6\u6211\u7684\u9EC4\u5386\u6863\u6848",
          profile: profile2,
          ...selfChart !== void 0 ? { selfChart } : {},
          disclaimer: DISCLAIMER
        });
      }
      if (args.action === "save") {
        const current = loadProfile();
        let self = current.self;
        if (args.clearSelf === true) self = void 0;
        else if (args.self !== void 0) {
          self = {
            ...args.self.birthDate !== void 0 ? { birthDate: args.self.birthDate } : current.self !== void 0 ? { birthDate: current.self.birthDate } : {},
            ...args.self.birthHour !== void 0 ? { birthHour: args.self.birthHour } : self?.birthHour !== void 0 ? { birthHour: self.birthHour } : {},
            ...args.self.xiYongWuXing !== void 0 ? { xiYongWuXing: args.self.xiYongWuXing } : self?.xiYongWuXing !== void 0 ? { xiYongWuXing: self.xiYongWuXing } : {}
          };
        }
        let relatives = args.relatives !== void 0 ? args.relatives.map((item) => ({ ...item, ...item.zodiac !== void 0 ? { zodiac: item.zodiac } : {} })) : current.relatives.slice();
        if (typeof args.removeRelativeId === "string" && args.removeRelativeId.trim() !== "") {
          const before = relatives.length;
          relatives = relatives.filter((item) => item.id !== args.removeRelativeId);
          if (relatives.length === before) {
            return Promise.resolve({ action: "save", ok: false, message: `\u672A\u627E\u5230 id \u4E3A ${args.removeRelativeId} \u7684\u4EB2\u53CB` });
          }
        }
        const candidate = { relatives };
        if (self !== void 0) candidate.self = self;
        const check = normalizeProfile(candidate);
        if (!check.ok) {
          return Promise.resolve({ action: "save", ok: false, message: check.message });
        }
        const result = updateProfile(check.value);
        if (!result.ok) return Promise.resolve({ action: "save", ok: false, message: result.message });
        return Promise.resolve({
          action: "save",
          ok: true,
          message: "\u5DF2\u4FDD\u5B58\u6211\u7684\u9EC4\u5386\u6863\u6848\uFF08\u684C\u9762\u5361\u7247\u5237\u65B0\u540E\u540C\u6B65\u663E\u793A\uFF09",
          profile: result.profile,
          ...result.profile.self !== void 0 ? { selfChart: toSelfChartBrief(result.profile.self) } : {},
          disclaimer: DISCLAIMER
        });
      }
      if (args.action === "day") {
        const profile2 = loadProfile();
        const targetDate = typeof args.date === "string" && args.date !== "" ? args.date : void 0;
        const targetYmd = resolveSolar(targetDate, "date").toYmd();
        const insight = personalDayInsight(profile2, targetYmd);
        const selfChart = profile2.self !== void 0 ? toSelfChartBrief(profile2.self) : void 0;
        return Promise.resolve({
          action: "day",
          ok: true,
          message: `${insight.date} \u6211\u7684\u9EC4\u5386`,
          profile: profile2,
          ...selfChart !== void 0 ? { selfChart } : {},
          day: insight,
          notes: insight.notes,
          disclaimer: DISCLAIMER
        });
      }
      if (typeof args.startDate !== "string" || args.startDate === "" || typeof args.endDate !== "string" || args.endDate === "") {
        return Promise.resolve({ action: "range", ok: false, message: "range \u9700\u540C\u65F6\u63D0\u4F9B startDate \u4E0E endDate\uFF08YYYY-MM-DD\uFF09" });
      }
      const span = daysBetween(args.startDate, args.endDate) + 1;
      if (span < 1) {
        return Promise.resolve({ action: "range", ok: false, message: "endDate \u4E0D\u80FD\u65E9\u4E8E startDate" });
      }
      if (span > 31) {
        return Promise.resolve({ action: "range", ok: false, message: `\u8303\u56F4\u6700\u591A 31 \u5929\uFF08\u5F53\u524D ${span} \u5929\uFF09` });
      }
      const profile = loadProfile();
      const startSolar = resolveSolar(args.startDate, "startDate");
      const days = [];
      for (let i = 0; i < span; i += 1) {
        const s = startSolar.next(i);
        const ymd = `${s.getYear()}-${String(s.getMonth()).padStart(2, "0")}-${String(s.getDay()).padStart(2, "0")}`;
        days.push(personalDayInsight(profile, ymd, { taiSui: false }));
      }
      return Promise.resolve({
        action: "range",
        ok: true,
        message: `${args.startDate} \u81F3 ${args.endDate} \u5171 ${span} \u5929\u6211\u7684\u9EC4\u5386`,
        profile,
        days,
        disclaimer: DISCLAIMER
      });
    },
    presentCall: () => ({ card: "generic", title: CARD_TITLES.myAlmanac, kind: "other" })
  });
}
var DESCRIBE_PICK_PLAN = 'Big-day picker workbench ("\u5927\u4E8B\u62E9\u65E5\u5DE5\u4F5C\u53F0"): find candidate dates for an important event (\u642C\u5BB6/\u7ED3\u5A5A/\u5F00\u4E1A/\u7B7E\u7EA6/\u51FA\u884C/\u88C5\u4FEE...) with transparent rules: filters out days where the almanac says \u5FCC/\u4E0D\u5B9C (and by default days not marked \u5B9C for the event), filters out days whose day branch \u516D\u51B2 clashes with any participant zodiac (auto-loads self + relatives from the saved my_almanac profile when useProfile=true), optional weekendOnly / preferWeekend / timeWindow (morning 07:00-12:00, afternoon 12:00-18:00) / excludeDates, then scores each remaining day with a published rule set (\u5B9C +30; \u9EC4\u9053 +10 / \u9ED1\u9053 -5; \u5EFA\u9664\u53E3\u8BC0 \u6210\u5F00+10 \u9664\u5B9A\u6267+6 \u5371+3 \u5EFA\u6EE1\u5E73\u6536\u95ED\u7834-3; \u5409\u65F6\u22652 +8 / 1 +4 excluding hours clashing participants; preferWeekend +8; \u516D\u5408/\u4E09\u5408 with participants +4 each up to +8) and returns lucky hour windows. Every excluded count and every score factor is reported \u2014 no black-box weights. Use almanac_pick_day for a quick simple list; use this tool when the user wants a plan that avoids clashing with family/partners, prefers weekends or time windows, or wants lucky hours. Never claim a date is guaranteed good/bad; let the user decide. Do NOT create calendar events automatically \u2014 ask the user to pick a candidate, then call calendar_event. Zodiac uses the BaZi LiChun year-pillar boundary. Pure local computation, no network.';
var PICK_PLAN_FACTOR_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    label: { type: "string", required: true },
    points: { type: "integer", required: true }
  }
};
var PICK_PLAN_HOUR_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    start: { type: "string", required: true },
    name: { type: "string", required: true },
    ganZhi: { type: "string", required: true },
    label: { type: "string", required: true }
  }
};
var PICK_PLAN_CANDIDATE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    date: { type: "string", required: true },
    weekday: { type: "string", required: true },
    lunarText: { type: "string", required: true },
    dayGanZhi: { type: "string", required: true },
    zhiXing: { type: "string", required: true },
    tianShen: { type: "string", required: true },
    tianShenType: { type: "string", required: true },
    chongZodiac: { type: "string", required: true },
    verdict: { type: "string", required: true, enum: ["\u5B9C", "\u672A\u660E\u786E"] },
    score: { type: "integer", required: true },
    factors: { type: "array", required: true, items: PICK_PLAN_FACTOR_SCHEMA },
    luckyHours: { type: "array", required: true, items: PICK_PLAN_HOUR_SCHEMA },
    notes: { type: "array", required: true, items: { type: "string" } }
  }
};
function buildPickPlanTool(toolName) {
  return defineTool({
    name: toolName,
    description: DESCRIBE_PICK_PLAN,
    parameters: {
      event: {
        type: "string",
        required: true,
        description: "Activity to plan for. Colloquial Chinese (\u642C\u5BB6/\u642C\u5BB6\u5165\u5B85/\u7ED3\u5A5A/\u5F00\u4E1A/\u7B7E\u7EA6/\u51FA\u884C/\u88C5\u4FEE...) or a standard almanac term (\u79FB\u5F99/\u5165\u5B85/\u5AC1\u5A36/\u5F00\u5E02/\u7ACB\u5238/\u51FA\u884C/\u4FEE\u9020...)."
      },
      startDate: { type: "string", description: 'Scan start, Gregorian "YYYY-MM-DD" (default today).' },
      endDate: { type: "string", description: 'Scan end (inclusive), "YYYY-MM-DD". Omit to scan `days` days forward from startDate.' },
      days: { type: "integer", description: "Days to scan when endDate is omitted, 1-180, default 60." },
      participants: {
        type: "array",
        description: "Extra participants beyond the saved profile (e.g. a friend without a saved relative entry). Each item needs label + zodiac.",
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            label: { type: "string", required: true, description: "Display label, e.g. \u65B0\u90CE, \u65B0\u5A18, \u5408\u4F19\u4EBA." },
            zodiac: { type: "string", required: true, enum: [...ZODIAC_LIST], description: "Zodiac short name (\u9F20..\u732A), LiChun year-pillar convention." }
          }
        }
      },
      useProfile: { type: "boolean", description: "Default true: auto-include self and relatives from the saved my_almanac profile as participants." },
      includeSelf: { type: "boolean", description: "With useProfile=true: include self (default true)." },
      relativeIds: {
        type: "array",
        description: "With useProfile=true: only include these relative ids (from my_almanac get). Omit = all saved relatives.",
        items: { type: "string" }
      },
      avoidClash: { type: "boolean", description: "Default true: hard-exclude days whose day branch \u516D\u51B2 clashes with any participant zodiac." },
      requireYi: { type: "boolean", description: "Default true: only keep days the almanac marks \u5B9C for the event (\u672A\u660E\u786E excluded; \u5FCC/\u4E0D\u5B9C always excluded). Set false to allow \u672A\u660E\u786E days." },
      weekendOnly: { type: "boolean", description: "Default false: keep \u5468\u516D/\u5468\u65E5 only." },
      preferWeekend: { type: "boolean", description: "Default false: add +8 to weekend candidates (soft preference)." },
      timeWindow: { type: "string", enum: ["any", "morning", "afternoon"], description: "Lucky-hour window preference: any (default), morning 07:00-12:00, afternoon 12:00-18:00." },
      excludeDates: {
        type: "array",
        description: 'Dates to exclude manually, "YYYY-MM-DD" strings.',
        items: { type: "string" }
      },
      limit: { type: "integer", description: "Max candidates to return, 1-12, default 6." }
    },
    output: {
      schema: {
        type: "object",
        additionalProperties: false,
        properties: {
          ok: { type: "boolean", required: true },
          message: { type: "string", required: true },
          event: { type: "string", required: true },
          matchedEvent: { type: "boolean", required: true },
          resolvedTerms: { type: "array", required: true, items: { type: "string" } },
          availableTerms: { type: "array", items: { type: "string" } },
          rangeStart: { type: "string", required: true },
          rangeEnd: { type: "string", required: true },
          totalDays: { type: "integer", required: true },
          participants: {
            type: "array",
            required: true,
            items: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", required: true },
                branch: { type: "string", required: true }
              }
            }
          },
          options: {
            type: "object",
            required: true,
            additionalProperties: false,
            properties: {
              avoidClash: { type: "boolean", required: true },
              requireYi: { type: "boolean", required: true },
              weekendOnly: { type: "boolean", required: true },
              preferWeekend: { type: "boolean", required: true },
              timeWindow: { type: "string", required: true, enum: ["any", "morning", "afternoon"] },
              limit: { type: "integer", required: true }
            }
          },
          excluded: {
            type: "object",
            required: true,
            additionalProperties: false,
            properties: {
              scanned: { type: "integer", required: true },
              byEventJi: { type: "integer", required: true },
              notYi: { type: "integer", required: true },
              byClash: { type: "integer", required: true },
              byWeekend: { type: "integer", required: true },
              manualExcluded: { type: "integer", required: true },
              kept: { type: "integer", required: true }
            }
          },
          totalCandidates: { type: "integer", required: true },
          candidates: { type: "array", required: true, items: PICK_PLAN_CANDIDATE_SCHEMA },
          scoringNotes: { type: "array", required: true, items: { type: "string" } },
          notes: { type: "array", required: true, items: { type: "string" } },
          disclaimer: { type: "string", required: true }
        }
      },
      render: (_args, value) => [{ type: "text", text: renderPickPlan(value) }]
    },
    execute(args) {
      const profile = args.useProfile !== false ? loadProfile() : { relatives: [] };
      const baseParticipants = args.useProfile !== false ? participantsFromProfile(profile, { includeSelf: args.includeSelf, relativeIds: args.relativeIds ?? null }) : [];
      const extraParticipants = [];
      for (const p of args.participants ?? []) {
        const branch = branchOfZodiac(p.zodiac);
        if (branch === void 0) {
          throw new Error(`\u53C2\u4E0E\u8005\u300C${p.label}\u300D\u7684\u751F\u8096\u300C${p.zodiac}\u300D\u65E0\u6548\uFF0C\u5E94\u4E3A ${ZODIAC_LIST.join("/")} \u4E4B\u4E00`);
        }
        extraParticipants.push({ label: p.label, branch });
      }
      const participants = [...baseParticipants, ...extraParticipants];
      const result = planPickDays({
        event: args.event,
        ...args.startDate !== void 0 ? { startDate: args.startDate } : {},
        ...args.endDate !== void 0 ? { endDate: args.endDate } : {},
        ...args.days !== void 0 ? { days: args.days } : {},
        participants,
        ...args.avoidClash !== void 0 ? { avoidClash: args.avoidClash } : {},
        ...args.requireYi !== void 0 ? { requireYi: args.requireYi } : {},
        ...args.weekendOnly !== void 0 ? { weekendOnly: args.weekendOnly } : {},
        ...args.preferWeekend !== void 0 ? { preferWeekend: args.preferWeekend } : {},
        ...args.timeWindow !== void 0 ? { timeWindow: args.timeWindow } : {},
        ...args.excludeDates !== void 0 ? { excludeDates: args.excludeDates } : {},
        ...args.limit !== void 0 ? { limit: args.limit } : {}
      });
      let message;
      if (!result.matchedEvent) {
        message = `\u4E8B\u9879\u300C${result.event}\u300D\u672A\u5339\u914D\u9EC4\u5386\u8BCD\u6761`;
      } else if (result.candidates.length === 0) {
        message = `\u8303\u56F4\u5185 ${result.totalDays} \u5929\u6CA1\u6709\u6EE1\u8DB3\u5168\u90E8\u786C\u6761\u4EF6\u7684\u5019\u9009`;
      } else {
        message = `\u5171\u626B\u63CF ${result.totalDays} \u5929\uFF0C\u8FDB\u5165\u6253\u5206 ${result.totalCandidates} \u5929\uFF0C\u6309\u900F\u660E\u5206\u503C\u5217\u51FA\u524D ${result.candidates.length} \u5929`;
      }
      return Promise.resolve({ ok: true, message, ...result });
    },
    presentCall: () => ({ card: "generic", title: CARD_TITLES.pickPlan, kind: "other" })
  });
}
var DIVINATION_CASES_NOTE = "\u6570\u636E\u6765\u81EA\u7528\u6237\u624B\u52A8\u5B58\u5165\u7684\u672C\u673A\u5366\u4F8B\u5E93\uFF08\u670D\u52A1\u7AEF\u6587\u4EF6 almanac-cases.json\uFF0C\u4E0E\u684C\u9762\u5366\u4F8B\u5E93\u5F39\u5C42\u540C\u6B65\uFF09\uFF0C\u53EA\u542B\u8F93\u5165\u53C2\u6570\u4E0E\u5907\u6CE8/\u6807\u7B7E/\u5E94\u9A8C\u72B6\u6001\uFF0C\u4E0D\u542B\u76D8\u9762\u91CD\u6392\u7ED3\u679C\u3002\u5E94\u9A8C(hit)/\u672A\u5E94(miss) \u4E3A\u7528\u6237\u4E3B\u89C2\u6807\u6CE8\uFF1Bstats \u7684 byStatus\u3001byKind \u4E0E totalMatched \u57FA\u4E8E\u540C\u4E00\u7B5B\u9009\u96C6\u5408\u3002\u7B97\u300C\u5DF2\u51FA\u7ED3\u679C\u7684\u5E94\u9A8C\u5360\u6BD4\u300D\u53EF\u7528 hit/(hit+miss) \u5E76\u8BF4\u660E\u5206\u6BCD\u6392\u9664\u4E86\u5F85\u9A8C(pending)\uFF0C\u4E14\u6837\u672C\u4EC5\u53CD\u6620\u7528\u6237\u4E2A\u4EBA\u8BB0\u5F55\uFF0C\u4E0D\u4EE3\u8868\u5BA2\u89C2\u9884\u6D4B\u51C6\u786E\u7387\u3002";
function parseYmdFilter(raw, label) {
  if (raw === void 0 || raw === "") return void 0;
  if (typeof raw !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) throw new Error(`${label} \u987B\u4E3A YYYY-MM-DD\uFF0C\u5982 2026-01-15`);
  const [y, m, d] = raw.split("-").map(Number);
  const probe = new Date(Date.UTC(y, m - 1, d));
  if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== m - 1 || probe.getUTCDate() !== d) {
    throw new Error(`${label} \u4E0D\u662F\u6709\u6548\u516C\u5386\u65E5\u671F\uFF1A${raw}`);
  }
  return raw;
}
function buildDivinationCasesTool(toolName, file) {
  const kindEnum = Object.keys(CASE_KIND_LABELS);
  const bucketSchema = {
    type: "object",
    additionalProperties: false,
    properties: {
      name: { type: "string", required: true },
      count: { type: "integer", required: true }
    }
  };
  return defineTool({
    name: toolName,
    description: `Read-only query and statistics over the user's locally saved divination cases (\u5366\u4F8B\u5E93\uFF1A\u516D\u723B/\u6885\u82B1/\u5C0F\u516D\u58EC/\u7D2B\u5FAE/\u7075\u7B7E\uFF0C\u7528\u6237\u624B\u52A8\u5B58\u5165\u5E76\u6807\u8BB0 \u5F85\u9A8C/\u5E94\u9A8C/\u672A\u5E94/\u4F5C\u5E9F\uFF0C\u5199\u5907\u6CE8\u4E0E\u6807\u7B7E)\u3002 Use action="list" (default) to fetch entries, or action="stats" for counts by status/kind/direction/tag on the same matched set.  Never invent entries: if totalMatched is 0, say no matching cases were found in local storage. Do not draw deterministic fortune conclusions from user-marked hit/miss counts.`,
    parameters: {
      action: { type: "string", enum: ["list", "stats"], description: "list = \u8FD4\u56DE\u5366\u4F8B\u660E\u7EC6\uFF08\u9ED8\u8BA4\uFF09\uFF1Bstats = \u53EA\u8FD4\u56DE\u7EDF\u8BA1\u5206\u5E03\uFF08cases \u4E3A\u7A7A\u6570\u7EC4\uFF0C\u7701 token\uFF09" },
      kind: { type: "string", enum: ["liuyao", "meihua", "xiaoliuren", "ziwei", "lingqian"], description: "\u6309\u5366\u7C7B\u7B5B\u9009\uFF08\u53EF\u9009\uFF0C\u4E0D\u9650\u5219\u7701\u7565\uFF09" },
      status: { type: "string", enum: ["pending", "hit", "miss", "void", "all"], description: "\u6309\u7528\u6237\u6807\u6CE8\u7684\u5E94\u9A8C\u72B6\u6001\u7B5B\u9009\uFF1Apending \u5F85\u9A8C / hit \u5E94\u9A8C / miss \u672A\u5E94 / void \u4F5C\u5E9F / all \u5168\u90E8\uFF08\u9ED8\u8BA4 all\uFF09" },
      direction: { type: "string", description: '\u6309\u8BE2\u95EE\u65B9\u5411\u7CBE\u786E\u7B5B\u9009\uFF08\u5982 "\u4E8B\u4E1A"\u3001"\u8D22\u8FD0"\u3001"\u611F\u60C5"\uFF0C\u53EF\u9009\uFF09' },
      query: { type: "string", description: "\u5173\u952E\u8BCD\u7B5B\u9009\uFF08\u5339\u914D\u5366\u540D / \u6240\u95EE / \u5907\u6CE8 / \u65B9\u5411 / \u6807\u7B7E\uFF0C\u53EF\u9009\uFF09" },
      tags: { type: "array", items: { type: "string" }, description: "\u6807\u7B7E\u7B5B\u9009\uFF0C\u591A\u4E2A\u6807\u7B7E\u4E3A\u300C\u540C\u65F6\u5305\u542B\u300D(AND)" },
      since: { type: "string", description: "\u8D77\u59CB\u65E5\u671F YYYY-MM-DD\uFF08\u542B\u5F53\u65E5\uFF0C\u6309\u5366\u4F8B\u65E5\u671F\u7B5B\u9009\uFF0C\u53EF\u9009\uFF09" },
      until: { type: "string", description: "\u622A\u6B62\u65E5\u671F YYYY-MM-DD\uFF08\u542B\u5F53\u65E5\uFF0C\u53EF\u9009\uFF09" },
      limit: { type: "integer", description: "list \u6A21\u5F0F\u8FD4\u56DE\u660E\u7EC6\u7684\u6700\u5927\u6761\u6570\uFF081\u2013480\uFF0C\u9ED8\u8BA4 50\uFF09" }
    },
    output: {
      schema: {
        type: "object",
        additionalProperties: false,
        properties: {
          action: { type: "string", required: true, enum: ["list", "stats"] },
          totalMatched: { type: "integer", required: true },
          returned: { type: "integer", required: true },
          truncated: { type: "boolean", required: true },
          stats: {
            type: "object",
            required: true,
            additionalProperties: false,
            properties: {
              total: { type: "integer", required: true },
              byStatus: {
                type: "object",
                required: true,
                additionalProperties: false,
                properties: {
                  pending: { type: "integer", required: true },
                  hit: { type: "integer", required: true },
                  miss: { type: "integer", required: true },
                  void: { type: "integer", required: true }
                }
              },
              byKind: {
                type: "object",
                required: true,
                additionalProperties: false,
                properties: Object.fromEntries(kindEnum.map((k) => [k, { type: "integer", required: true }]))
              },
              byDirection: { type: "array", required: true, items: bucketSchema },
              topTags: { type: "array", required: true, items: bucketSchema }
            }
          },
          cases: {
            type: "array",
            required: true,
            items: {
              type: "object",
              additionalProperties: false,
              properties: {
                id: { type: "string", required: true },
                at: { type: "string", required: true },
                kind: { type: "string", required: true, enum: ["liuyao", "meihua", "xiaoliuren", "ziwei", "lingqian"] },
                label: { type: "string", required: true },
                question: { type: "string", required: true },
                status: { type: "string", required: true, enum: ["pending", "hit", "miss", "void"] },
                params: { type: "object", required: true, additionalProperties: true },
                direction: { type: "string" },
                note: { type: "string" },
                tags: { type: "array", items: { type: "string" } },
                boardId: { type: "string" }
              }
            }
          },
          note: { type: "string", required: true }
        }
      },
      render: (_args, value) => [{ type: "text", text: renderDivinationCases(value) }]
    },
    execute(args) {
      const actionRaw = args.action;
      if (actionRaw !== void 0 && actionRaw !== "list" && actionRaw !== "stats") {
        throw new Error(`action \u987B\u4E3A list \u6216 stats\uFF0C\u6536\u5230 ${String(actionRaw)}`);
      }
      const action = actionRaw === "stats" ? "stats" : "list";
      const kindRaw = args.kind;
      if (kindRaw !== void 0 && kindRaw !== "" && !kindEnum.includes(kindRaw)) {
        throw new Error(`kind \u987B\u4E3A ${kindEnum.join("/")}\uFF0C\u6536\u5230 ${kindRaw}`);
      }
      const statusArg = args.status;
      const statusRaw = statusArg === void 0 || statusArg === "" || statusArg === "all" ? "all" : statusArg;
      if (statusRaw !== "all" && !CASE_STATUSES.includes(statusRaw)) {
        throw new Error(`status \u987B\u4E3A pending/hit/miss/void/all\uFF0C\u6536\u5230 ${String(args.status)}`);
      }
      if (args.tags !== void 0 && (!Array.isArray(args.tags) || args.tags.some((t) => typeof t !== "string"))) {
        throw new Error("tags \u987B\u4E3A\u5B57\u7B26\u4E32\u6570\u7EC4");
      }
      const since = parseYmdFilter(args.since, "since");
      const until = parseYmdFilter(args.until, "until");
      let limit = 50;
      if (args.limit !== void 0) {
        if (!Number.isInteger(args.limit) || args.limit < 1 || args.limit > 480) {
          throw new Error(`limit \u987B\u4E3A 1\u2013480 \u7684\u6574\u6570\uFF0C\u6536\u5230 ${String(args.limit)}`);
        }
        limit = args.limit;
      }
      const all = listStoredCases(file);
      const matched = filterCasesDetailed(all, {
        status: statusRaw,
        ...kindRaw !== void 0 && kindRaw !== "" ? { kind: kindRaw } : {},
        ...typeof args.direction === "string" && args.direction.trim() !== "" ? { direction: args.direction } : {},
        ...typeof args.query === "string" && args.query !== "" ? { query: args.query } : {},
        ...args.tags !== void 0 ? { tags: args.tags } : {},
        ...since !== void 0 ? { since } : {},
        ...until !== void 0 ? { until } : {}
      });
      const stats = caseStatsOf(matched);
      const shown = action === "list" ? matched.slice(0, limit) : [];
      const value = {
        action,
        totalMatched: matched.length,
        returned: shown.length,
        truncated: action === "list" && matched.length > limit,
        stats,
        cases: shown,
        note: DIVINATION_CASES_NOTE
      };
      return Promise.resolve(value);
    }
  });
}
function apply(ctx, config) {
  const names = resolveConfig(config);
  const candidates = [
    buildTodayTool(names.today, names.developerView),
    buildPickTool(names.pickDay),
    buildRangeTool(names.range),
    buildBaziTool(names.bazi),
    buildFortuneTool(names.fortune),
    buildXiaoLiuRenTool(names.liuRen),
    buildGuaTool(names.gua),
    buildCalendarTool(names.calendarEvent),
    buildMyAlmanacTool(names.myAlmanac),
    buildPickPlanTool(names.pickPlan),
    buildDivinationCasesTool(names.cases)
  ];
  for (const tool of candidates) {
    try {
      if (ctx.tools.get(tool.name) !== void 0) {
        ctx.logger.warn(
          `dsh-almanac: tool "${tool.name}" is already registered by another plugin \u2014 standing by (set \`toolNames\` in this bundle row's config to coexist)`
        );
        continue;
      }
      ctx.tools.register(tool);
    } catch (error) {
      ctx.logger.error(
        `dsh-almanac: failed to register tool "${tool.name}" \u2014 ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }
  registerCommands(ctx);
  try {
    const inject2 = ctx.inject;
    if (typeof inject2 === "function") {
      inject2.call(ctx, ["connection", "webServer"], (scoped) => {
        try {
          const connection = scoped.get?.("connection");
          if (connection?.rpc?.handle !== void 0) {
            connection.rpc.handle("/almanac-calendar", createCalendarRpcHandler());
            connection.rpc.handle("/almanac-profile", createProfileRpcHandler());
            connection.rpc.handle("/almanac-cases", createCaseRpcHandler());
            connection.rpc.handle("/almanac-journal", createJournalRpcHandler());
          }
        } catch (error) {
          ctx.logger.warn(
            `dsh-almanac: calendar RPC unavailable \u2014 ${error instanceof Error ? error.message : String(error)}`
          );
        }
      });
    }
  } catch (error) {
    ctx.logger.warn(
      `dsh-almanac: calendar RPC unavailable \u2014 ${error instanceof Error ? error.message : String(error)}`
    );
  }
  if (names.backgroundReminders) {
    try {
      const stop = startReminderScheduler({ logger: ctx.logger });
      const onDispose = ctx.on;
      if (typeof onDispose === "function") {
        try {
          onDispose.call(ctx, "dispose", stop);
        } catch {
        }
      }
    } catch (error) {
      ctx.logger.warn(
        `dsh-almanac: background reminder scheduler unavailable \u2014 ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }
}
export {
  apply,
  buildDivinationCasesTool,
  inject,
  name
};
