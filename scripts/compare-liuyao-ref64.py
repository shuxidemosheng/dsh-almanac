#!/usr/bin/env python3
"""
六爻装卦对拍：bopo/najia（MIT，https://github.com/bopo/najia，master 9cf1191）→ ref64 基准。

底本是什么
----------
bopo/najia 是一个独立的 Python 纳甲六爻排盘项目（MIT，47★）。它把「宫位 / 宫位序号 /
世应 / 纳甲 / 六亲」按自己的实现算出来；本仓库 src/najia.ts 是另一套独立实现。
两套实现逐卦比对一致，才能说明装卦表不是自证。

为什么不直接 pip install
-----------------------
najia/__init__.py 会 import Najia → 依赖 arrow / lunar_python 等第三方包；但本脚本只用到
najia/const.py（GANS/GUAS/GUA5/NAJIA/YAOS/ZHIS/ZHI5/XING5）与 najia/utils.py
（set_shi_yao / palace / get_najia / get_qin6），这两个文件只依赖标准库。所以脚本用
importlib 直接加载它们、绕过 __init__.py，无需安装任何依赖。

用法（Git Bash，仓库根目录）
---------------------------
    # 1) 取底本源码（浅克隆或下载 tarball 解压均可）
    git clone --depth 1 https://github.com/bopo/najia "$TEMP/bopo-najia"
    # 2) 重新生成基准并与仓库夹具比对（0 差异才算通过）
    python scripts/compare-liuyao-ref64.py --najia-src "$TEMP/bopo-najia" --check
    # 3) 需要刷新夹具时
    python scripts/compare-liuyao-ref64.py --najia-src "$TEMP/bopo-najia" --write

mark 约定
---------
64 个 mark 为 6 位二进制串，第 0 位 = 初爻（1 = 阳，0 = 阴），与 src/najia.ts 一致；
bopo/najia 的 symbol[:3] 是内卦、symbol[3:] 是外卦，方向相同。

输出结构（tests/fixtures/liuyao-ref64.json，与 liuyao-64.json 同构）
------------------------------------------------------------------
    { "<mark>": { "p": 宫名, "n": 宫位序号 0-7, "s": 世爻 1-6, "y": 应爻 1-6,
                  "g": [六爻纳甲干支], "q": [六爻六亲] } }
n 的映射：本宫 0、一世..五世 1..5、游魂 6、归魂 7（bopo/najia 的 set_shi_yao 对游魂/归魂
第三项都返回 6，这里按世爻 4/3 区分）。
"""
from __future__ import annotations

import argparse
import importlib.util
import json
import sys
import types
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
FIXTURE = REPO / 'tests' / 'fixtures' / 'liuyao-ref64.json'


def load_najia(najia_src: Path):
    """加载 bopo/najia 的 const.py 与 utils.py（绕过 __init__.py 的第三方依赖）。"""
    pkg_dir = najia_src / 'najia'
    if not (pkg_dir / 'utils.py').is_file():
        # 允许直接传 najia 包目录
        if (najia_src / 'utils.py').is_file():
            pkg_dir = najia_src
        else:
            raise SystemExit(f'not a bopo/najia checkout: {najia_src}')
    pkg = types.ModuleType('najia')
    pkg.__path__ = [str(pkg_dir)]
    sys.modules['najia'] = pkg

    def load(name: str, path: Path):
        spec = importlib.util.spec_from_file_location(name, str(path))
        mod = importlib.util.module_from_spec(spec)
        sys.modules[name] = mod
        spec.loader.exec_module(mod)
        return mod

    const = load('najia.const', pkg_dir / 'const.py')
    utils = load('najia.utils', pkg_dir / 'utils.py')
    return const, utils


def build_ref64(const, utils) -> dict:
    """对 64 个卦码（第 0 位 = 初爻）生成 宫/序号/世应/纳甲/六亲。"""
    out = {}
    for i in range(64):
        mark = format(i, '06b')
        shi, ying, idx = utils.set_shi_yao(mark)
        gong = utils.palace(mark, shi)
        if idx == 6 and shi == 6:
            n = 0          # 本宫（世在上爻）
        elif idx == 6 and shi == 4:
            n = 6          # 游魂
        elif idx == 6 and shi == 3:
            n = 7          # 归魂
        else:
            n = shi        # 一世..五世
        najia = utils.get_najia(mark)
        gong_wu_xing = const.XING5[int(const.GUA5[gong])]
        qin = [utils.get_qin6(gong_wu_xing, const.ZHI5[const.ZHIS.index(gz[1])]) for gz in najia]
        out[mark] = {
            'p': const.GUAS[gong],
            'n': n,
            's': shi,
            'y': ying,
            'g': najia,
            'q': qin,
        }
    return out


def main() -> int:
    parser = argparse.ArgumentParser(description='六爻装卦对拍：bopo/najia → ref64')
    parser.add_argument('--najia-src', required=True, help='bopo/najia 仓库目录（含 najia/utils.py）')
    parser.add_argument('--write', action='store_true', help='把生成的基准写入 tests/fixtures/liuyao-ref64.json')
    parser.add_argument('--check', action='store_true', help='与现有夹具逐卦比对（默认）')
    args = parser.parse_args()

    const, utils = load_najia(Path(args.najia_src))
    ref = build_ref64(const, utils)

    if args.write:
        FIXTURE.write_text(json.dumps(ref, ensure_ascii=False, sort_keys=True, separators=(',', ':')), encoding='utf-8')
        print(f'written {FIXTURE} ({len(ref)} gua)')

    if args.check or not args.write:
        current = json.loads(FIXTURE.read_text(encoding='utf-8'))
        diffs = [mark for mark in ref if ref[mark] != current.get(mark)]
        print(f'compare {len(ref)} vs {len(current)}: diffs={len(diffs)}')
        for mark in diffs[:5]:
            print('  DIFF', mark, 'ref=', ref[mark], 'fixture=', current.get(mark))
        return 1 if diffs or len(ref) != len(current) else 0
    return 0


if __name__ == '__main__':
    sys.exit(main())
