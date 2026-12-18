<!--
 * @file excel-export-dialog
 * @description Excel大数据导出弹窗
-->
<template>
    <el-dialog v-model="dialogVisible" title="订单Excel大数据导出" align-center append-to-body class="common-dialog" width="800px" @closed="dialogClosed">
        <!-- 导出任务开始后隐藏筛选项，避免用户在任务进行中继续修改条件。 -->
        <el-collapse v-show="!progressInfo.isShow" v-model="activeCollapseNames" style="border: 0px">
            <el-collapse-item name="1">
                <template #title>
                    <div class="header-content">
                        <div class="title-bar">筛选条件</div>
                        <el-checkbox v-model="isStorageSearchFormValue" @click.stop>记住当前筛选项的值</el-checkbox>
                    </div>
                </template>
                <search-form ref="searchFormRef" :fields="searchFields" :is-show-search-button="false" :is-show-collapse="false" @fields-change="initSearchFieldsValue" />
            </el-collapse-item>
            <el-collapse-item name="2">
                <template #title>
                    <div class="header-content">
                        <div class="title-bar">导入字段</div>
                        <el-input v-model.trim="keyword" style="width: 360px" clearable placeholder="搜索字段" :prefix-icon="Search" @click.stop @input="searchHandle" />
                    </div>
                </template>
                <div v-if="searchLoading" class="loading-text">数据匹配中...</div>
                <div v-else-if="noDataForSearch" class="empty-text">未匹配到数据</div>
                <div v-else class="checkbox-list-wrapper">
                    <el-row>
                        <el-col :span="24">
                            <el-checkbox v-model="checkAll" :indeterminate="isIndeterminate" label="全选" @change="checkChange(checkAll, true)" />
                        </el-col>
                        <el-col v-for="item in exportFields" v-show="item.isShow" :key="item.key" :span="8">
                            <el-checkbox v-model="item.selected" :disabled="item.disabled" @change="checkChange(item.selected, false)">
                                <span class="checkbox-label-text" :title="item.name">{{ item.name }}</span>
                            </el-checkbox>
                        </el-col>
                    </el-row>
                </div>
            </el-collapse-item>
        </el-collapse>
        <div v-if="progressInfo.isShow" class="virtually-progress-panel">
            <virtually-progress :finished="!progressInfo.isLoading" @after-finished="progressInfo.isShow = false">
                <div class="state-text">正在导出数据，请耐心等待...</div>
            </virtually-progress>
        </div>
        <template #footer>
            <el-button @click="dialogVisible = false">取消</el-button>
            <el-button :disabled="selectedFields.length <= minSelecedFields.length" type="primary" :loading="progressInfo.isLoading" @click="submitHandle">确定导出</el-button>
        </template>
    </el-dialog>
</template>
<script setup lang="ts">
import { type SearchFormField, type DataTableColumn, type SearchFormRef } from "@yujinjin/cms-components";
import { type PropType, ref, watch, computed, reactive, onUnmounted } from "vue";
import { Search } from "@element-plus/icons-vue";
import { ElMessage } from "element-plus";
import { debounce, getObjectProperty, dateFormat } from "@yujinjin/utils";
import commonApi from "@/api/common";
import virtuallyProgress from "@views/components/virtually-progress.vue";
import tempateFile from "/templates/订单数据导出模板.xlsx?url";

const props = defineProps({
    isShow: {
        type: Boolean
    },
    // 搜索字段列表
    searchFields: {
        type: Array as PropType<SearchFormField[]>,
        default: function () {
            return [];
        }
    },
    searchFormValue: {
        type: Object,
        default() {
            return {};
        }
    },
    tableColumns: {
        type: Array as PropType<DataTableColumn<any>[]>,
        default() {
            return [];
        }
    }
});

const emits = defineEmits(["update:isShow"]);

// 弹窗显示状态
const dialogVisible = ref(false);

const activeCollapseNames = ref(["1", "2"]);

// 控制弹窗再次打开时是否沿用上次填写的筛选条件。
const isStorageSearchFormValue = ref(false);

// 用于回填父页面筛选条件的表单实例。
const searchFormRef = ref<SearchFormRef>();

// 防抖搜索期间显示匹配状态，避免用户误认为字段列表为空。
const searchLoading = ref(false);

// 关键字过滤后没有可展示字段时显示空状态。
const noDataForSearch = ref(false);

// 当前导出字段过滤关键字。
const keyword = ref<string>("");

// 当前可见导出字段是否全部选中。
const checkAll = ref<boolean>(true);

// 可见字段部分选中时显示半选状态。
const isIndeterminate = ref(false);

// 根据表格列配置生成的可导出字段状态列表。
const exportFields = ref<Array<Record<string, any>>>([]);

// 控制虚拟进度展示和实际导出任务状态。
const progressInfo = reactive({
    isShow: false, // 是否显示处理进度
    isLoading: false // 是否正在导出数据
});

let exportTimerId: number | undefined;

/**
 * 清理延迟导出定时器，弹窗关闭、重新提交或组件卸载时调用。
 * @returns 无返回值；会取消未执行的导出任务并重置定时器 ID。
 */
const clearExportTimer = function () {
    if (exportTimerId) {
        clearTimeout(exportTimerId);
        exportTimerId = undefined;
    }
};

// 当前保留在导出文件中的字段。
const selectedFields = computed(() => exportFields.value.filter(item => item.selected));

// 固定列组成的最小字段集合，避免导出缺少必要信息。
const minSelecedFields = computed(() => exportFields.value.filter(item => item.disabled));

/**
 * 初始化导出弹窗筛选条件，弹窗打开或搜索字段变化时触发。
 * @returns 无返回值；在未记住筛选项时会把已搜索条件回填到搜索表单字段。
 */
const initSearchFieldsValue = function () {
    if (!isStorageSearchFormValue.value && searchFormRef.value) {
        /**
         * 回填搜索表单字段值。
         * @param formFields 当前导出弹窗中的搜索字段配置列表。
         * @returns 无返回值；会把父页面已搜索条件写入对应字段值。
         */
        searchFormRef.value!.changeFormFields(function (formFields: SearchFormField[]) {
            formFields.forEach(fieldItem => {
                if (fieldItem.props) {
                    fieldItem.value = getObjectProperty(props.searchFormValue, fieldItem.name, null);
                }
            });
        });
    }
};

/**
 * 初始化可导出的字段列表，根据表格列配置生成导出字段。
 * @returns 无返回值；会重建导出字段列表并默认选中可导出列。
 */
const initExportFields = function () {
    exportFields.value = [];
    props.tableColumns.forEach(column => {
        if (column.prop && (!column.type || !["index", "selection", "expand", "action"].includes(column.type))) {
            exportFields.value.push({
                name: column.label || "-",
                key: column.prop,
                disabled: !!column.fixed,
                isShow: true,
                selected: true
            });
        }
    });
};

/**
 * 关闭 Excel 导出弹窗，弹窗关闭动画结束后触发。
 * @returns 无返回值；会清理导出定时器、重置进度状态，并通过 update:isShow 同步父组件的 v-model 状态。
 */
const dialogClosed = function () {
    clearExportTimer();
    progressInfo.isShow = false;
    progressInfo.isLoading = false;
    emits("update:isShow", false);
};

/**
 * 处理导出字段复选框变化，支持全选和单字段勾选场景。
 * @param selected 当前复选框选中状态。
 * @param isCheckAll 是否由全选复选框触发。
 * @returns 无返回值；会同步导出字段选中状态、全选状态和半选状态。
 */
const checkChange = function (selected: boolean, isCheckAll: boolean) {
    if (isCheckAll) {
        exportFields.value.forEach(item => {
            if (item.isShow && !item.disabled) {
                item.selected = selected;
            }
        });
        isIndeterminate.value = !selected && exportFields.value.some(item => item.selected);
    } else {
        // 当前未分组，其childList中的数据选择有变化
        const selectedNumber = exportFields.value.filter(item => item.selected && item.isShow).length;
        const totalNumber = exportFields.value.filter(item => item.isShow).length;
        checkAll.value = totalNumber > 0 && selectedNumber === totalNumber;
        isIndeterminate.value = selectedNumber > 0 && selectedNumber < totalNumber;
    }
};

/**
 * 防抖执行导出字段搜索，根据关键字过滤字段显示状态。
 * @returns 无返回值；会更新字段显示状态、全选/半选状态、搜索加载状态和空结果状态。
 */
const searchDebounce = debounce(function () {
    exportFields.value.forEach(item => {
        item.isShow = (item.name as string).includes(keyword.value);
    });
    checkChange(checkAll.value, false);
    searchLoading.value = false;
    noDataForSearch.value = exportFields.value.every(item => !item.isShow);
}, 200);

/**
 * 搜索输入框内容变化时触发导出字段搜索。
 * @returns 无返回值；会开启搜索加载状态并调用防抖搜索逻辑。
 */
const searchHandle = function () {
    searchLoading.value = true;
    searchDebounce();
};

/**
 * 提交 Excel 导出任务，点击“确定导出”按钮时触发。
 * @returns 无返回值；加载中会直接跳过，否则会展示虚拟进度、延迟执行下载，失败时提示错误并最终关闭加载状态。
 */
const submitHandle = function () {
    if (progressInfo.isLoading) {
        return;
    }
    progressInfo.isShow = true;
    progressInfo.isLoading = true;
    clearExportTimer();
    exportTimerId = window.setTimeout(
        async () => {
            exportTimerId = undefined;
            try {
                await commonApi.download({
                    type: "a",
                    url: tempateFile,
                    fileName: "订单数据导出(" + dateFormat(Date.now()) + ").xlsx"
                });
            } catch {
                ElMessage.error("导出失败，请稍后再试");
            } finally {
                progressInfo.isLoading = false;
            }
        },
        parseInt((Math.random() * 1000 * 10).toFixed(0), 10)
    );
};

/**
 * 监听表格列配置变化并刷新导出字段列表。
 * @returns 无返回值；会在列配置变化时重新初始化导出字段。
 */
watch(
    () => props.tableColumns,
    () => initExportFields(),
    {
        immediate: true
    }
);

/**
 * 监听弹窗显示状态，打开时初始化弹窗内容。
 * @returns 无返回值；会同步内部弹窗显示状态并初始化筛选条件。
 */
watch(
    () => props.isShow,
    value => {
        dialogVisible.value = value;
        if (value) {
            initSearchFieldsValue();
        }
    }
);

/**
 * 组件卸载时清理未执行的导出定时器。
 * @returns 无返回值；会取消仍在等待中的导出任务。
 */
onUnmounted(() => {
    clearExportTimer();
});
</script>
<style lang="scss" scoped>
.header-content {
    display: flex;
    align-items: center;
    height: 100%;

    .title-bar {
        line-height: 24px;
        padding: 0px 12px;
        // height: 100%;
        // padding: 8px 0px 16px 12px;
        position: relative;
        font-weight: 500;
        color: rgba(0, 0, 0, 0.85);
        font-size: 16px;

        &::before {
            content: "";
            position: absolute;
            left: 0px;
            top: 4px;
            width: 4px;
            height: 16px;
            background-color: #00b85c;
            border-radius: 2px;
        }
    }
}

:deep(.cms-search-panel) {
    border-bottom: 0px;
}

.loading-text,
.empty-text {
    padding: 20px;
    text-align: center;
    color: rgba(0, 0, 0, 0.45);
}

.checkbox-list-wrapper {
    padding: 0px 12px;
    .el-checkbox__label {
        display: inline-flex;
    }

    .checkbox-label-text {
        display: inline-block;
        white-space: nowrap;
        word-wrap: normal;
        width: 215px;
        overflow: hidden;
        text-overflow: ellipsis;
        line-height: 30px;
    }
}

.virtually-progress-panel {
    height: 350px;
    padding: 12px;
    display: flex;
    align-items: center;
}
</style>
