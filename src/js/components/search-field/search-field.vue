<template>
    <div class="cms-search-field">
        <!-- 自定义插件，插槽 -->
        <slot v-if="slot"></slot>

        <!-- input -->
        <el-input v-else-if="type === 'input'" :model-value="modelValue" v-bind="allProps" @update:model-value="value => changeValue(value?.trim())" v-on="events" />

        <!-- input-number -->
        <el-input-number v-else-if="type === 'inputNumber'" :model-value="modelValue" v-bind="allProps" @update:model-value="changeValue" v-on="events" />

        <!-- select -->
        <el-select v-else-if="type === 'select'" :model-value="modelValue" v-bind="allProps" @update:model-value="changeValue" v-on="events">
            <el-option v-for="(item, index) in data" :key="(item[optionValueKey] || '') + '_' + index" :label="item[optionLabelKey]" :value="item[optionValueKey]" :disabled="item.disabled === true" />
        </el-select>

        <!-- checkbox-select -->
        <check-select v-else-if="type === 'checkSelect'" :model-value="modelValue" :data="data" v-bind="allProps" @update:model-value="changeValue" v-on="events" />

        <!-- date-picker -->
        <el-date-picker v-else-if="type === 'datePicker'" :model-value="modelValue" v-bind="allProps" @update:model-value="changeValue" v-on="events" />
    </div>
</template>

<script setup>
import { computed, useAttrs } from "vue";

/* global defineOptions */
defineOptions({ name: "search-field" });
// 只负责根据 type 渲染搜索控件，查询条件的组合由 SearchForm 管理。
const props = defineProps({
    slot: { type: [String, Boolean], default: false },
    type: { type: String, default: "input" },
    modelValue: { type: [String, Number, Object, Boolean, Array], default: null },
    data: { type: Array, default: () => [] },
    optionValueKey: { type: String, default: "value" },
    optionLabelKey: { type: String, default: "label" },
    props: { type: Object, default: () => ({}) },
    events: { type: Object, default: () => ({}) }
});

const attrs = useAttrs();

const emits = defineEmits(["update:modelValue", "change"]);

const allProps = computed(() => {
    return {
        ...attrs,
        ...(props.props || {})
    };
});

const changeValue = function (value) {
    emits("update:modelValue", value);
    emits("change", value);
};
</script>
