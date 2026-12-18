/**
 * @file 通用字符串工具
 * @description 提供可复用的正则字面量转义能力，避免用户输入直接拼接正则表达式。
 */
import { type ComponentObjectPropsOptions } from "vue";

export * from "./validation";
export * from "./extend";
export * from "./format";
export * from "./generate";
export * from "./url";
export * from "./others";

/**
 * 转义字符串中的正则特殊字符，便于安全拼接为字面量正则片段。
 * @param string 待转义字符串，默认空字符串。
 * @returns 返回转义后的字符串；连字符会额外转义为 \\x2d 避免字符组歧义。
 */
export function escapeStringRegexp(string = "") {
    // 转义所有正则元字符，避免用户输入改变匹配规则；连字符使用十六进制形式兼容字符组场景。
    return string.replace(/[|\\{}()[\]^$+*?.]/g, "\\$&").replace(/-/g, "\\x2d");
}

/**
 * 构建并冻结组件属性对象。
 * @param props (T): 组件的属性对象，类型为 ComponentObjectPropsOptions 的子类型
 * @returns  Readonly<T>: 返回一个冻结的、只读的属性对象
 * @example const myProps = buildProps({ name: 'John', age: 30 });
 * myProps.name = 'Jane'; // 尝试修改属性将导致错误
 */
export function buildProps<T extends ComponentObjectPropsOptions>(props: T) {
    return Object.freeze({ ...props }) as Readonly<T>;
}

/**
 * 检查给定的值是否为字符串类型
 * @param value(any): 需要检查的值
 * @returns boolean: 如果值是字符串类型则返回true，否则返回false
 */
export function isString(value: any): value is string {
    return typeof value === "string";
}
