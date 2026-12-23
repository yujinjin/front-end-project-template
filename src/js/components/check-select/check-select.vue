<!-- 下拉选项带复选框的选项 -->
<template>
    <el-select ref="checkSelectRef" v-model="modelValue" v-bind="selectProps || {}" @change="value => emits('change', value)" v-on="events || {}">
        <el-option v-if="isShowCheckAll" :created="true" value="" label="">
            <div class="cms-check-select_option-inner" @click.stop.prevent="checkAllChangeHandle">
                <el-checkbox :model-value="checkAllStatus.isCheckAll" :indeterminate="checkAllStatus.isIndeterminate" />
                <span>全选</span>
            </div>
        </el-option>
        <el-option
            v-for="(item, index) in selectDataList"
            :key="(item[selectProps.valueKey || optionValueKey || 'value'] || '') + '_' + index"
            :label="item[optionLabelKey || 'label']"
            :value="item[optionValueKey || 'value']"
            :disabled="item.disabled === true"
        >
            <div class="cms-check-select_option-inner">
                <el-checkbox
                    :model-value="modelValue && modelValue.includes(item[optionValueKey || 'value'])"
                    :disabled="item.disabled === true"
                    @change="isCheck => checkChangeHandle(isCheck, item[optionValueKey || 'value'])"
                />
                <span>{{ item[optionLabelKey || "label"] }}</span>
            </div>
        </el-option>
    </el-select>
</template>

<script setup>
import { computed, nextTick, ref } from "vue";

/* global defineOptions */
defineOptions({ name: "check-select" });

const props = defineProps({
    data: { type: Array, required: true },
    optionValueKey: { type: String, default: "value" },
    optionLabelKey: { type: String, default: "label" },
    props: { type: Object, default: () => ({}) },
    events: { type: Object, default: () => ({}) },
    modelValue: { type: Array, default: () => [] }
});

const emits = defineEmits(["update:modelValue", "change"]);

/* global defineModel */
const modelValue = defineModel({ type: Array });

// select 实例
const checkSelectRef = ref();

// 将简单值和对象值统一转换为下拉选项。
const selectDataList = computed(() => {
    if (!props.data || props.data.length === 0) {
        return [];
    }
    if (typeof props.data[0] === "string" || typeof props.data[0] === "number") {
        return props.data.map(item => ({ label: item, value: item }));
    }
    return props.data;
});

// 默认启用多选、搜索和折叠标签，调用方属性可以覆盖默认值。
const selectProps = computed(() => {
    return Object.assign(
        {
            collapseTags: true,
            collapseTagsTooltip: true,
            filterable: true
        },
        props.props || {},
        { multiple: true }
    );
});

const isShowCheckAll = computed(() => {
    if (selectDataList.value.length === 0 || !checkSelectRef.value) {
        return false;
    }
    let isShow = false;
    checkSelectRef.value.states.options.forEach(item => {
        if (item.isDisabled !== true && item.visible && !item.created) {
            isShow = true;
        }
    });
    return isShow;
});

// 全选状态只统计未禁用选项。
const checkAllStatus = computed(() => {
    const status = {
        isCheckAll: false,
        isIndeterminate: false
    };
    if (!isShowCheckAll.value || !modelValue.value || modelValue.value.length === 0 || !checkSelectRef.value?.states) {
        return status;
    }
    checkSelectRef.value.states.options.forEach(item => {
        if (!item.visible || item.created || (!status.isCheckAll && status.isIndeterminate)) {
            return;
        }
        if (item.itemSelected) {
            status.isCheckAll = true;
        } else if (status.isCheckAll) {
            status.isIndeterminate = true;
            status.isCheckAll = false;
        }
    });
    return status;
});

const checkAllChangeHandle = async function () {
    await nextTick();
    const values = modelValue.value || [];
    checkSelectRef.value?.states.options.forEach(item => {
        if (!item.visible || item.created) {
            return;
        }
        const findIndex = values.indexOf(item.value);
        if (checkAllStatus.value.isCheckAll && findIndex !== -1) {
            values.splice(findIndex, 1);
        } else if (!checkAllStatus.value.isCheckAll && findIndex === -1) {
            values.push(item.value);
        }
    });
    modelValue.value = values;
    emits("change", values);
};

const checkChangeHandle = function (isCheck, value) {
    const values = modelValue.value || [];
    if (isCheck) {
        values.splice(
            values.findIndex(item => item === value),
            1
        );
    } else {
        values.push(value);
    }
    modelValue.value = values;
    emits("change", values);
};
</script>
