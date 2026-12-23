<!--
 * @创建者: yujinjin9@126.com
 * @创建时间: 2022-10-24 10:31:46
 * @描述: 搜索页组件
-->
<template>
    <div v-loading="isLoadingForInit" class="cms-search-page">
        <search-form
            v-if="searchFormProps"
            v-bind="searchFormProps"
            ref="searchFormRef"
            :is-search-loading="isSearchLoading"
            @search="searchHandle"
            @change="searchValueChangeHandle"
            @fields-change="searchFieldsChangeHandle"
        >
            <template v-for="name in distributeSlots.searchForm" #[name]="scope">
                <slot :name="name" v-bind="scope"></slot>
            </template>
        </search-form>
        <action-bar v-if="actionBarProps" v-bind="actionBarProps" ref="actionBarRef" :select-rows="selectRows">
            <template v-for="name in distributeSlots.actionBar" #[name]="scope">
                <slot :name="name" v-bind="scope"></slot>
            </template>
            <template v-if="distributeSlots.actionBarDefault" #default>
                <slot :name="distributeSlots.actionBarDefault"></slot>
            </template>
        </action-bar>
        <data-table
            v-if="dataTableProps"
            v-bind="dataTableProps"
            ref="dataTableRef"
            v-model:select-rows="selectRows"
            :filters="dataTableFilters"
            :auto-init-query="!isLoadingForInit"
            @search="isLoading => (isSearchLoading = isLoading)"
        >
            <template v-for="name in distributeSlots.dataTable" #[name]="scope">
                <slot :name="name" v-bind="scope"></slot>
            </template>
        </data-table>
        <slot></slot>
    </div>
</template>
<script setup>
import { ref, useSlots, computed, watch, nextTick, onMounted } from "vue";
import extend from "@js/utils/extend";

/* global defineOptions */
defineOptions({ name: "search-page" });
// SearchPage 只负责组合搜索表单、操作栏和数据表格，并转发三者事件。
const props = defineProps({
    // 初始化时正在加载(用于dataTable组件初始化是否默认查询，适用场景：筛选项中需要先查询数据后来初始化筛选项值)
    isLoadingForInit: {
        type: Boolean,
        default: false
    },
    // search-form 组件属性
    searchFormProps: {
        type: Object,
        default() {
            return {};
        }
    },
    // action-bar 组件属性
    actionBarProps: {
        type: Object,
        default() {
            return {};
        }
    },
    // data-table 组件属性
    dataTableProps: {
        type: Object,
        default() {
            return {};
        }
    },
    // 页面名称，用于获取有权限的按钮数据
    pageName: {
        type: String,
        default() {
            return null;
        }
    }
});

const emits = defineEmits(["searchValueChange", "searchFieldsChange", "selectRowsChange", "resetFields"]);

const slots = useSlots();
// 当前数据表格的筛选参数值（searchFormValue和props.dataTableProps.filters的并集）
const dataTableFilters = ref({});

// 当前搜索条件的筛选参数值
const searchFormValue = ref({});

// datatable组件ref
const dataTableRef = ref();

// searchForm组件ref
const searchFormRef = ref();

// actionBar组件Ref
const actionBarRef = ref();

// 当前搜索是否正在加载中
const isSearchLoading = ref(false);

// 选择的数据列
const selectRows = ref([]);

// 把插槽分组放入对应的组件里。以searchForm_开头放入到searchForm组件，actionBar_开头放入到actionBar组件，dataTable_开头放入到dataTable组件
const distributeSlots = computed(() => {
    const typeSlotList = {
        searchForm: [],
        actionBar: [],
        dataTable: [],
        actionBarDefault: ""
    };
    Object.keys(slots).forEach(key => {
        if (key.startsWith("searchForm_")) {
            typeSlotList.searchForm.push(key);
        } else if (key === "actionBar_default") {
            typeSlotList.actionBarDefault = "actionBar_default";
        } else if (key.startsWith("actionBar_")) {
            typeSlotList.actionBar.push(key);
        } else if (key.startsWith("dataTable_")) {
            typeSlotList.dataTable.push(key);
        }
    });
    return typeSlotList;
});

// 搜索表单的值变化事件
const searchValueChangeHandle = function (field, formFields) {
    emits("searchValueChange", field, formFields);
};

// 搜索表单的字段变化事件
const searchFieldsChangeHandle = function (formFields) {
    emits("searchFieldsChange", formFields);
};

// 查询方法
const queryDataList = async function (isInit = true, formValue) {
    if (formValue) {
        searchFormValue.value = formValue;
    } else {
        searchFormValue.value = searchFormRef.value?.getValue() || {};
    }
    if (props.dataTableProps?.filters) {
        dataTableFilters.value = extend(true, {}, searchFormValue.value, props.dataTableProps.filters);
    } else {
        dataTableFilters.value = searchFormValue.value;
    }
    await nextTick();
    return dataTableRef.value?.queryDataList(isInit);
};

// 搜索操作
const searchHandle = function (formValue) {
    queryDataList(true, formValue);
};

watch(
    () => selectRows.value,
    () => {
        emits("selectRowsChange", selectRows.value);
    },
    {
        deep: true
    }
);

// 只运行一次
watch(
    () => props.isLoadingForInit,
    async value => {
        if (value) return;
        queryDataList();
    },
    {
        once: true
    }
);

onMounted(() => {
    if (searchFormRef.value) {
        searchFormValue.value = searchFormRef.value.getValue();
    }
    if (props.dataTableProps?.filters) {
        dataTableFilters.value = extend(true, {}, searchFormValue.value, props.dataTableProps.filters);
    } else {
        dataTableFilters.value = searchFormValue.value;
    }
    if (selectRows.value && selectRows.value.length > 0) {
        emits("selectRowsChange", selectRows.value);
    }
});

defineExpose({
    // 分页查询
    query: queryDataList,

    // 获取当前搜索表单实时值
    getSearchingValue: function () {
        if (searchFormRef.value) {
            return extend(true, {}, props.dataTableProps && props.dataTableProps.filters, searchFormRef.value.getValue());
        }
        return extend(true, {}, props.dataTableProps && props.dataTableProps.filters);
    },

    // 获取当前已经搜索出来的结果值，与getSearchFormValue区别是当前已经用它查询出来结果的搜索表单值
    getSearchedValue: function () {
        return extend(true, {}, dataTableFilters.value);
    },

    // 修改当前form字段的属性
    changeFormFields: function (callback) {
        searchFormRef.value?.changeFormFields(callback);
    },

    // 修改当前生成的button按钮值
    changeButtons: function (callback) {
        actionBarRef.value?.changeButtons(callback);
    },

    /**
     * 更新数据列显示状态
     * @param columnKeys 显示列key值数组（不传值表示都展示）
     */
    updateTableColumnsShowStatus(columnKeys) {
        dataTableRef.value?.updateTableColumnsShowStatus(columnKeys);
    }
});
</script>
