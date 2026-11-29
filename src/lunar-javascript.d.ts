/**
 * lunar-javascript 的最小类型声明。
 *
 * 该包是纯 CJS、无类型定义（module.exports = { Solar, Lunar, LunarUtil, ... }）。
 * 本插件只通过 default 导入取到对象再解构，且所有出口都在 lunar-core.ts 收敛成
 * 强类型，所以这里整体声明为 any 即可——不假装精确、也不扩大使用面。
 */
declare module 'lunar-javascript' {
  const lunar: any
  export default lunar
}
