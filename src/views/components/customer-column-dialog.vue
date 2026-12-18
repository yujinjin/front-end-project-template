<!--
 * @file customer-column-dialog
 * @description 自定义数据列弹窗
-->
<template>
    <el-dialog :model-value="isShow" title="自定义列" width="750px" align-center append-to-body destroy-on-close :close-on-click-modal="false" class="custom-column-dialog" @closed="close">
        <div class="search-panel">
            <el-input v-model.trim="keyword" style="width: 360px" clearable placeholder="搜索列名" :prefix-icon="Search" @input="searchHandle" />
        </div>
        <div class="column-list-panel">
            <div class="left-contents">
                <div v-if="searchLoading" class="loading-text">数据匹配中...</div>
                <div v-else-if="noDataForSearch" class="empty-text">未匹配到数据</div>
                <div v-else-if="groupColumnKeys && customGroupColumns?.length" class="checkbox-list-wrapper">
                    <el-collapse v-model="activeNames">
                        <el-collapse-item v-for="(item, index) in customGroupColumns" v-show="item.isShow" :key="item.key" :name="item.key">
                            <template #title>
                                <el-checkbox v-model="item.selected" :indeterminate="item.indeterminate" :label="item.key" @click.stop @change="checkChange(item.selected, true, index)">
                                    {{ item.name }}
                                </el-checkbox>
                            </template>
                            <el-row>
                                <el-col v-for="childItem in item.childList" v-show="childItem.isShow" :key="childItem.key" :span="12">
                                    <el-checkbox v-model="childItem.selected" :label="childItem.key" :disabled="childItem.disabled" @change="checkChange(item.selected, false, index)">
                                        <span class="checkbox-label-text" :title="childItem.name">{{ childItem.name }}</span>
                                    </el-checkbox>
                                </el-col>
                            </el-row>
                        </el-collapse-item>
                    </el-collapse>
                </div>
                <div v-else-if="customColumns?.length" class="checkbox-list-wrapper">
                    <el-row>
                        <el-col :span="24">
                            <el-checkbox v-model="checkAll" :indeterminate="isIndeterminate" label="全选" @change="checkChange(checkAll, true)" />
                        </el-col>
                        <el-col v-for="item in customColumns" v-show="item.isShow" :key="item.key" :span="12">
                            <el-checkbox v-model="item.selected" :disabled="item.disabled" @change="checkChange(item.selected, false)">
                                <span class="checkbox-label-text" :title="item.name">{{ item.name }}</span>
                            </el-checkbox>
                        </el-col>
                    </el-row>
                </div>
            </div>
            <div class="right-contents">
                <div class="header-row">
                    <div class="label-text">已选指标({{ selectedColumns.length }})</div>
                    <div class="label-text active" @click="restoreColumns">恢复初始</div>
                </div>
                <div class="inner-row">
                    <div v-for="(item, index) in flapCustomColumns" v-show="item.selected" :key="item.key" class="row-info">
                        <div class="name-text" :title="item.name">
                            {{ item.name }}
                        </div>
                        <el-icon v-if="!item.disabled" @click="deleteSelected(index)">
                            <Delete />
                        </el-icon>
                    </div>
                </div>
            </div>
        </div>
        <div class="error-tips">
            <template v-if="selectedColumns.length < minSelecedNumber!">至少选中{{ minSelecedNumber }}列数据</template>
        </div>
        <template #footer>
            <el-button @click="close">取消</el-button>
            <el-button :disabled="selectedColumns.length < minSelecedNumber!" type="primary" @click="save">应用</el-button>
        </template>
    </el-dialog>
</template>
<script lang="ts" setup>
import { type PropType, computed, ref } from "vue";
import { type DataTableColumn } from "@yujinjin/cms-components";
import { Search, Delete } from "@element-plus/icons-vue";
import { debounce } from "@yujinjin/utils";
import { getValue, setValue } from "@/services/local-storage";

/** 分组配置，由父组件定义列的展示层级和顺序。 */
interface GroupColumnData {
    /** 分组唯一标识，用于折叠面板和列匹配。 */
    key: string;

    /** 分组展示名称。 */
    name: string;

    /** 分组包含的表格列 prop 列表。 */
    childList: Array<string>;
}

/** 未分组模式下的列选择状态。 */
interface CustomerColumnData {
    /** 表格列 prop。 */
    key: string;

    /** 列展示名称。 */
    name: string;

    /** 搜索结果中是否展示该列。 */
    isShow: boolean;

    /** 固定列不能取消选择。 */
    disabled: boolean;

    /** 当前是否保留该列。 */
    selected: boolean;
}

/** 分组模式下的列选择状态，父级状态由子列勾选结果推导。 */
interface CustomerGroupColumnData {
    /** 分组唯一标识。 */
    key: string;

    /** 分组展示名称。 */
    name: string;

    /** 搜索结果中是否展示该分组。 */
    isShow: boolean;

    /** 子列是否全部选中。 */
    selected: boolean;

    /** 子列部分选中时显示半选状态。 */
    indeterminate: boolean;

    /** 分组下的可配置列。 */
    childList: Array<CustomerColumnData>;
}

const props = defineProps({
    // 父组件通过该值控制弹窗显示，组件仅通过 close/save 反馈结果。
    isShow: {
        type: Boolean
    },
    // 为空时沿用表格列 fixed 配置，传入空数组可显式取消额外固定列。
    fixedColumnKeys: {
        type: Array as PropType<string[]>,
        default: () => []
    },
    // 为空时不持久化列选择，避免不同页面共享无意中的配置。
    localStorageKey: {
        type: String,
        default: ""
    },
    // 版本变化时丢弃旧缓存，避免列配置结构变化导致错误回填。
    localStorageKeyVersion: {
        type: String,
        default: ""
    },
    // 分组模式下定义列的归属关系，未传入时按平铺列处理。
    groupColumnKeys: {
        type: Array as PropType<GroupColumnData[]>,
        default: () => null
    },
    // 用于生成可选列，index、selection 等非数据列会被过滤。
    tableColumns: {
        type: Array as PropType<DataTableColumn<any>[]>,
        required: true
    },
    // 防止用户取消所有关键列，默认至少保留一列。
    minSelecedNumber: {
        type: Number,
        default: 1
    }
});

const emits = defineEmits(["close", "save"]);

// 自定义列数据
const customColumns = ref<CustomerColumnData[]>();

// 自定义列分组数据
const customGroupColumns = ref<CustomerGroupColumnData[]>();

// 搜索加载中
const searchLoading = ref(false);

// 沒有数据
const noDataForSearch = ref(false);

// 搜索的关键词
const keyword = ref("");

// 是否全选（未分组有效）
const checkAll = ref(false);

// 全选不确定状态
const isIndeterminate = ref(false);

// 当前折叠面板激活的选项
const activeNames = ref<string[]>([]);

// 拉平后的数据列表
const flapCustomColumns = computed<CustomerColumnData[]>(() => {
    if (props.groupColumnKeys) {
        return customGroupColumns.value?.map(item => item.childList).flat() || [];
    }
    return customColumns.value || [];
});

// 当前选中的数据列表
const selectedColumns = computed<CustomerColumnData[]>(() => {
    return flapCustomColumns.value.filter(item => item.selected);
});

/**
 * 初始化自定义列弹窗数据，优先读取本地缓存并兼容版本号。
 * @returns 无返回值；会重建列选择状态、展开面板状态，并在命中缓存时通知父组件隐藏列。
 */
const init = function () {
    // 先读取缓存，只有配置键存在时才启用持久化列状态。
    let columnKeys = props.localStorageKey && getValue(props.localStorageKey);
    if (columnKeys && props.localStorageKeyVersion) {
        if (props.localStorageKeyVersion === columnKeys.version) {
            columnKeys = columnKeys.value;
        } else {
            columnKeys = null;
        }
    }
    if (props.groupColumnKeys) {
        // 当前数据列表有分组
        customGroupColumns.value = [];
        props.groupColumnKeys.forEach(({ name, key, childList }) => {
            const columnItem: CustomerGroupColumnData = {
                name,
                key,
                isShow: true,
                selected: false,
                indeterminate: false,
                childList: childList.map(key => {
                    const findTableColumn = props.tableColumns.find(tableColumn => tableColumn.prop === key);
                    return {
                        name: findTableColumn?.label || "-",
                        key,
                        // 优先使用外部固定列配置，未提供时沿用表格列自身 fixed 标记，确保必要列不可隐藏。
                        disabled: props.fixedColumnKeys ? props.fixedColumnKeys.includes(key) : !!findTableColumn?.fixed || false,
                        isShow: true,
                        // 有缓存列配置时恢复缓存，否则遵循表格列的默认展示状态。
                        selected: columnKeys ? columnKeys.includes(key) : findTableColumn?.isShow !== false
                    };
                })
            };
            const selectedNumber = columnItem.childList.filter(childItem => childItem.selected).length;
            columnItem.selected = columnItem.childList.length === selectedNumber;
            columnItem.indeterminate = selectedNumber > 0 && selectedNumber < columnItem.childList.length;
            customGroupColumns.value!.push(columnItem);
            activeNames.value.push(key);
        });
    } else {
        customColumns.value = [];
        props.tableColumns.forEach(column => {
            if (column.prop && (!column.type || !["index", "selection", "expand", "action"].includes(column.type))) {
                // 排除非正常的数据列且必须定义了prop属性的
                customColumns.value!.push({
                    name: column.label || "-",
                    key: column.prop,
                    // 固定列必须保留，优先采用组件显式传入的固定列集合。
                    disabled: column.prop && props.fixedColumnKeys ? props.fixedColumnKeys.includes(column.prop) : !!column.fixed || false,
                    isShow: true,
                    // 固定列始终选中，其余列优先恢复缓存，首次打开时沿用列的 isShow 配置。
                    selected: column.fixed === true || (columnKeys ? columnKeys.includes(column.prop) : column.isShow !== false) // 当前数据是否有选中展示
                });
            }
        });
        const selectedNumber = customColumns.value.filter(item => item.selected).length;
        checkAll.value = selectedNumber === customColumns.value.length;
        isIndeterminate.value = selectedNumber > 0 && selectedNumber < customColumns.value.length;
    }
    if (columnKeys) {
        // 将缓存结果通知父组件，由父组件同步实际表格列的可见状态。
        emits("save", columnKeys);
    }
};

/**
 * 处理列复选框变化，支持未分组全选、分组全选和单列勾选场景。
 * @param selected 当前复选框选中状态。
 * @param isCheckAll 是否由全选复选框触发。
 * @param index 分组模式下的数据列分组索引。
 * @returns 无返回值；会同步列选中状态、全选状态和半选状态。
 */
const checkChange = function (selected: boolean, isCheckAll: boolean, index?: number) {
    if (isCheckAll && !props.groupColumnKeys) {
        // 当前没有分组，全选check触发
        customColumns.value!.forEach(item => {
            if (item.isShow && !item.disabled) {
                item.selected = selected;
            }
        });
        isIndeterminate.value = !selected && customColumns.value!.some(item => item.selected);
    } else if (isCheckAll && props.groupColumnKeys) {
        // 当前有分组，全选check触发
        customGroupColumns.value![index!].childList.forEach(item => {
            if (item.isShow && !item.disabled) {
                item.selected = selected;
            }
        });
        customGroupColumns.value![index!].indeterminate = !selected && customGroupColumns.value![index!].childList.some(item => item.selected);
    } else if (props.groupColumnKeys) {
        // 当前是分组，其childList中的数据选择有变化
        // 全选状态只统计当前搜索可见的子列，隐藏列不应影响用户看到的勾选结果。
        const selectedNumber = customGroupColumns.value![index!].childList.filter(childItem => childItem.selected && childItem.isShow).length;
        const totalNumber = customGroupColumns.value![index!].childList.filter(childItem => childItem.isShow).length;
        customGroupColumns.value![index!].selected = totalNumber > 0 && selectedNumber === totalNumber;
        customGroupColumns.value![index!].indeterminate = selectedNumber > 0 && selectedNumber < totalNumber;
    } else {
        // 当前未分组，其childList中的数据选择有变化
        const selectedNumber = customColumns.value!.filter(item => item.selected && item.isShow).length;
        const totalNumber = customColumns.value!.filter(item => item.isShow).length;
        checkAll.value = totalNumber > 0 && selectedNumber === totalNumber;
        isIndeterminate.value = selectedNumber > 0 && selectedNumber < totalNumber;
    }
};

/**
 * 防抖执行列名搜索，根据关键字过滤可见列并重新计算勾选状态。
 * @returns 无返回值；会更新列显示状态、搜索空状态并关闭搜索加载状态。
 */
const searchDebounce = debounce(function () {
    if (props.groupColumnKeys) {
        customGroupColumns.value!.forEach((item, index) => {
            item.childList.forEach(childItem => {
                childItem.isShow = childItem.name.includes(keyword.value);
            });
            item.isShow = item.childList.some(childItem => childItem.isShow);
            checkChange(item.selected, false, index);
        });
        noDataForSearch.value = customGroupColumns.value!.every(item => !item.isShow);
    } else {
        customColumns.value!.forEach(item => {
            item.isShow = item.name.includes(keyword.value);
        });
        checkChange(checkAll.value, false);
        noDataForSearch.value = customColumns.value!.every(item => !item.isShow);
    }
    searchLoading.value = false;
}, 200);

/**
 * 搜索输入框内容变化时触发列搜索。
 * @returns 无返回值；会开启搜索加载状态并调用防抖搜索逻辑。
 */
const searchHandle = function () {
    searchLoading.value = true;
    searchDebounce();
};

/**
 * 关闭自定义列弹窗，通常由取消按钮或弹窗关闭动画结束触发。
 * @returns 无返回值；会向父组件发送 close 事件。
 */
const close = function () {
    emits("close");
};

/**
 * 恢复初始列选择状态，点击“恢复初始”时触发。
 * @returns 无返回值；会将可配置列恢复为选中状态，并重置全选/半选状态。
 */
const restoreColumns = function () {
    if (props.groupColumnKeys) {
        customGroupColumns.value!.forEach(item => {
            item.selected = true;
            item.indeterminate = false;
            item.childList.forEach(childItem => {
                childItem.selected = true;
            });
        });
    } else {
        customColumns.value!.forEach(item => {
            item.selected = true;
        });
        checkAll.value = true;
        isIndeterminate.value = false;
    }
};

/**
 * 从已选指标列表中移除指定列，点击已选列删除图标时触发。
 * @param index 已选列表中被删除列的索引。
 * @returns 无返回值；会取消目标列选中状态并重新计算全选/半选状态。
 */
const deleteSelected = function (index: number) {
    const key = flapCustomColumns.value[index].key;
    if (props.groupColumnKeys) {
        const findIndex = customGroupColumns.value!.findIndex(
            item =>
                item.childList.findIndex(childItem => {
                    if (childItem.key === key) {
                        childItem.selected = false;
                        return true;
                    }
                    return false;
                }) !== -1
        );
        checkChange(false, false, findIndex);
    } else {
        customColumns.value!.findIndex(item => {
            if (item.key === key) {
                item.selected = false;
                return true;
            }
            return false;
        });
        checkChange(false, false);
    }
};

/**
 * 保存当前列选择结果，点击“应用”按钮时触发。
 * @returns 无返回值；会按需写入本地缓存，并向父组件发送 save 和 close 事件。
 */
const save = function () {
    const columnKeys = flapCustomColumns.value.filter(item => item.selected).map(item => item.key);
    if (props.localStorageKey) {
        if (props.localStorageKeyVersion) {
            setValue(props.localStorageKey, { value: columnKeys, version: props.localStorageKeyVersion });
        } else {
            setValue(props.localStorageKey, columnKeys);
        }
    }
    emits("save", columnKeys);
    emits("close");
};

init();
</script>
<style lang="scss">
.custom-column-dialog {
    --el-checkbox-height: 32px;

    .el-dialog__header {
        border-bottom: 1px solid #eeeeee;
        padding: 0px 12px 12px;
        margin-right: 0px;

        .el-dialog__title {
            font-size: 16px;
            font-weight: 500;
            color: #262626;
            line-height: 24px;
            display: inline-block;
        }

        .el-dialog__headerbtn {
            top: 1px;
            right: 5px;
        }
    }

    .el-dialog__footer {
        border-top: 1px solid #eeeeee;
        padding: 12px 24px;

        .el-button {
            width: 80px;
        }
    }

    .el-dialog__body {
        padding: 12px 20px 4px;
    }

    .el-collapse-item__header .el-checkbox__label {
        font-weight: bold;
    }

    .cms-search-panel {
        padding-bottom: 8px;
    }

    .column-list-panel {
        display: flex;
        color: rgba(0, 0, 0, 0.65);

        .left-contents {
            width: 75%;
            padding-left: 16px;
            border: 1px solid #d9d9d9;
            border-radius: 2px;
            flex: 1;

            .loading-text,
            .empty-text {
                padding: 20px;
                text-align: center;
                color: rgba(0, 0, 0, 0.45);
            }

            .checkbox-list-wrapper {
                max-height: 284px;
                overflow-y: auto;
                overflow-x: hidden;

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
        }

        .right-contents {
            width: 25%;
            margin-left: 10px;
            border: 1px solid #d9d9d9;

            .header-row {
                display: flex;
                justify-content: space-between;
                justify-content: space-between;
                line-height: 37px;
                font-size: 12px;
                font-weight: 400;
                border-bottom: 1px solid #d9d9d9;
                padding: 0px 12px;

                .label-text.active {
                    cursor: pointer;
                    color: #00a64d;
                }
            }

            .inner-row {
                overflow-y: auto;
                max-height: 240px;
                padding: 0px 12px;

                .row-info {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    line-height: 32px;
                    height: 32px;
                    font-size: 12px;
                    padding: 0px 5px;

                    &:hover {
                        background-color: #fafafa;
                    }

                    .name-text {
                        font-weight: 400;
                        white-space: nowrap;
                        text-overflow: ellipsis;
                        overflow: hidden;
                    }

                    .el-icon {
                        cursor: pointer;
                    }
                }
            }
        }
    }

    .error-tips {
        padding-top: 4px;
        color: red;
        font-size: 12px;
        height: 20px;
    }
}
</style>
