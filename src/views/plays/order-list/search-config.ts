/**
 * @file 订单列表查询配置
 * @description 生成订单页面的搜索表单、操作栏和数据表格配置，统一约束查询字段与展示列。
 */
import { type DataTableColumn, type SearchFormField, type ActionBarProps } from "@yujinjin/cms-components";
import dayjs from "dayjs";
import { DEVICE_SOURCE_ENUM, ORDER_STATUS_ENUM } from "./constants";
import demoAPI from "@api/demo";
import { HANDLE_CODES } from "@/services/constants";

/**
 * 生成订单列表页面的搜索表单、操作栏和数据表格配置。
 * @param params 页面回调和统计数据对象。
 * @param params.showDialogHandle 打开订单新增或查看弹窗的回调。
 * @param params.excelExportHandle 导出 Excel 的回调。
 * @param params.cancelOrderHandle 取消订单的回调。
 * @param params.orertReportData 订单统计数据对象，会在查询响应处理中被更新。
 * @returns 返回订单列表页面所需的组件配置对象。
 */
export default function ({ showDialogHandle, excelExportHandle, cancelOrderHandle, orertReportData }: any) {
    return {
        searchFormProps: {
            fields: [
                {
                    name: "orderNo",
                    type: "input",
                    label: "订单编号"
                },
                // {
                //     name: "orderStatus",
                //     type: "select",
                //     label: "订单状态",
                //     data: ORDER_STATUS_ENUM
                // },
                {
                    name: "deviceSources",
                    type: "checkSelect",
                    label: "下单设备",
                    data: DEVICE_SOURCE_ENUM.map(({ label, value }) => ({ label, value, disabled: value === "WXXCX" }))
                },
                {
                    name: "buyer",
                    type: "input",
                    label: "用户ID/名称"
                },
                {
                    name: "receiver",
                    type: "input",
                    label: "收货人姓名"
                },
                {
                    name: "receiverMobileNumber",
                    type: "input",
                    label: "收货人手机号"
                },
                {
                    name: "dateRange",
                    type: "datePicker",
                    label: "订单日期",
                    props: {
                        type: "daterange"
                    },
                    value: [dayjs().add(-6, "day").format("YYYY-MM-DD"), dayjs().format("YYYY-MM-DD")]
                }
            ] as SearchFormField[]
        },
        actionBarProps: {
            align: "right",
            buttons: [
                {
                    contents: "新增订单",
                    handleCode: HANDLE_CODES.CREATE,
                    click: showDialogHandle,
                    props: {
                        type: "primary"
                    }
                },
                {
                    contents: "批量取消订单",
                    handleCode: HANDLE_CODES.BATCHCANCEL,
                    click: cancelOrderHandle,
                    props: {
                        disabled: true
                    }
                },
                {
                    contents: "自定义列",
                    handleCode: HANDLE_CODES.QUERY,
                    click: showDialogHandle
                },
                {
                    contents: "导出Excel",
                    handleCode: HANDLE_CODES.EXPORT,
                    click: excelExportHandle
                }
            ]
        } as ActionBarProps,
        dataTableProps: {
            filters: {
                orderStatus: ""
            },
            query: demoAPI.queryPageOrderList,
            // 查询参数处理
            /**
             * 将搜索表单参数转换为订单列表接口参数。
             * @param parameters 原始查询参数，会被就地删除 dateRange 并转换设备来源。
             * @returns 返回处理后的查询参数对象。
             */
            queryParametersProcess(parameters: any) {
                if (parameters.dateRange && parameters.dateRange.length > 0) {
                    parameters.startDate = parameters.dateRange[0];
                    parameters.endDate = parameters.dateRange[1];
                }
                delete parameters.dateRange;
                if (parameters.deviceSources && parameters.deviceSources.length > 0) {
                    parameters.deviceSources = parameters.deviceSources.join(",");
                }
                return parameters;
            },
            /**
             * 将订单列表接口响应转换为表格分页数据并同步统计卡片数据。
             * @param queryResult 接口返回的订单分页和统计数据。
             * @returns 返回表格组件需要的 total 和 rows。
             */
            queryResponseProcess(queryResult: Record<string, any>) {
                orertReportData.allCount = queryResult.allCount || 0;
                orertReportData.pendingCount = queryResult.pendingCount || 0;
                orertReportData.paidCount = queryResult.paidCount || 0;
                orertReportData.deliveredCount = queryResult.deliveredCount || 0;
                orertReportData.completedCount = queryResult.completedCount || 0;
                orertReportData.cancelledCount = queryResult.cancelledCount || 0;
                orertReportData.refundedCount = queryResult.refundedCount || 0;
                return { total: queryResult.total, rows: queryResult.rows };
            },
            columns: [
                {
                    label: "选择",
                    type: "selection",
                    fixed: "left",
                    align: "center",
                    width: 50
                },
                {
                    label: "订单编号",
                    prop: "orderNo",
                    fixed: "left",
                    minWidth: 150,
                    slot: "dataTable_orderNo"
                },
                {
                    label: "订单状态",
                    prop: "orderStatus",
                    type: "enum",
                    fixed: "left",
                    slotHeader: "dataTable_orderStatusHeader",
                    width: 100,
                    data: ORDER_STATUS_ENUM
                },
                {
                    label: "下单设备",
                    prop: "deviceSource",
                    type: "enum",
                    width: 100,
                    data: DEVICE_SOURCE_ENUM
                },
                {
                    label: "订单金额",
                    prop: "orderAmount",
                    type: "number",
                    digit: 2,
                    width: 100
                },
                {
                    label: "实际支付金额",
                    prop: "payAmount",
                    type: "number",
                    digit: 2,
                    width: 120
                },
                {
                    label: "订单时间",
                    prop: "createTime",
                    type: "date",
                    formate: "YYYY-MM-DD HH:mm:ss",
                    width: 140
                },
                {
                    label: "支付时间",
                    prop: "payTime",
                    type: "date",
                    formate: "YYYY-MM-DD HH:mm:ss",
                    width: 140
                },
                {
                    label: "订单商品数量",
                    prop: "goodsNumber",
                    width: 120
                },
                {
                    label: "订单商品数量",
                    prop: "goodsNumber",
                    width: 120
                },
                {
                    label: "订单商品图片",
                    prop: "goodsImgs",
                    type: "image",
                    separator: ",",
                    minWidth: 150
                },
                {
                    label: "下单用户ID",
                    prop: "buyerId",
                    minWidth: 150
                },
                {
                    label: "下单用户名称",
                    prop: "buyerName",
                    minWidth: 100
                },
                {
                    label: "下单用户手机号",
                    prop: "buyerMobileNumber",
                    minWidth: 120
                },
                {
                    label: "收货人",
                    prop: "receiver",
                    minWidth: 100
                },
                {
                    label: "收货人电话",
                    prop: "receiverMobileNumber",
                    minWidth: 100
                },
                {
                    label: "订单备注",
                    isShow: false,
                    prop: "remark",
                    minWidth: 150,
                    showOverflowTooltip: true
                },
                {
                    type: "action",
                    width: 120,
                    buttons: [
                        {
                            contents: "查看",
                            handleCode: HANDLE_CODES.SEARCH,
                            click: showDialogHandle
                        },
                        {
                            contents: "取消订单",
                            handleCode: HANDLE_CODES.CANCEL,
                            /**
                             * 控制取消订单按钮是否展示。
                             * @param row 当前表格行订单数据。
                             * @returns 仅待付款订单返回 true。
                             */
                            display: function (row: any) {
                                return row.orderStatus === 10;
                            },
                            click: cancelOrderHandle
                        }
                    ]
                }
            ] as DataTableColumn<any>[]
        }
    };
}
