<!--
 * @file index
 * @description 订单查询页面
-->
<template>
    <search-page v-bind="searchConfigData" ref="searchPageRef" @select-rows-change="selectRowsChangeHandle">
        <template #dataTable_orderNo="{ row }">
            <table-column-copy :value="row.orderNo" />
        </template>
        <template #actionBar_default>
            <el-radio-group v-model="searchConfigData.dataTableProps.filters.orderStatus" @change="refreshHandle">
                <el-radio-button value="">全部订单({{ orertReportData.allCount }})</el-radio-button>
                <el-radio-button :value="10">待付款({{ orertReportData.pendingCount }})</el-radio-button>
                <el-radio-button :value="20">待发货({{ orertReportData.paidCount }})</el-radio-button>
                <el-radio-button :value="30">已发货({{ orertReportData.deliveredCount }})</el-radio-button>
                <el-radio-button :value="40">已签收({{ orertReportData.completedCount }})</el-radio-button>
                <el-radio-button :value="-1">已取消({{ orertReportData.cancelledCount }})</el-radio-button>
                <el-radio-button :value="-5">已退款({{ orertReportData.refundedCount }})</el-radio-button>
            </el-radio-group>
        </template>
        <template #dataTable_orderStatusHeader>
            <div class="order-status-header">
                订单状态
                <el-popover width="450" trigger="hover" popper-style="padding: 0px">
                    <div class="tips-popover">
                        <div class="title-text">订单状态说明</div>
                        <div class="subtitle-text">1.订单取消</div>
                        <div class="contents-text">订单因为某些原因被取消，比如用户取消订单或者商家无法完成订单。</div>
                        <div class="subtitle-text">2.售后中</div>
                        <div class="contents-text">用户在付款后发货前申请退款，或商家发货后用户申请退款、换货，都会产生这种订单状态。</div>
                        <div class="subtitle-text">3.退款中</div>
                        <div class="contents-text">当买家在待发货的时候，选择了订单中某个商品进行退款，此时订单进入状态“退款中”。</div>
                        <div class="subtitle-text">4.已退款</div>
                        <div class="contents-text">买家已经申请了售后服务退款，并且卖家已经同意退款，款项已经成功退回到买家的账户中。</div>
                        <div class="subtitle-text">5.待付款</div>
                        <div class="contents-text">用户刚提交订单，尚未付款，等待用户支付。由于待付款状态会锁定存，所以一般会设置超时自动取消功能。</div>
                        <div class="subtitle-text">6.待发货</div>
                        <div class="contents-text">用户付款之后，等待仓库出仓发货。</div>
                        <div class="subtitle-text">7.已发货</div>
                        <div class="contents-text">仓库已经将商品发出，用户可以通过物流信息了解商品的运输情况。</div>
                        <div class="subtitle-text">8.已签收</div>
                        <div class="contents-text">商品已经被用户签收，订单完成。</div>
                        <div class="subtitle-text">9.交易关闭</div>
                        <div class="contents-text">当售后完成后的订单状态。“已取消”的订单状态可以合并到“交易关闭”中。</div>
                    </div>
                    <template #reference>
                        <el-icon>
                            <QuestionFilled />
                        </el-icon>
                    </template>
                </el-popover>
            </div>
        </template>
        <customer-column-dialog
            :is-show="isShowCustomerColumnDialog"
            :table-columns="searchConfigData.dataTableProps.columns"
            local-storage-key="orderListCustomerColumns"
            local-storage-key-version="2.0"
            @close="isShowCustomerColumnDialog = false"
            @save="saveColumnShowStatusHandle"
        />
        <view-order-details-dialog v-if="isShowViewOrderDetailsDialog" :row="selectedRow" @close="isShowViewOrderDetailsDialog = false" />
        <excel-export-dialog
            v-model:is-show="isShowExcelExportDialog"
            :search-fields="searchConfigData.searchFormProps.fields"
            :table-columns="searchConfigData.dataTableProps.columns"
            :search-form-value="searchFormValue"
        />
        <add-or-update-form-dialog v-if="isShowAddOrUpdateFormDialog" v-model:is-show="isShowAddOrUpdateFormDialog" @refresh="refreshHandle" />
    </search-page>
</template>
<script setup lang="ts">
import { type SearchPageRef, type ActionButton } from "@yujinjin/cms-components";
import { ref, reactive, nextTick } from "vue";
import { ElMessageBox, ElMessage } from "element-plus";
import { QuestionFilled } from "@element-plus/icons-vue";
import searchConfig from "./search-config";
import tableColumnCopy from "./components/table-column-copy.vue";
import viewOrderDetailsDialog from "./components/view-order-details-dialog.vue";
import excelExportDialog from "./components/excel-export-dialog.vue";
import addOrUpdateFormDialog from "./components/add-or-update-form-dialog.vue";
import customerColumnDialog from "@views/components/customer-column-dialog.vue";
import demoAPI from "@api/demo";
import { HANDLE_CODES } from "@/services/constants";

// SearchPage 实例用于触发查询、读取筛选值和更新列状态。
const searchPageRef = ref<SearchPageRef>();

// 自定义列弹窗的显示状态。
const isShowCustomerColumnDialog = ref(false);

// 订单详情弹窗的显示状态。
const isShowViewOrderDetailsDialog = ref(false);

// Excel 导出弹窗的 v-model 状态。
const isShowExcelExportDialog = ref(false);

// 新增订单弹窗的 v-model 状态。
const isShowAddOrUpdateFormDialog = ref(false);

// 当前操作对应的订单行，用于打开详情弹窗。
const selectedRow = ref();

// 打开导出弹窗时暂存当前筛选条件，供导出表单回填。
const searchFormValue = ref({});

// 顶部状态筛选按钮展示的订单数量汇总。
const orertReportData = reactive({
    allCount: 0,
    pendingCount: 0,
    paidCount: 0,
    deliveredCount: 0,
    completedCount: 0,
    cancelledCount: 0,
    refundedCount: 0
});

/**
 * 刷新订单列表数据，订单状态筛选变化或子弹窗保存成功后触发。
 * @returns 无返回值；会调用 search-page 查询方法重新加载列表数据。
 */
const refreshHandle = async function () {
    // 复用 search-page 的查询入口，确保状态筛选变化和弹窗保存后的列表刷新使用同一套分页逻辑。
    await searchPageRef.value!.query();
};

/**
 * 处理表格勾选行变化，表格选择项变化时触发。
 * @param rows 当前选中的订单行数据。
 * @returns 无返回值；会根据选中数量和订单状态更新批量取消按钮禁用状态。
 */
const selectRowsChangeHandle = function (rows: any[]) {
    /**
     * 根据当前选中订单更新操作按钮状态。
     * @param actionButtons 搜索页当前操作按钮列表。
     * @returns 无返回值；会禁用或启用批量取消按钮。
     */
    // 通过 search-page 更新操作栏，而不是在页面内复制按钮配置，避免按钮状态与表格选择状态脱节。
    searchPageRef.value?.changeButtons((actionButtons: ActionButton[]) => {
        const button = actionButtons.find(button => button.handleCode === HANDLE_CODES.BATCHCANCEL);
        if (!button) {
            return;
        }
        // 批量取消要求至少选中一条记录，且所有选中订单都必须处于待取消状态。
        button.disabled = rows.length === 0 || rows.some(row => row.orderStatus !== 10);
    });
};

/**
 * 根据操作码打开对应订单弹窗，点击搜索页操作按钮时触发。
 * @param row 当前操作关联的订单行数据。
 * @param options 操作按钮参数对象。
 * @param options.handleCode 操作码，用于区分新增、自定义列和查看详情。
 * @returns 无返回值；会设置当前选中行并切换对应弹窗显示状态。
 */
const showDialogHandle = function (row: any, { handleCode }: { handleCode: string }) {
    if (HANDLE_CODES.CREATE === handleCode) {
        // 展示新增订单弹窗
        isShowAddOrUpdateFormDialog.value = true;
    } else if (HANDLE_CODES.QUERY === handleCode) {
        // 展示自定义列弹窗
        selectedRow.value = null;
        isShowCustomerColumnDialog.value = true;
    } else if (HANDLE_CODES.SEARCH === handleCode) {
        // 查看订单详情
        selectedRow.value = row;
        isShowViewOrderDetailsDialog.value = true;
    }
};

/**
 * 取消订单操作，点击单条取消或批量取消按钮时触发。
 * @param rows 单条订单行或批量订单行列表。
 * @param options 操作按钮参数对象。
 * @param options.handleCode 操作码，用于判断单条取消还是批量取消。
 * @returns 无返回值；会弹出确认框，确认后调用接口更新订单状态，成功后提示并刷新列表；取消确认或接口失败时由调用链抛出。
 */
const cancelOrderHandle = async function (rows: any, { handleCode }: { handleCode: string }) {
    let tips = "确定要取消当前选中的订单信息吗?";
    if (handleCode === HANDLE_CODES.CANCEL) {
        rows = [rows];
    } else {
        tips = "确定要取消当前选中的" + rows.length + "个订单信息吗?";
    }
    await ElMessageBox.confirm(tips, "信息确认", {
        customClass: "custom-confirm",
        confirmButtonText: "确认",
        cancelButtonText: "取消",
        type: "warning"
    });
    // 只有确认框通过后才提交批量状态变更，避免取消确认时误调用接口。
    await demoAPI.batchUpdateOrderStatus({ orderNoList: rows.map((row: any) => row.orderNo), status: -1 });
    ElMessage({
        customClass: "custom-message",
        message: "操作成功",
        type: "success"
    });
    // 状态更新成功后重新查询列表，使订单状态和顶部汇总立即与服务端一致。
    refreshHandle();
};

/**
 * 打开 Excel 导出弹窗，点击导出操作按钮时触发。
 * @returns 无返回值；会保存当前已搜索条件并显示导出弹窗。
 */
const excelExportHandle = function () {
    // 在打开弹窗前保存当前筛选值，导出表单据此回填而不影响主列表查询状态。
    searchFormValue.value = searchPageRef.value!.getSearchedValue();
    isShowExcelExportDialog.value = true;
};

/**
 * 保存自定义列展示状态，自定义列弹窗点击应用后触发。
 * @param columnKeys 当前需要展示的数据列 key 列表。
 * @returns 无返回值；会等待 search-page 实例就绪后更新表格列显示状态。
 */
const saveColumnShowStatusHandle = async function (columnKeys: string[]) {
    if (!searchPageRef.value) {
        // 弹窗可能先于 search-page 完成挂载，等待下一轮渲染后再更新表格列。
        await nextTick();
    }
    // 将列配置交回 search-page，由表格组件统一处理列显示状态。
    searchPageRef.value?.updateTableColumnsShowStatus(columnKeys);
};

// 搜索页配置数据
const searchConfigData = reactive(searchConfig({ showDialogHandle, excelExportHandle, cancelOrderHandle, orertReportData }));
</script>
<style lang="scss" scoped>
.order-status-header {
    display: flex;
    align-items: center;

    .el-icon {
        color: #999;
        font-size: 16px;
        margin-left: 4px;
    }
}
.tips-popover {
    padding: 12px 24px;
    max-height: 300px;
    overflow-y: auto;

    .title-text {
        text-align: center;
        padding-bottom: 5px;
        line-height: 30px;
        font-size: 18px;
        color: #000;
    }

    .subtitle-text {
        padding: 5px 0px;
        line-height: 25px;
        font-size: 15px;
        color: #000;
    }

    .contents-text {
        line-height: 20px;
        font-size: 13px;
    }
}
</style>
