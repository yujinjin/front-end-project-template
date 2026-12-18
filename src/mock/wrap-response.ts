/**
 * @file Mock 响应包装器
 * @description 将 Mock 数据转换为项目统一响应结构，支持构造成功、失败和无业务数据场景。
 */
import Mock from "mockjs";

/**
 * 将 Mock 数据模板包装为项目统一的接口响应结构。
 * @param template data 字段的数据模板；传入 null 时表示接口无业务数据。
 * @param randomFlag 是否随机返回成功或失败，默认始终成功。
 * @param dataSize data 数据需要生成的数组长度；未传时按单个模板返回。
 * @param codes 失败时可返回的异常 code 集合或单个 code。
 * @returns 返回经过 Mock.mock 解析后的统一响应对象。
 */
export default function (template: string | Record<string, any> | null, randomFlag = false, dataSize?: number, codes?: string[] | string) {
    const wrapTemplate: Record<string, any> = {
        success: randomFlag ? Mock.Random.boolean(1, 9, false) : true,
        /**
         * 根据 success 状态生成模拟错误信息。
         * @returns 成功时返回 null；失败时返回包含 code 和 message 的错误对象。
         */
        error: function () {
            if (this.success) {
                return null;
            }
            return {
                code: Array.isArray(codes) ? (codes.length > 0 ? codes[Mock.Random.integer(0, codes.length - 1)] : "") : codes || "",
                message: Mock.Random.ctitle(5, 20)
            };
        }
    };
    if (dataSize) {
        wrapTemplate["data|" + dataSize] = template;
    } else {
        wrapTemplate.data = template;
    }
    return Mock.mock(wrapTemplate);
}
