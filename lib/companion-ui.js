import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/**
 * 占卜面板空状态的陪伴入口（0.45.0，0.46.0 抽出）：
 * 还没起卦时也给一个「不想起卦也可以」的出口——「写一句」去心情手账，「缓一缓」去安慰区块。
 * 点击行为由调用方通过 `onPick` 注入（client 里传 `openCheckinAt`）。
 */
export function CompanionEmptyHint({ onPick }) {
    const chip = {
        padding: '2px 9px', fontSize: 11, lineHeight: 1.6, borderRadius: 12, cursor: 'pointer',
        border: '1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.28))',
        background: 'transparent', color: 'var(--dsw-alias-label-secondary, #6b7280)',
    };
    return (_jsxs("div", { style: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, flexWrap: 'wrap', fontSize: 11 }, children: [_jsx("span", { style: { color: 'var(--dsw-alias-label-tertiary, #9ca3af)' }, children: "\u4E0D\u60F3\u8D77\u5366\u4E5F\u6CA1\u5173\u7CFB\uFF1A" }), _jsx("button", { type: "button", onClick: () => { onPick('journal'); }, style: chip, title: "\u6253\u5F00\u9EC4\u5386\u6D6E\u7A97\u7684\u5FC3\u60C5\u624B\u8D26\uFF0C\u5199\u4E00\u53E5\u4ECA\u5929", children: "\u5199\u4E00\u53E5" }), _jsx("button", { type: "button", onClick: () => { onPick('comfort'); }, style: chip, title: "\u6253\u5F00\u9EC4\u5386\u6D6E\u7A97\u7684\u300C\u6B64\u523B\u9700\u8981\u4E00\u70B9\u5B89\u6170\u300D", children: "\u7F13\u4E00\u7F13" })] }));
}
