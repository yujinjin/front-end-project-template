/**
 * @file Demo 页面请求接口
 * @description 封装示例页面使用的分页、详情和下载请求，并复用统一请求层处理错误与 Loading。
 */
import request, { type RequestConfig } from "./request";

export default {
    /**
     * 查询常用页面 demo 分页列表数据。
     * @param inputData 分页、筛选等查询参数。
     * @param ajaxOptions 额外请求配置，会覆盖默认请求项。
     * @returns 返回分页列表请求 Promise。
     */
    queryPageListForCommon(inputData: Record<string, any>, ajaxOptions?: RequestConfig) {
        return request(
            Object.assign(
                {
                    // /api/show/plan/list(模拟资源位的计划列表)
                    url: "/demo/queryPageList",
                    data: inputData
                },
                ajaxOptions || {}
            )
        );
    },

    /**
     * 获取 demo 页面使用的基础配置数据。
     * @param ajaxOptions 额外请求配置，会覆盖默认请求项。
     * @returns 返回配置数据请求 Promise。
     */
    queryConfigData(ajaxOptions?: RequestConfig) {
        return request(
            Object.assign(
                {
                    // /api/show/rule/configCache.do(模拟资源位的配置数据)
                    url: "/demo/config.do"
                },
                ajaxOptions || {}
            )
        );
    },

    /**
     * 分页查询 demo 订单列表。
     * @param inputData 查询条件、分页参数和表格筛选参数。
     * @param ajaxOptions 额外请求配置，会覆盖默认 GET 请求项。
     * @returns 返回订单分页列表请求 Promise。
     */
    queryPageOrderList(inputData: Record<string, any>, ajaxOptions?: RequestConfig) {
        return request(
            Object.assign(
                {
                    url: "/demo/queryPageOrderList",
                    method: "GET",
                    params: inputData
                },
                ajaxOptions || {}
            )
        );
    },

    /**
     * 新增 demo 订单信息。
     * @param inputData 新增订单表单数据。
     * @param ajaxOptions 额外请求配置，会覆盖默认请求项。
     * @returns 返回新增订单请求 Promise。
     */
    addOrder(inputData: Record<string, any>, ajaxOptions?: RequestConfig) {
        return request(
            Object.assign(
                {
                    url: "/demo/addOrder",
                    data: inputData
                },
                ajaxOptions || {}
            )
        );
    },

    /**
     * 按订单号查询 demo 订单详情。
     * @param orderNo 订单编号。
     * @param ajaxOptions 额外请求配置，会覆盖默认 GET 请求项。
     * @returns 返回订单详情请求 Promise。
     */
    queryOrderDetails(orderNo: string, ajaxOptions?: RequestConfig) {
        return request(
            Object.assign(
                {
                    url: "/demo/queryOrderDetails",
                    method: "GET",
                    params: { orderNo }
                },
                ajaxOptions || {}
            )
        );
    },

    /**
     * 批量修改 demo 订单状态。
     * @param inputData 订单编号集合、目标状态等批量操作参数。
     * @param ajaxOptions 额外请求配置，会覆盖默认请求项。
     * @returns 返回批量状态更新请求 Promise。
     */
    batchUpdateOrderStatus(inputData: Record<string, any>, ajaxOptions?: RequestConfig) {
        return request(
            Object.assign(
                {
                    url: "/demo/batchUpdateOrderStatus",
                    data: inputData
                },
                ajaxOptions || {}
            )
        );
    }
};
