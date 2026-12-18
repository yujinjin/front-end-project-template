/**
 * @file 通用字符串工具
 * @description 提供可复用的正则字面量转义能力，避免用户输入直接拼接正则表达式。
 */

/**
 * 转义字符串中的正则特殊字符，便于安全拼接为字面量正则片段。
 * @param string 待转义字符串，默认空字符串。
 * @returns 返回转义后的字符串；连字符会额外转义为 \\x2d 避免字符组歧义。
 */
export function escapeStringRegexp(string = "") {
    // 转义所有正则元字符，避免用户输入改变匹配规则；连字符使用十六进制形式兼容字符组场景。
    return string.replace(/[|\\{}()[\]^$+*?.]/g, "\\$&").replace(/-/g, "\\x2d");
}
